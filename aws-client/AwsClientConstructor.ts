import { AwsCredentialIdentityProvider } from "@aws-sdk/types";
import type { HttpHandler } from "@smithy/core/protocols";

export type AwsClientConstructor<T> = new (config: {
  credentials: AwsCredentialIdentityProvider;
  requestHandler?: HttpHandler;
  region: string | undefined;
}) => T;
