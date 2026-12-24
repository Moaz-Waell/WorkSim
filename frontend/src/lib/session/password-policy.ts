/**
 * The password policy (FR-01), for the live checklist and for the engine. The server checks
 * it again; the form only shows it early.
 */
export const PASSWORD_RULES = [
  { id: "length", test: (password: string) => password.length >= 8 },
  { id: "uppercase", test: (password: string) => /\p{Lu}/u.test(password) },
  { id: "digit", test: (password: string) => /[0-9]/.test(password) },
  {
    id: "special",
    test: (password: string) => /[^\p{L}\p{M}\p{N}\s]/u.test(password),
  },
] as const;

export const meetsPasswordPolicy = (password: string): boolean =>
  PASSWORD_RULES.every(({ test }) => test(password));
