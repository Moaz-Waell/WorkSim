"use client";

import { useState } from "react";

import { TitleBlock } from "@/components/patterns/title-block";
import { en } from "@/content/strings/en";
import type { TimeZone } from "@/lib/api/contracts";

import { formatToday } from "./format";

interface DashboardTitleProps {
  learner: string;
  zone: TimeZone;
}

export function DashboardTitle({ learner, zone }: DashboardTitleProps) {
  const [now] = useState(() => Date.now());
  return (
    <TitleBlock
      title={<h1 className="type-heading-xl">{en["nav.dashboard"]}</h1>}
      fields={[
        { label: en["dashboard.learner"], value: learner },
        { label: en["dashboard.date"], value: formatToday(now, zone) },
        { label: en["dashboard.timeZone"], value: zone },
      ]}
    />
  );
}
