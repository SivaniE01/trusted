/** Where to go after signing in when nothing else was asked for. */
export const DEFAULT_AFTER_SIGN_IN = "/account";

const BASE = "http://local.invalid";

/**
 * Accepts only paths on this site for `?next=`, so a crafted link can't send someone elsewhere after sign-in.
 * Anything else (absolute URLs, "//host", backslash tricks) falls back to the account page.
 */
export function safeNext(value: unknown, fallback: string = DEFAULT_AFTER_SIGN_IN): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  const url = new URL(value, BASE);
  if (url.origin !== BASE || url.pathname.startsWith("//")) return fallback;
  return `${url.pathname}${url.search}${url.hash}`;
}
