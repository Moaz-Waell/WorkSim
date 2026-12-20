"use client";

import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { useFieldControl } from "./field";
import { controlStyles, type ControlSize } from "./styles";

const PADDING: Record<ControlSize, string> = {
  md: "px-2.5 py-1.5",
  lg: "px-3 py-2.5",
};

interface TextareaProps extends ComponentProps<"textarea"> {
  size?: ControlSize;
}

export function Textarea({ size = "md", className, ...props }: TextareaProps) {
  return (
    <textarea
      rows={3}
      {...useFieldControl()}
      {...props}
      className={cn(controlStyles, PADDING[size], "resize-y", className)}
    />
  );
}
