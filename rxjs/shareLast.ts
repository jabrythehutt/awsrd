import { shareReplay } from "rxjs";

export function shareLast<T>() {
  return shareReplay<T>({ bufferSize: 1, refCount: true });
}
