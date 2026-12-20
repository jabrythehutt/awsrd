import { EC2Client, paginateDescribeInstanceTypeOfferings } from "@aws-sdk/client-ec2";
import { from, map, mergeMap, toArray } from "rxjs";
import orderBy from "lodash/orderBy";

export function listAvailableInstanceTypes(client: EC2Client) {
    return from(paginateDescribeInstanceTypeOfferings(
        { client },
        { LocationType: "region" }
    )).pipe(
        map(page => page.InstanceTypeOfferings),
        mergeMap(items => items ?? []),
        toArray(),
        map(a => orderBy(a, v => v.InstanceType))
    );
}
