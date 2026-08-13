export interface AppError<Code extends string> extends Error {
  code: Code;
}
