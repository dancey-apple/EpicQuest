/** Helpers for reading typed values out of submitted forms. */

export function str(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

/** An integer field; blank or junk becomes NaN so validation reports it. */
export function int(form: FormData, key: string): number {
  const value = str(form, key).trim();
  return value === "" ? Number.NaN : Number(value);
}

/** An optional integer field; blank becomes null. */
export function optionalInt(form: FormData, key: string): number | null {
  const value = str(form, key).trim();
  return value === "" ? null : Number(value);
}

export function bool(form: FormData, key: string): boolean {
  const value = form.get(key);
  return value === "on" || value === "true" || value === "1";
}

export function list(form: FormData, key: string): string[] {
  return form.getAll(key).filter((v): v is string => typeof v === "string" && v !== "");
}

/** "yes" / "no" / anything else (follow the default) as a nullable boolean. */
export function triState(form: FormData, key: string): boolean | null {
  const value = str(form, key);
  return value === "yes" ? true : value === "no" ? false : null;
}
