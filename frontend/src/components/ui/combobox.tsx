"use client";

import { CaretUpDownIcon } from "@phosphor-icons/react/dist/ssr/CaretUpDown";
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/ssr/MagnifyingGlass";
import { Command } from "cmdk";
import { Popover } from "radix-ui";
import {
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
} from "react";

import { en } from "@/content/strings/en";
import { cn } from "@/lib/utils";

import { useFieldControl } from "./field";
import { useLayer } from "./layer";
import type { Option } from "./select";
import {
  controlHeights,
  controlStyles,
  floatingStyles,
  optionStyles,
  overlayMotion,
  type ControlSize,
} from "./styles";

export interface ComboboxOption extends Option {
  /** Other words that find the option, such as a country for a time zone. */
  keywords?: string[];
}

const normalise = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[\s/_-]+/g, " ")
    .trim()
    .toLowerCase();

/** Every word of the search has to appear; "africa cairo" finds Africa/Cairo. */
export function matchesOption(option: ComboboxOption, search: string): boolean {
  const text = normalise(
    [option.label, option.value, ...(option.keywords ?? [])].join(" "),
  );
  return normalise(search)
    .split(" ")
    .every((word) => text.includes(word));
}

interface ComboboxProps {
  options: ComboboxOption[];
  value?: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  size?: ControlSize;
  /** For identifiers, which are shown in mono. */
  mono?: boolean;
  disabled?: boolean;
  /** Passed to the trigger. */
  triggerProps?: ComponentProps<"button"> & { "data-force"?: string };
}

/** A Select with a search box, for long lists such as time zones (UI-15). */
export function Combobox({
  options,
  value,
  onValueChange,
  placeholder,
  size = "md",
  mono = false,
  disabled,
  triggerProps,
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const layer = useLayer();
  const selected = options.find((option) => option.value === value);
  const visible = options.filter((option) => matchesOption(option, search));

  const changeOpen = (next: boolean) => {
    setOpen(next);
    if (!next) setSearch("");
  };

  /** Type-ahead: a letter typed on the closed control starts the search. */
  const onTriggerKeyDown = (event: KeyboardEvent) => {
    if (open || event.ctrlKey || event.metaKey || event.altKey) return;
    const isArrow = event.key === "ArrowDown" || event.key === "ArrowUp";
    const isLetter = event.key.length === 1 && event.key !== " ";
    if (!isArrow && !isLetter) return;
    event.preventDefault();
    if (isLetter) setSearch(event.key);
    setOpen(true);
  };

  return (
    <Popover.Root open={open} onOpenChange={changeOpen}>
      <Popover.Trigger
        {...useFieldControl()}
        {...triggerProps}
        role="combobox"
        aria-haspopup="dialog"
        disabled={disabled}
        onKeyDown={onTriggerKeyDown}
        className={cn(
          controlStyles,
          controlHeights[size],
          "flex items-center justify-between gap-2 text-left",
          mono && "type-mono",
        )}
      >
        <span className={cn("truncate", !selected && "text-ink-subtle")}>
          {selected?.label ?? placeholder}
        </span>
        <CaretUpDownIcon
          size={16}
          aria-hidden
          className="shrink-0 text-ink-muted"
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          collisionPadding={8}
          aria-label={en["combobox.search"]}
          // Radix would select the text, and the next letter would replace the first one.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            input.current?.focus();
          }}
          style={{ zIndex: layer }}
          className={cn(
            floatingStyles,
            overlayMotion.floating,
            "w-(--radix-popover-trigger-width) min-w-56",
          )}
        >
          <Command
            label={en["combobox.search"]}
            defaultValue={value}
            shouldFilter={false}
          >
            <div className="relative p-2">
              <MagnifyingGlassIcon
                size={16}
                aria-hidden
                className="absolute top-1/2 left-4.5 -translate-y-1/2 text-ink-muted"
              />
              <Command.Input
                ref={input}
                value={search}
                onValueChange={setSearch}
                className={cn(controlStyles, controlHeights.md, "pl-8")}
              />
            </div>
            <Command.List className="max-h-64 overflow-y-auto border-t border-line p-1">
              {visible.map((option) => (
                <Command.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  onSelect={() => {
                    onValueChange(option.value);
                    changeOpen(false);
                  }}
                  className={cn(
                    optionStyles,
                    "data-[selected=true]:outline-2 data-[selected=true]:-outline-offset-2 data-[selected=true]:outline-focus",
                    mono && "type-mono",
                  )}
                >
                  {option.label}
                  {option.value === value && (
                    <CheckIcon
                      size={16}
                      weight="bold"
                      aria-hidden
                      className="absolute right-2 text-primary"
                    />
                  )}
                </Command.Item>
              ))}
            </Command.List>
            <p role="status" className="px-3 pb-3 text-ink-muted empty:hidden">
              {visible.length === 0 && en["combobox.empty"]}
            </p>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
