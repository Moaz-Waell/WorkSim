import { createCssVariablesTheme, createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

import { cn } from "@/lib/utils";

const PREFIX = "--code-";

const highlighter = createHighlighterCore({
  themes: [
    createCssVariablesTheme({
      name: "worksim",
      variablePrefix: PREFIX,
      fontStyle: true,
    }),
  ],
  langs: [
    import("shiki/langs/python.mjs"),
    import("shiki/langs/typescript.mjs"),
  ],
  engine: createJavaScriptRegexEngine(),
});

/** The token colours of §2.2.6, so one highlighted text fits both themes. */
const COLOURS =
  "[--code-foreground:var(--ink)] [--code-background:transparent] [--code-token-keyword:var(--primary)] " +
  "[--code-token-string:var(--success)] [--code-token-string-expression:var(--success)] " +
  "[--code-token-constant:var(--warning)] [--code-token-comment:var(--ink-subtle)] " +
  "[--code-token-function:var(--ink)] [--code-token-parameter:var(--ink)] " +
  "[--code-token-punctuation:var(--ink-muted)] [--code-token-link:var(--primary)]";

interface CodeBlockProps {
  /** The file, shown as the title. */
  path: string;
  code: string;
  language: "python" | "typescript";
  className?: string;
}

/**
 * Read-only code with line numbers, highlighted by Shiki on the server, so it costs no
 * script. For server components only; the editor and the diffs of the workspace use Monaco.
 */
export async function CodeBlock({
  path,
  code,
  language,
  className,
}: CodeBlockProps) {
  const { tokens } = (await highlighter).codeToTokens(code.trimEnd(), {
    lang: language,
    theme: "worksim",
  });
  return (
    <figure
      className={cn(
        "min-w-0 border border-line-strong bg-surface",
        COLOURS,
        className,
      )}
    >
      <figcaption className="type-mono border-b border-line-strong bg-surface-sunken px-3 py-1.5 text-ink-muted">
        {path}
      </figcaption>
      <div
        role="region"
        aria-label={path}
        // It scrolls sideways on a narrow screen, and then the keyboard has to reach it.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="overflow-x-auto py-2"
      >
        <pre className="type-mono w-max min-w-full">
          <code>
            {tokens.map((line, index) => (
              <span key={index} className="flex pr-4">
                <span
                  aria-hidden
                  className="w-10 shrink-0 pr-3 text-right text-ink-muted select-none"
                >
                  {index + 1}
                </span>
                <span>
                  {line.map(({ content, color, offset }) => (
                    <span key={offset} style={{ color }}>
                      {content}
                    </span>
                  ))}
                  {"\n"}
                </span>
              </span>
            ))}
          </code>
        </pre>
      </div>
    </figure>
  );
}
