/** Turns an auth client error into something worth showing. */
export function errorMessage(error: { status: number; message?: string }): string {
  if (error.status === 429) return "Too many attempts. Please wait a few minutes and try again.";
  if (error.status >= 500) return "Something went wrong on our side. Please try again shortly.";
  return error.message ?? "That didn’t work. Please try again.";
}

/** Where the confirmation link lands; it then forwards to `next`. */
export const verifyCallback = (next: string) => `/verify-email?next=${encodeURIComponent(next)}`;
