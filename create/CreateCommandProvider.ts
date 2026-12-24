import { _InstanceType, EC2Client, InstanceTypeOffering } from "@aws-sdk/client-ec2";
import { CommandProvider, StackArg } from "../command";
import { ProgressLocation, window } from "vscode";
import validator from "validator";
import { InstanceStore, listAvailableInstanceTypes } from "../ec2";
import { defaultRootVolumeSizeGb } from "./defaultRootVolumeSizeGb";
import { Deployer } from "../deployer";
import { ProfileStore } from "../aws-profile";
import { shareLast, toPromise } from "../rxjs";
import { combineLatest, lastValueFrom, Observable, switchMap, tap } from "rxjs";
import { AwsClientFactory, AwsContextResolver } from "../aws-client";

export class CreateCommandProvider implements CommandProvider {
  pickers: Record<StackArg, () => Promise<string | undefined>> = {
    [StackArg.InstanceType]: () => this.requestInstanceType(),
    [StackArg.RootVolumeSizeGb]: () => this.requestRootVolumeSize(),
    [StackArg.StackName]: () => this.requestStackName(),
    [StackArg.ImageId]: () => this.requestImageId(),
  };

  readonly instanceTypes$: Observable<InstanceTypeOffering[]>;

  constructor(
    private deployer: Deployer,
    private instanceStore: InstanceStore,
    private profileStore: ProfileStore,
    private contextResolver: AwsContextResolver,
    clientFactory: AwsClientFactory,
  ) {
    this.instanceTypes$ = clientFactory.createAwsClient(EC2Client).pipe(
      switchMap((client) => listAvailableInstanceTypes(client)),
      shareLast(),
    );
  }

  protected async requestImageId(): Promise<string | undefined> {
    return window.showInputBox({
      value: "",
      title: "Enter an AMI ID (optional)",
    });
  }

  protected async requestInstanceType(): Promise<string | undefined> {
    const instanceTypes = await toPromise(this.instanceTypes$);
    return window.showQuickPick(
      instanceTypes.map((i) => i.InstanceType ?? ""),
      {
        title: "Select an instance type",
      },
    );
  }

  protected async requestRootVolumeSize(): Promise<string | undefined> {
    const maxSize = 16000;
    return window.showInputBox({
      title: "Set the size of the root volume (GB)",
      value: `${defaultRootVolumeSizeGb}`,
      validateInput: (v) => {
        if (!v) {
          return "Must not be empty";
        } else if (
          !validator.isInt(v, {
            min: 1,
            max: maxSize,
          })
        ) {
          return `Must be between 1GB and 16TB`;
        }
      },
    });
  }

  protected async requestStackName(): Promise<string | undefined> {
    return window.showInputBox({
      title: "Enter a CloudFormation stack name",
      validateInput: (v) => {
        const parts = v.split("-");
        if (!parts.every((p) => validator.isAlphanumeric(p))) {
          return "Only alphanumeric and hyphens are allowed";
        } else if (!validator.isAlpha(v.substring(0, 1))) {
          return "Must start with an alphabetic character";
        } else if (v.length > 128) {
          return "Must be 128 characters at most";
        } else if (!v) {
          return "Must not be empty";
        }
      },
    });
  }

  async *requestArgs(): AsyncIterable<[StackArg, string | undefined]> {
    for (const [stackArg, picker] of Object.entries(this.pickers)) {
      const result = await picker();
      yield [stackArg as StackArg, result];
    }
  }

  async execute(): Promise<void> {
    const request = {} as Record<StackArg, string>;
    for await (const [stackArg, response] of this.requestArgs()) {
      if (response === undefined) {
        return;
      }
      request[stackArg] = response as string;
    }
    const [profile, region, account] = await toPromise(
      combineLatest([
        this.profileStore.value,
        this.contextResolver.region$,
        this.contextResolver.account$,
      ]),
    );
    await window.withProgress(
      {
        cancellable: false,
        title: `Creating ${request.stackName}`,
        location: ProgressLocation.Notification,
      },
      async (progress) => {
        const messages = this.deployer.deploy({
          profile,
          region,
          account,
          props: request,
        });
        try {
          await lastValueFrom(
            messages.pipe(
              tap((m) =>
                progress.report({
                  message: m.message,
                }),
              ),
            ),
          );
        } catch (err) {
          console.error(err);
          throw err;
        }

        this.instanceStore.refresh();
      },
    );
  }
}
