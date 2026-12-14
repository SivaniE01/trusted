import { createAuthClient } from "better-auth/react";

/** Browser calls to /api/auth/*. Same origin, so no base URL is needed. */
export const authClient = createAuthClient();
