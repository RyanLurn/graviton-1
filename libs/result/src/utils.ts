import type { AppError } from "@repo/error/types";

import type { Err, Metadata, Ok } from "@/types";

export function ok<D>(data: D, metadata?: Metadata): Ok<D> {
  return {
    ok: true,
    data,
    metadata,
  };
}

export function err<E extends AppError<string>>(
  error: E,
  metadata?: Metadata,
): Err<E> {
  return {
    ok: false,
    error,
    metadata,
  };
}
