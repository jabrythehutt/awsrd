import {
  EventEmitter,
  ProviderResult,
  TreeDataProvider,
  TreeItem,
  Event,
  IconPath,
  Uri,
} from "vscode";
import { Instance, InstanceStateName } from "@aws-sdk/client-ec2";
import { join } from "path";
import { existsSync } from "node:fs";
import {
  InstanceStore,
  instanceTagName,
  instanceTagValue,
  toInstanceName,
} from "../ec2";
import { DisplayMode } from "./DisplayMode";
import { toPromise } from "../rxjs";

export class InstanceTreeProvider implements TreeDataProvider<string> {
  readonly eventEmitter = new EventEmitter<string | undefined>();
  readonly onDidChangeTreeData: Event<string | undefined>;
  protected iconPaths: Record<InstanceStateName, IconPath>;

  constructor(private instanceStore: InstanceStore) {
    this.onDidChangeTreeData = this.eventEmitter.event;
    instanceStore.instanceIds.subscribe(() =>
      this.eventEmitter.fire(undefined),
    );
    instanceStore.changes.subscribe(async (changes) => {
      for (const change of changes) {
        this.eventEmitter.fire(change);
      }
    });
    const states: Record<InstanceStateName, undefined> = {
      pending: undefined,
      running: undefined,
      "shutting-down": undefined,
      stopped: undefined,
      stopping: undefined,
      terminated: undefined,
    };
    const stateNames = Object.keys(states) as InstanceStateName[];
    this.iconPaths = this.toIconPaths(stateNames);
  }

  protected toIconPaths(
    states: InstanceStateName[],
  ): Record<InstanceStateName, IconPath> {
    return Object.fromEntries(
      states.map((instanceStateName) => [
        instanceStateName,
        Object.fromEntries(
          Object.values(DisplayMode).map((iconType) => [
            iconType,
            this.toIconPath(iconType, instanceStateName),
          ]),
        ),
      ]),
    ) as Record<InstanceStateName, IconPath>;
  }

  protected toIconPath(
    type: DisplayMode,
    instanceStateName: InstanceStateName,
  ): Uri {
    const mediaDir = join(import.meta.dirname, "media");
    const iconPrefix = "vm_";
    const iconPath = join(
      mediaDir,
      `${iconPrefix}${instanceStateName}_${type}.svg`,
    );
    if (!existsSync(iconPath)) {
      return Uri.file(join(mediaDir, `${iconPrefix}${type}.svg`));
    }
    return Uri.file(iconPath);
  }

  async getTreeItem(id: string): Promise<TreeItem> {
    const instance = (await this.instanceStore.describe(id)) as Instance;
    const tags = instance.Tags || [];
    const managedTag = tags.find(
      (t) => t.Key === instanceTagName && t.Value === instanceTagValue,
    );
    const instanceStateName = instance.State?.Name as InstanceStateName;
    const contextValue = instanceStateName + (managedTag ? ".managed" : "");
    return {
      label: instance.InstanceId,
      description: toInstanceName(instance),
      id,
      tooltip: this.toTooltip(instance),
      iconPath: this.iconPaths[instanceStateName],
      contextValue,
    };
  }

  toTooltip(instance: Instance): string {
    return `${toInstanceName(instance) || instance.InstanceId} is ${
      instance.State?.Name
    }`;
  }

  getRootChildren(): Promise<string[] | null | undefined> {
    return toPromise(this.instanceStore.instanceIds);
  }

  getChildren(element: string): ProviderResult<string[]> {
    return element ? [] : this.getRootChildren();
  }

  getParent?(): ProviderResult<string> {
    return undefined;
  }
}
