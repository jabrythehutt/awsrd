import { EC2Client, paginateDescribeInstanceTypeOfferings } from "@aws-sdk/client-ec2";
import { from, map, mergeMap, toArray } from "rxjs";

export function listAvailableInstanceTypes(client: EC2Client) {
    return from(paginateDescribeInstanceTypeOfferings(
        { client },
        { LocationType: "region" }
    )).pipe(
        map(page => page.InstanceTypeOfferings),
        mergeMap(items => items ?? []),
        toArray()
    );
}
