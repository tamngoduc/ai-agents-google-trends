"use client";

import type { ReactNode } from "react";

import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function FilterPill({
  icon,
  value,
  onValueChange,
  ariaLabel,
  children,
}: {
  icon: ReactNode;
  value: string;
  onValueChange: (value: string) => void;
  ariaLabel: string;
  children: ReactNode;
}) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger
        aria-label={ariaLabel}
        className="gap-2 rounded-full border-transparent bg-muted/60 px-3.5 text-[13px] font-medium text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/40 data-[state=open]:bg-muted"
      >
        <span className="flex items-center gap-2">
          {icon}
          <SelectValue />
        </span>
      </SelectTrigger>
      <SelectContent align="start" className="rounded-xl">
        {children}
      </SelectContent>
    </Select>
  );
}
