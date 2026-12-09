"use client";

import { createContext, startTransition, use, useActionState, useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { toast } from "sonner";
import type { FormState } from "@/server/actions";
import { buttonClass, cx, inputClass } from "./ui";

type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

const FormContext = createContext<{ state: FormState; pending: boolean }>({ state: {}, pending: false });

/**
 * A form wired to a server action. Errors show next to their fields, success
 * messages pop up as a toast. Submitting through onSubmit (rather than the
 * action prop) keeps what the user typed when the server rejects it.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  onSuccess,
  ...props
}: Omit<ComponentProps<"form">, "action" | "onSubmit"> & {
  action: FormAction;
  resetOnSuccess?: boolean;
  onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state.at || !state.ok) return;
    if (state.message) toast.success(state.message);
    if (resetOnSuccess) ref.current?.reset();
    onSuccess?.();
    // Only react to a new result, not to new callback identities.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <FormContext value={{ state, pending }}>
      <form
        ref={ref}
        noValidate
        className={className}
        onSubmit={(event) => {
          event.preventDefault();
          const submitter = (event.nativeEvent as SubmitEvent).submitter;
          const data = new FormData(event.currentTarget, submitter);
          startTransition(() => formAction(data));
        }}
        {...props}
      >
        {children}
      </form>
    </FormContext>
  );
}

export function useFieldError(name: string): string | undefined {
  return use(FormContext).state.fieldErrors?.[name];
}

export function Field({
  name,
  label,
  hint,
  children,
  className,
}: {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const error = useFieldError(name);
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={name} className="text-sm font-bold text-ink-200">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${name}-error`} className="text-sm font-semibold text-danger-400">
          {error}
        </p>
      ) : (
        hint && <p className="text-sm text-ink-400">{hint}</p>
      )}
    </div>
  );
}

/** For grouped controls (radios, checkboxes): a fieldset with a legend. */
export function FieldSet({
  name,
  legend,
  hint,
  children,
  className,
}: {
  name: string;
  legend: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const error = useFieldError(name);
  return (
    <fieldset className={cx("flex flex-col gap-2", className)} aria-invalid={error ? true : undefined}>
      <legend className="mb-1.5 text-sm font-bold text-ink-200">{legend}</legend>
      {children}
      {error ? <p className="text-sm font-semibold text-danger-400">{error}</p> : hint && <p className="text-sm text-ink-400">{hint}</p>}
    </fieldset>
  );
}

export function Input({ name, className, ...props }: ComponentProps<"input"> & { name: string }) {
  const error = useFieldError(name);
  return (
    <input
      id={name}
      name={name}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${name}-error` : undefined}
      className={cx(inputClass, className)}
      {...props}
    />
  );
}

export function Textarea({ name, className, ...props }: ComponentProps<"textarea"> & { name: string }) {
  const error = useFieldError(name);
  return (
    <textarea
      id={name}
      name={name}
      aria-invalid={error ? true : undefined}
      className={cx(inputClass, "min-h-24", className)}
      {...props}
    />
  );
}

export function Select({ name, className, ...props }: ComponentProps<"select"> & { name: string }) {
  const error = useFieldError(name);
  return (
    <select id={name} name={name} aria-invalid={error ? true : undefined} className={cx(inputClass, className)} {...props} />
  );
}

export function SubmitButton({
  children,
  pendingText,
  variant,
  size,
  className,
  ...props
}: ComponentProps<"button"> & {
  pendingText?: ReactNode;
  variant?: Parameters<typeof buttonClass>[0];
  size?: Parameters<typeof buttonClass>[1];
}) {
  const { pending } = use(FormContext);
  return (
    <button type="submit" disabled={pending} className={buttonClass(variant, size, className)} {...props}>
      {pending ? (pendingText ?? "Working…") : children}
    </button>
  );
}

/**
 * Shows a form-level error. Field errors normally appear next to their
 * fields; pass `showFieldErrors` in forms without per-field slots (like a PIN
 * pad) to show the message here instead.
 */
export function FormError({ showFieldErrors = false }: { showFieldErrors?: boolean }) {
  const { state } = use(FormContext);
  if (state.ok || !state.error) return null;
  const fieldMessages = Object.values(state.fieldErrors ?? {});
  const message =
    fieldMessages.length === 0 ? state.error : showFieldErrors ? fieldMessages[0] : "Please fix the highlighted fields.";
  return (
    <p role="alert" className="rounded-xl bg-danger-500/10 px-3 py-2 text-sm font-semibold text-danger-400 ring-1 ring-danger-500/30">
      {message}
    </p>
  );
}
