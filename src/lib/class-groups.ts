import { createTailwindMerge, type ClassNameValue } from "tailwind-merge";

const any = () => true;
/** "2", "1/2", "px" or "[3px]". */
const isSize = (value: string) => /^(?:\d|px$|\[[\d.])/.test(value);

const SIDES = ["t", "r", "b", "l"] as const;
const sided = <Name extends string>(name: Name) =>
  [name, ...["x", "y", ...SIDES].map((side) => `${name}${side}`)] as Name[];

/** One group per name: `p-2` and `p-4` exclude each other. */
const simple = (names: readonly string[]) =>
  Object.fromEntries(names.map((name) => [name, [{ [name]: [any] }]]));

const INSETS = [
  "inset",
  "inset-x",
  "inset-y",
  "top",
  "right",
  "bottom",
  "left",
];
const CORNERS = ["tl", "tr", "br", "bl"];

/**
 * The Tailwind groups that WorkSim uses, for `cn`. The full table of tailwind-merge adds
 * 6 KB to every page (FU-022). `tests/unit/class-groups.test.ts` merges every pair of
 * utilities in `src` with both tables, and fails when a new utility needs a group here.
 */
export const mergeClasses = createTailwindMerge(() => ({
  cacheSize: 500,
  theme: {},
  classGroups: {
    display: [
      "block",
      "inline-block",
      "inline",
      "flex",
      "inline-flex",
      "grid",
      "inline-grid",
      "table",
      "table-row",
      "contents",
      "hidden",
    ],
    position: ["static", "fixed", "absolute", "relative", "sticky"],
    sr: ["sr-only"],
    "not-sr": ["not-sr-only"],
    isolation: ["isolate", "isolation-auto"],
    visibility: ["visible", "invisible", "collapse"],

    ...simple(INSETS),
    ...simple(["z", "basis", "order", "opacity", "animate", "cursor"]),
    "flex-direction": [{ flex: ["row", "row-reverse", "col", "col-reverse"] }],
    "flex-wrap": [{ flex: ["nowrap", "wrap", "wrap-reverse"] }],
    flex: [{ flex: [any] }],
    grow: [{ grow: ["", any] }],
    shrink: [{ shrink: ["", any] }],
    "col-start": [{ "col-start": [any] }],
    ...simple(["grid-cols", "grid-rows", "col", "row"]),
    ...simple(["gap", "gap-x", "gap-y"]),
    "justify-items": [{ "justify-items": [any] }],
    "justify-self": [{ "justify-self": [any] }],
    "justify-content": [{ justify: [any] }],
    ...simple(["content", "items", "self", "place-items", "place-content"]),

    ...simple([...sided("p"), ...sided("m"), "scroll-mt"]),
    ...simple(["size", "w", "min-w", "max-w", "h", "min-h", "max-h"]),

    /** The `type-*` utilities of src/styles/typography.css. */
    type: [{ type: [any] }],
    ...simple(["font", "tabular", "tracking"]),
    "text-align": [{ text: ["left", "center", "right", "start", "end"] }],
    "text-wrap": [{ text: ["wrap", "nowrap", "balance", "pretty"] }],
    "text-overflow": ["truncate", "text-ellipsis", "text-clip"],
    "line-clamp": [{ "line-clamp": [any] }],
    "text-color": [{ text: [any] }],
    "text-decoration": ["underline", "line-through", "no-underline"],
    "underline-offset": [{ "underline-offset": [any] }],
    "text-decoration-thickness": [{ decoration: [isSize] }],
    whitespace: [{ whitespace: [any] }],
    wrap: [{ wrap: [any] }],
    break: [{ break: ["normal", "words", "all", "keep"] }],

    "bg-image": [
      { bg: ["none", (value: string) => value.startsWith("[repeating-")] },
    ],
    "bg-color": [{ bg: [any] }],
    fill: [{ fill: [any] }],
    stroke: [{ stroke: [any] }],

    rounded: [{ rounded: ["", "xs", "sm", "md", "lg", "pill", "none"] }],
    ...simple(
      [...SIDES, ...CORNERS].map((corner) => `rounded-${corner}` as const),
    ),

    "border-style": [{ border: ["solid", "dashed", "dotted", "none"] }],
    "border-collapse": [{ border: ["collapse", "separate"] }],
    "border-spacing": [{ "border-spacing": [any] }],
    "border-w": [{ border: ["", isSize] }],
    ...Object.fromEntries(
      ["x", "y", ...SIDES].flatMap((side) => [
        [`border-w-${side}`, [{ [`border-${side}`]: ["", isSize] }]],
        [`border-color-${side}`, [{ [`border-${side}`]: [any] }]],
      ]),
    ),
    "border-color": [{ border: [any] }],
    "divide-x": [{ "divide-x": ["", isSize] }],
    "divide-y": [{ "divide-y": ["", isSize] }],
    "divide-color": [{ divide: [any] }],

    "outline-offset": [{ "outline-offset": [any] }],
    "outline-w": [{ outline: ["", isSize] }],
    "outline-color": [{ outline: [any] }],
    shadow: [{ shadow: ["", any] }],

    overflow: [{ overflow: ["auto", "hidden", "clip", "visible", "scroll"] }],
    ...simple(["overflow-x", "overflow-y", "overscroll"]),
    "pointer-events": [{ "pointer-events": [any] }],
    resize: [{ resize: ["", any] }],
    select: [{ select: [any] }],
    ...simple(["rotate", "scale", "scale-x", "scale-y"]),
    ...simple(["translate", "translate-x", "translate-y"]),
    transition: [{ transition: ["", any] }],
  },
  /** A later shorthand also removes the longer names before it. */
  conflictingClassGroups: {
    "not-sr": ["sr"],
    sr: [
      "not-sr",
      "position",
      "size",
      "w",
      "h",
      ...sided("p"),
      ...sided("m"),
      "overflow",
      "overflow-x",
      "overflow-y",
      "whitespace",
    ],
    "place-items": ["items", "justify-items"],
    "place-content": ["content", "justify-content"],
    inset: INSETS.slice(1),
    "inset-x": ["right", "left"],
    "inset-y": ["top", "bottom"],
    flex: ["basis", "grow", "shrink"],
    gap: ["gap-x", "gap-y"],
    p: sided("p").slice(1),
    px: ["pr", "pl"],
    py: ["pt", "pb"],
    m: sided("m").slice(1),
    mx: ["mr", "ml"],
    my: ["mt", "mb"],
    size: ["w", "h"],
    rounded: [...SIDES, ...CORNERS].map((corner) => `rounded-${corner}`),
    "rounded-l": ["rounded-tl", "rounded-bl"],
    "rounded-r": ["rounded-tr", "rounded-br"],
    "rounded-t": ["rounded-tl", "rounded-tr"],
    "rounded-b": ["rounded-bl", "rounded-br"],
    "border-w": ["x", "y", ...SIDES].map((side) => `border-w-${side}`),
    "border-w-x": ["border-w-r", "border-w-l"],
    "border-w-y": ["border-w-t", "border-w-b"],
    "border-color": ["x", "y", ...SIDES].map((side) => `border-color-${side}`),
    "border-color-x": ["border-color-r", "border-color-l"],
    "border-color-y": ["border-color-t", "border-color-b"],
    overflow: ["overflow-x", "overflow-y"],
    "line-clamp": ["display", "overflow"],
    translate: ["translate-x", "translate-y"],
    scale: ["scale-x", "scale-y"],
  },
  conflictingClassGroupModifiers: {},
  orderSensitiveModifiers: ["before", "after", "placeholder", "selection", "*"],
})) as (...classes: ClassNameValue[]) => string;
