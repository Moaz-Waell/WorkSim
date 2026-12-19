"use client";

import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { useFieldControl } from "./field";
import { controlHeights, controlStyles, type ControlSize } from "./styles";

interface InputProps extends Omit<ComponentProps<"input">, "size"> {
  size?: ControlSize;
}

export function Input({ size = "md", className, ...props }: InputProps) {
  return (
    <input
      type="text"
      {...useFieldControl()}
      {...props}
      className={cn(controlStyles, controlHeights[size], className)}
    />
  );
}
