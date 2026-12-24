import * as z from "zod/mini";

import { en } from "@/content/strings/en";
import { errors } from "@/content/strings/errors";
import { meetsPasswordPolicy } from "@/lib/session/password-policy";

/** A field that was never touched has no value, which reads the same as an empty one. */
const required = (message: string) =>
  z.string(message).check(z.trim(), z.minLength(1, message));

const email = required(en["auth.error.emailEmpty"]).check(
  z.email(errors.InvalidEmail),
);

// Not trimmed: a space may be part of a password.
const currentPassword = z
  .string(en["auth.error.passwordEmpty"])
  .check(z.minLength(1, en["auth.error.passwordEmpty"]));

const newPassword = {
  password: z
    .string(en["auth.error.passwordWeak"])
    .check(z.refine(meetsPasswordPolicy, en["auth.error.passwordWeak"])),
  confirm: z
    .string(en["auth.error.confirmEmpty"])
    .check(z.minLength(1, en["auth.error.confirmEmpty"])),
};

const samePassword = z.refine<{ password: string; confirm: string }>(
  ({ password, confirm }) => password === confirm,
  // Also while other fields are still wrong.
  { path: ["confirm"], error: en["auth.error.confirm"], when: () => true },
);

/** They mirror the rules of the server, which checks again. */
export const signInSchema = z.object({ email, password: currentPassword });
export const forgotSchema = z.object({ email });
export const linkSchema = z.object({ password: currentPassword });
export const resetSchema = z.object(newPassword).check(samePassword);
export const registerSchema = z
  .object({
    fullName: required(en["auth.error.fullName"]),
    email,
    ...newPassword,
    consent: z.literal(true, en["auth.error.consent"]),
  })
  .check(samePassword);
