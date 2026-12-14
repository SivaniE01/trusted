import type { ComponentPropsWithRef } from "react";

export const fieldError = "text-[12px] normal-case tracking-normal text-gold-bright";

/** Labelled input inside an .apply-form, with its error message wired up for screen readers. */
export function Field({ label, error, ...input }: ComponentPropsWithRef<"input"> & { label: string; error?: string }) {
  const errorId = `${input.name}-error`;
  return (
    <label>
      {label}
      <input aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} {...input} />
      {error && (
        <span id={errorId} className={fieldError}>
          {error}
        </span>
      )}
    </label>
  );
}
