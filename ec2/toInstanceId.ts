import { Instance } from "@aws-sdk/client-ec2";

export function toInstanceId(instance: Instance) {
  return instance.InstanceId as string;
}
