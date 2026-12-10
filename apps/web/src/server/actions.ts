import { unstable_rethrow } from "next/navigation";
import { DomainError } from "@epicquest/core";

export type FieldErrors = Record<string, string>;

export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; fieldErrors?: FieldErrors };

/** State for forms driven by useActionState. */
export type FormState = { ok?: boolean; error?: string; message?: string; fieldErrors?: FieldErrors; at?: number };

interface ZodLikeError {
  name: "ZodError";
  issues: Array<{ path: PropertyKey[]; message: string }>;
}

function isZodError(e: unknown): e is ZodLikeError {
  return typeof e === "object" && e !== null && (e as { name?: string }).name === "ZodError" && Array.isArray((e as ZodLikeError).issues);
}

/**
 * Runs a mutation and turns expected failures into messages for the user.
 * Redirects pass through; anything unexpected is logged and hidden.
 */
export async function attempt<T>(fn: () => Promise<T>, message?: string): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    return { ok: true, data, message };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof DomainError) {
      return { ok: false, error: error.message, fieldErrors: error.field ? { [error.field]: error.message } : undefined };
    }
    if (isZodError(error)) {
      const fieldErrors: FieldErrors = {};
      for (const issue of error.issues) {
        const key = String(issue.path[0] ?? "form");
        fieldErrors[key] ??= issue.message;
      }
      return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
    }
    console.error(error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

/** The same, shaped for useActionState forms. */
export async function attemptForm(fn: () => Promise<unknown>, message?: string): Promise<FormState> {
  const result = await attempt(fn, message);
  return result.ok
    ? { ok: true, message: result.message, at: Date.now() }
    : { ok: false, error: result.error, fieldErrors: result.fieldErrors, at: Date.now() };
}
