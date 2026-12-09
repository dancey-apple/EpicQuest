export type ErrorCode =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "invalid"
  | "conflict"
  | "rate_limited";

/** An expected failure whose message is safe to show to the user. */
export class DomainError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    /** The form field the error belongs to, if any. */
    readonly field?: string,
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export const forbidden = (message = "You don't have permission to do that.") =>
  new DomainError("forbidden", message);
export const notFound = (what = "That") => new DomainError("not_found", `${what} wasn't found.`);
export const invalid = (message: string, field?: string) => new DomainError("invalid", message, field);
export const conflict = (message: string) => new DomainError("conflict", message);
