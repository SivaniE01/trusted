import "server-only";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { captcha } from "better-auth/plugins";
import { after } from "next/server";
import { createElement } from "react";
import { ROLES } from "@/lib/auth/roles";
import { getDb } from "@/lib/server/db";
import { sendEmail, type SendEmailInput } from "@/lib/server/email";
import { getEnv } from "@/lib/server/env";
import { AuthEmail } from "@/emails/AuthEmail";

/**
 * Sends without making the request wait, so response times don't reveal whether an address has an account.
 * after() keeps a serverless function alive until the send finishes; sendEmail never throws.
 */
function deliver(input: SendEmailInput): void {
  const sending = sendEmail(input);
  try {
    after(sending);
  } catch {
    // Outside a Next.js request (tests, scripts) the promise simply runs on its own.
  }
}

/** Builds the auth instance. The database is a parameter so tests can use an in-memory one. */
export function createAuth(database: NonNullable<BetterAuthOptions["database"]>) {
  const env = getEnv();
  if (!env.BETTER_AUTH_SECRET) {
    throw new Error("BETTER_AUTH_SECRET is not set (see .env.example).");
  }
  const siteUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");

  return betterAuth({
    appName: "TrustedtrAiner",
    baseURL: siteUrl,
    secret: env.BETTER_AUTH_SECRET,
    database,

    user: {
      additionalFields: {
        /* input: false → neither sign-up nor profile updates can set these */
        role: { type: [...ROLES], required: false, defaultValue: "STUDENT", input: false },
        disabled: { type: "boolean", required: false, defaultValue: false, input: false },
      },
    },

    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 10,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        deliver({
          to: user.email,
          subject: "Reset your TrustedtrAiner password",
          react: createElement(AuthEmail, {
            eyebrow: "Password reset",
            heading: "Choose a new password.",
            body: "Use the button below to set a new password. The link works once and expires in one hour.",
            action: "Set a new password",
            url,
          }),
        });
      },
      /* Sign-up answers the same way for new and existing addresses, so tell the real owner by email. */
      onExistingUserSignUp: async ({ user }) => {
        deliver({
          to: user.email,
          subject: "You already have a TrustedtrAiner account",
          react: createElement(AuthEmail, {
            eyebrow: "Sign-up attempt",
            heading: "You already have an account.",
            body: "Someone tried to create an account with this email address. If it was you, sign in instead, or reset your password if you’ve forgotten it.",
            action: "Sign in",
            url: `${siteUrl}/sign-in`,
          }),
        });
      },
    },

    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        deliver({
          to: user.email,
          subject: "Confirm your email — TrustedtrAiner",
          react: createElement(AuthEmail, {
            eyebrow: "One more step",
            heading: "Confirm your email.",
            body: "Confirm this address to finish creating your account.",
            action: "Confirm email",
            url,
          }),
        });
      },
    },

    databaseHooks: {
      session: {
        create: {
          /* A disabled account can't start a new session by any route. */
          before: async (session, context) => {
            const user = await context?.context.internalAdapter.findUserById(session.userId);
            if ((user as { disabled?: boolean } | null)?.disabled) return false;
          },
        },
      },
    },

    /* On in production only (library default). In-memory, so per instance. */
    rateLimit: {
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 600, max: 5 },
        "/request-password-reset": { window: 600, max: 3 },
        "/send-verification-email": { window: 600, max: 3 },
      },
    },

    plugins: [
      /* Turnstile is checked here, on the HTTP endpoint itself, so it can't be skipped. */
      captcha({
        provider: "cloudflare-turnstile",
        secretKey: env.TURNSTILE_SECRET_KEY,
        endpoints: ["/sign-up/email", "/request-password-reset"],
      }),
    ],
  });
}

const globalForAuth = globalThis as unknown as { auth?: ReturnType<typeof createAuth> };

/** One instance per process, created on first use so `next build` doesn't need secrets. */
export function getAuth() {
  globalForAuth.auth ??= createAuth(prismaAdapter(getDb(), { provider: "postgresql" }));
  return globalForAuth.auth;
}
