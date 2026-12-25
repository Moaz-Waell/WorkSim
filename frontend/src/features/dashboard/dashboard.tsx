"use client";

import { useState } from "react";

import { useEnrollments } from "@/lib/api/query/use-enrollments";
import { useMe } from "@/lib/api/query/use-me";
import { useShownError } from "@/lib/api/query/use-shown-error";

import { DashboardTitle } from "./dashboard-title";
import { DrawingsProvider, type Drawings } from "./drawings-context";
import { EnrollmentList } from "./enrollment-list";
import { deviceZone } from "./format";
import { NotificationsPanel } from "./notifications-panel";
import { SealsPanel } from "./seals-panel";
import { ShiftPanel } from "./shift-panel";
import { useSprintAdvances } from "./use-sprint-advance";

/** S-20. Each part asks for its own data, so each can fail and recover alone. */
export function Dashboard({ drawings }: { drawings: Drawings }) {
  // The guard around the page shows it only with a profile.
  const { data: me } = useMe();
  const [device] = useState(deviceZone);
  const enrollments = useEnrollments();
  const failed = useShownError(enrollments) !== null;
  const cards = enrollments.data;
  const advances = useSprintAdvances(me?.id, cards);
  const zone = me?.shiftWindow?.timezone ?? device;
  return (
    <DrawingsProvider value={drawings}>
      <div className="mx-auto grid max-w-360 gap-6">
        <DashboardTitle learner={me?.fullName ?? ""} zone={zone} />
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            <EnrollmentList
              enrollments={enrollments}
              advances={advances}
              zone={zone}
              verified={me?.emailVerified ?? true}
            />
          </div>
          <div className="grid min-w-0 gap-6 lg:col-span-4">
            <NotificationsPanel zone={zone} />
            <ShiftPanel
              shiftWindow={me?.shiftWindow}
              running={cards?.find(
                ({ status }) => status === "active" || status === "paused",
              )}
              loading={!cards && !failed}
            />
            <SealsPanel
              cards={cards}
              failed={failed}
              advances={advances}
              zone={zone}
            />
          </div>
        </div>
      </div>
    </DrawingsProvider>
  );
}
