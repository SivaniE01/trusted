import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email("Please enter a valid email").max(200));
/* Matches emailAndPassword.minPasswordLength (and the library's 128 maximum) in lib/server/auth.ts */
const newPassword = z.string().min(10, "Use at least 10 characters").max(128);

export const signUpSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email,
  password: newPassword,
});
export const signInSchema = z.object({ email, password: z.string().min(1, "Please enter your password").max(128) });
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({ password: newPassword });
