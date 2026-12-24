/** Any origin will do: it only shows whether a value would leave it. */
const APP = "https://app.invalid";

/** Going back to one of these after signing in would lead nowhere, or round in a circle. */
const NO_WAY_BACK = [
  "/sign-in",
  "/register",
  "/verify-email",
  "/forgot-password",
  "/reset-password",
  "/suspended",
];

// Browsers drop tabs and line breaks from an address, so "/\t/host" would become "//host".
const UNSAFE_CHARACTER = /[\p{Cc}\s\\]/u;

/** The value, and what is left each time one more layer of percent-encoding is removed. */
function decodings(value: string): string[] | undefined {
  const forms = [value];
  try {
    for (;;) {
      const last = forms.at(-1)!;
      const next = decodeURIComponent(last);
      if (next === last) return forms;
      forms.push(next);
    }
  } catch {
    return undefined;
  }
}

function isSafePath(path: string): boolean {
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  if (UNSAFE_CHARACTER.test(path)) return false;
  const url = new URL(path, APP);
  if (url.origin !== APP || url.pathname.startsWith("//")) return false;
  const pathname = url.pathname.toLowerCase();
  return !NO_WAY_BACK.some(
    (page) => pathname === page || pathname.startsWith(`${page}/`),
  );
}

/**
 * The address to open after signing in, or nothing when it is not a page of this app (R3).
 * It comes from the address bar, so anyone can have written it. The path is checked in every
 * form that decoding can give it; the query may hold anything, because it never decides
 * where the browser goes.
 */
export function safeReturnTo(
  value: string | null | undefined,
): string | undefined {
  if (!value) return undefined;
  // The one auth page with a session: its visitors have to sign in first (R5, R6).
  if (value === "/verify-email") return value;
  if (UNSAFE_CHARACTER.test(value)) return undefined;
  const [path = ""] = value.split(/[?#]/);
  return decodings(path)?.every(isSafePath) ? value : undefined;
}

const PROVIDER_KEY = "worksim.provider.return-to";

/**
 * The way back while the browser is at the provider: `linkFederated` answers without it
 * (contract gap). It is checked on the way in and on the way out.
 */
export const providerReturnTo = {
  get(): string | undefined {
    try {
      return safeReturnTo(sessionStorage.getItem(PROVIDER_KEY));
    } catch {
      return undefined;
    }
  },
  /** Every new start replaces the last one, also when it has no way back. */
  set(value: string | undefined): void {
    const path = safeReturnTo(value);
    try {
      if (path) sessionStorage.setItem(PROVIDER_KEY, path);
      else sessionStorage.removeItem(PROVIDER_KEY);
    } catch {
      // Storage is blocked: the role home is the way on.
    }
  },
  clear(): void {
    providerReturnTo.set(undefined);
  },
};
