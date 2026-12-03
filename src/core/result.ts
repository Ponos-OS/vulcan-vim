export type Result<T, E = Error> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

export function err<E>(error: E): Result<never, E> {
  return { ok: false, error };
}

function toError(thrown: unknown): Error {
  return thrown instanceof Error ? thrown : new Error(String(thrown));
}

export function attempt<T>(run: () => T): Result<T> {
  try {
    return ok(run());
  } catch (thrown) {
    return err(toError(thrown));
  }
}

export async function attemptAsync<T>(
  run: () => Promise<T>,
): Promise<Result<T>> {
  try {
    return ok(await run());
  } catch (thrown) {
    return err(toError(thrown));
  }
}
