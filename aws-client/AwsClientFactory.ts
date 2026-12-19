import { Observable, combineLatest, map } from "rxjs";
import type { AwsCredentialIdentityProvider } from "@aws-sdk/types";
import { toPromise } from "../rxjs";
import { AwsClientConstructor } from "./AwsClientConstructor";



export class AwsClientFactory {
  constructor(
    private credentialStore: Observable<AwsCredentialIdentityProvider>,
    private region$: Observable<string | undefined>,
  ) {}

  createAwsClient<T>(
    clientConstructor: AwsClientConstructor<T>,
  ): Observable<T> {
    return combineLatest([
      this.credentialStore,
      this.region$,
    ]).pipe(
      map(
        ([credentials, region]) =>
          new clientConstructor({ credentials, region }),
      ),
    );
  }

  createAwsClientPromise<T>(
    clientConstructor: AwsClientConstructor<T>,
  ): Promise<T> {
    return toPromise(this.createAwsClient(clientConstructor));
  }
}