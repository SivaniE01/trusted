"use client";

import { useFormStatus } from "react-dom";

/** Disabled while the order is being created, so a double click can't start two payments. */
export function PayButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="button button-gold w-full" disabled={pending}>
      {pending ? "Opening secure payment…" : "Pay securely"}
    </button>
  );
}
