import type { AppError } from "@repo/error/types";

export type Metadata = Record<string, unknown>;

export interface Ok<D> {
  ok: true;
  data: D;
  metadata?: Metadata;
}

export interface Err<E extends AppError<string>> {
  ok: false;
  error: E;
  metadata?: Metadata;
}

export type Result<D, E extends AppError<string>> = Ok<D> | Err<E>;
