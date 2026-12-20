import { readFileSync } from "node:fs";
import path from "node:path";

import type { Metadata } from "next";

import { buttonStyles } from "@/components/ui/button-styles";
import {
  parseThemeTokens,
  parseTypeStyles,
  type ThemeName,
  type Token,
} from "@/design/parse-tokens";

import { ControlSections } from "./control-sections";
import { Section, ThemePair } from "./frame";
import { DrawingSections } from "./drawing-sections";
import { PanelSections } from "./panel-sections";
import { PatternSections } from "./pattern-sections";
import { RecordSections } from "./record-sections";
import {
  ELEVATIONS,
  RADII,
  SECTIONS,
  THEMES,
  TYPE_SPECIMENS,
} from "./specimens";

/*
 * S-75, development only (FE-R7). The ".dev.tsx" extension is a page only when
 * NEXT_PUBLIC_DEV_TOOLS=1, see next.config.ts.
 */

export const metadata: Metadata = { title: "Design system" };

const stylesheet = (file: string) =>
  readFileSync(path.join(process.cwd(), "src/styles", file), "utf8");

const COLOUR_GROUPS: [title: string, pattern: RegExp][] = [
  ["Surfaces", /^(canvas|surface|backdrop)/],
  ["Ink and lines", /^(ink|line)/],
  ["Primary and focus", /^(primary|focus)/],
  ["Signal", /^signal/],
  ["Status", /^(success|warning|danger|dusk)/],
  ["Agent roles", /^role-/],
  ["Diff", /^diff-/],
  ["Charts", /^chart-/],
  ["Drafting grid", /^grid$/],
  // Catches a new token that fits no group, so none is left out.
  ["Other", /^(?!elev-)/],
];

function groupColours(tokens: Token[]) {
  let rest = tokens;
  return COLOUR_GROUPS.map(([title, pattern]) => {
    const members = rest.filter(({ name }) => pattern.test(name));
    rest = rest.filter((token) => !members.includes(token));
    return { title, members };
  }).filter(({ members }) => members.length > 0);
}

export default function DesignSystemPage() {
  const tokens = parseThemeTokens(stylesheet("tokens.css"));
  const typeStyles = parseTypeStyles(stylesheet("typography.css"));
  const find = (theme: ThemeName, name: string) =>
    tokens[theme].find((token) => token.name === name);

  return (
    <main id="main" tabIndex={-1} className="mx-auto max-w-[1200px] px-6 pb-24">
      <div className="pt-12 pb-10">
        <h1 className="type-heading-xl">Design system</h1>
        <p className="mt-2 text-ink-muted">
          Tokens are read from <code>src/styles</code>. Every specimen shows
          both themes, whichever one the page uses.
        </p>
        <nav aria-label="Sections" className="mt-6">
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {SECTIONS.map(({ id, title }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  tabIndex={0}
                  className={buttonStyles({ variant: "link", size: "sm" })}
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <Section id="colour" title="Colour">
        <div className="space-y-10">
          {groupColours(tokens.light).map(({ title, members }) => (
            <table
              key={title}
              className="w-full table-fixed border-collapse text-left"
            >
              <caption className="type-heading-md pb-3 text-left">
                {title}
              </caption>
              <thead>
                <tr className="type-label border-b border-line-strong text-ink-muted">
                  <th scope="col" className="w-1/3 py-2 pr-3 font-[inherit]">
                    Token
                  </th>
                  {THEMES.map(({ theme, label }) => (
                    <th
                      key={theme}
                      scope="col"
                      className="px-2 py-2 font-[inherit] md:px-3"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {members.map(({ name }) => (
                  <tr key={name} data-token={name}>
                    <th
                      scope="row"
                      className="type-mono border-b border-line py-2 pr-3 break-words"
                    >
                      --{name}
                    </th>
                    {THEMES.map(({ theme }) => (
                      <SwatchCell
                        key={theme}
                        theme={theme}
                        token={find(theme, name)}
                      />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      </Section>

      <Section id="type" title="Type scale">
        <ul>
          {TYPE_SPECIMENS.map(({ name, className, sample }) => (
            <li
              key={name}
              className="grid items-baseline gap-x-6 gap-y-2 border-b border-line py-4 first:pt-0 md:grid-cols-[280px_1fr]"
            >
              <div>
                <p className="type-mono">type-{name}</p>
                <p className="type-mono-sm text-ink-muted">
                  {describeType(typeStyles, name)}
                </p>
              </div>
              <p
                data-type={name}
                className={`${className} max-w-none min-w-0 break-words`}
              >
                {sample}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="radii" title="Radii">
        <ThemePair>
          {() => (
            <ul className="flex flex-wrap gap-x-6 gap-y-4">
              {RADII.map(({ name, className, size }) => (
                <li key={name}>
                  <div
                    className={`size-16 border border-line-input bg-surface-sunken ${className}`}
                  />
                  <p className="type-mono mt-2">{name}</p>
                  <p className="type-mono-sm text-ink-muted">{size}</p>
                </li>
              ))}
            </ul>
          )}
        </ThemePair>
      </Section>

      <Section id="elevation" title="Elevation">
        <ThemePair>
          {() => (
            <ul className="grid grid-cols-2 gap-x-8 gap-y-12 pb-8">
              {ELEVATIONS.map(({ name, className, use }) => (
                <li key={name}>
                  <div className={`h-20 rounded-md ${className}`} />
                  <p className="type-mono mt-4">{name}</p>
                  <p className="text-ink-muted">{use}</p>
                </li>
              ))}
            </ul>
          )}
        </ThemePair>
      </Section>
      <ControlSections />
      <PanelSections />
      <PatternSections />
      <RecordSections />
      <DrawingSections />
    </main>
  );
}

function SwatchCell({ theme, token }: { theme: ThemeName; token?: Token }) {
  return (
    <td
      className={`${theme} border-b border-line bg-surface px-2 py-2 text-ink md:px-3`}
    >
      {token && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span
            className="h-8 w-12 shrink-0 rounded-xs border border-line-input"
            style={{ backgroundColor: `var(--${token.name})` }}
          />
          <span className="min-w-0 break-words">
            {token.hex && <span className="type-mono block">{token.hex}</span>}
            <span className="type-mono-sm block text-ink-muted">
              {token.value}
            </span>
          </span>
        </div>
      )}
    </td>
  );
}

function describeType(
  styles: ReturnType<typeof parseTypeStyles>,
  name: string,
): string {
  const style = styles.find((entry) => entry.name === name)?.declarations ?? {};
  return [
    `${style["font-size"]} / ${style["line-height"]}`,
    style["font-weight"],
    style["font-stretch"] && `wdth ${parseInt(style["font-stretch"], 10)}`,
  ]
    .filter(Boolean)
    .join(" · ");
}
