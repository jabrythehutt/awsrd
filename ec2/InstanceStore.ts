import {
  EC2Client,
  Instance,
  paginateDescribeInstances,
} from "@aws-sdk/client-ec2";
import {
  Observable,
  ReplaySubject,
  Subject,
  combineLatest,
  distinctUntilChanged,
  filter,
  from,
  map,
  mergeMap,
  pairwise,
  switchMap,
  tap,
  toArray,
} from "rxjs";
import { AwsClientFactory } from "../aws-client";
import { shareLast, toPromise } from "../rxjs";
import isEqual from "lodash/isEqual";

export class InstanceStore {
  public readonly changes: Observable<string[]>;
  public readonly instanceIds: Observable<string[]>;
  protected readonly instances: Observable<Instance[]>;
  protected readonly ec2Client: Observable<EC2Client>;
  protected readonly refreshSubject: Subject<void> = new ReplaySubject(1);
  constructor(clientFactory: AwsClientFactory) {
    this.ec2Client = clientFactory.createAwsClient(EC2Client);
    this.instances = combineLatest([this.ec2Client, this.refreshSubject]).pipe(
      switchMap(([client]) => from(paginateDescribeInstances(({client}), {})).pipe(
        mergeMap(items => items.Reservations ?? []),
        mergeMap(r => r.Instances ?? []),
        toArray(),
      )),
      shareLast(),
    );
    const toInstanceId = (instance: Instance) => instance.InstanceId as string;

    this.instanceIds = this.instances.pipe(
      map((instances) => instances.map(toInstanceId)),
      map((instanceIds) => instanceIds.sort()),
      distinctUntilChanged(isEqual),
      shareLast()
    );
    this.changes = this.instances.pipe(
      map((instances) =>
        instances.sort((i1, i2) =>
          toInstanceId(i1).localeCompare(toInstanceId(i2)),
        ),
      ),
      pairwise(),
      filter(([previous, current]) =>
        isEqual(previous.map(toInstanceId), current.map(toInstanceId)),
      ),
      map(([previous, current]) =>
        current.filter(
          (instance, index) => !isEqual(instance, previous[index]),
        ),
      ),
      map((instances) => instances.map(toInstanceId)),
      filter((changes) => changes.length > 0),
    );
    this.refresh();
  }

  async describe(instanceId: string): Promise<Instance | undefined> {
    const instances = await toPromise(this.instances);
    return instances.find((i) => i.InstanceId === instanceId);
  }

  refresh() {
    this.refreshSubject.next();
  }
}


