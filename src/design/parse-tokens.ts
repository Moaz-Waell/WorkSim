/**
 * Reads the token stylesheets as text, so the token page and the tests show and check
 * the real values instead of a copy. Not used by product screens.
 */

export type ThemeName = "light" | "dark";

export interface Token {
  /** Name without the leading dashes. */
  name: string;
  value: string;
  /** The sRGB hex from the comment after the value, when there is one. */
  hex?: string;
}

export interface TypeStyle {
  /** Utility name without the `type-` prefix. */
  name: string;
  declarations: Record<string, string>;
}

const THEME_BLOCKS: Record<ThemeName, RegExp> = {
  light: /^:root,\s*\.light \{([\s\S]*?)^\}/m,
  dark: /^\.dark \{([\s\S]*?)^\}/m,
};

const tidy = (value: string) => value.replace(/\s+/g, " ").trim();

export function parseThemeTokens(css: string): Record<ThemeName, Token[]> {
  const read = (theme: ThemeName): Token[] => {
    const block = THEME_BLOCKS[theme].exec(css)?.[1];
    if (block === undefined) throw new Error(`No ${theme} block in the tokens`);
    return [
      ...block.matchAll(
        /--([\w-]+):\s*([^;]+);(?:[ \t]*\/\* (#[0-9A-F]{6}) \*\/)?/g,
      ),
    ].map(([, name = "", value = "", hex]) => ({
      name,
      value: tidy(value),
      ...(hex ? { hex } : {}),
    }));
  };
  return { light: read("light"), dark: read("dark") };
}

export function parseTypeStyles(css: string): TypeStyle[] {
  return [...css.matchAll(/@utility type-([\w-]+) \{([^}]*)\}/g)].map(
    ([, name = "", body = ""]) => ({
      name,
      declarations: Object.fromEntries(
        [...body.matchAll(/([\w-]+):\s*([^;]+);/g)].map(
          ([, property = "", value = ""]) => [property, tidy(value)],
        ),
      ),
    }),
  );
}
