import { AwsCredentialIdentityProvider } from "@aws-sdk/types";

export type AwsClientConstructor<T> = new (config: {
  credentials: AwsCredentialIdentityProvider;
  region: string | undefined;
}) => T;