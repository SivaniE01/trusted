import { useState } from "react";

const enabled = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);

/** Holds the Turnstile token. Tokens are single-use, so call reset() after each attempt. */
export function useBotCheck() {
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  return {
    /* React wants `key` passed on its own, not spread with the other props */
    widgetKey: attempt,
    widget: { onToken: setToken },
    pending: enabled && !token,
    fetchOptions: { headers: { "x-captcha-response": token } },
    reset: () => {
      setToken("");
      setAttempt((n) => n + 1);
    },
  };
}
