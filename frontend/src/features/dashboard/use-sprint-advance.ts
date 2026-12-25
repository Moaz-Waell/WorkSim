"use client";

import { useEffect, useState } from "react";

import type { EnrollmentCard, EnrollmentId, UserId } from "@/lib/api/contracts";

const keyOf = (user: UserId, id: EnrollmentId) =>
  `worksim.sprint.${user}.${id}`;

/** The sprint that this browser saw last; 0 for a first visit, and when storage is blocked. */
function lastSeen(user: UserId, id: EnrollmentId): number {
  try {
    return Number(localStorage.getItem(keyOf(user, id))) || 0;
  } catch {
    return 0;
  }
}

function remember(user: UserId, id: EnrollmentId, sprintNo: number): void {
  try {
    localStorage.setItem(keyOf(user, id), String(sprintNo));
  } catch {
    // Blocked: then every visit is a first one, without the moment.
  }
}

/** For each enrollment whose sprint has just advanced: the sprint it was in before (MO-09). */
export type Advances = Readonly<Record<EnrollmentId, number>>;

const advancesOf = (user: UserId, cards: EnrollmentCard[]): Advances =>
  Object.fromEntries(
    cards.flatMap(({ id, currentSprintNo = 0 }) => {
      const before = lastSeen(user, id);
      return before > 0 && before < currentSprintNo ? [[id, before]] : [];
    }),
  );

/**
 * The first answer already carries the advances, so the new number never flashes before it
 * rolls in. It is stored right after that paint: the moment comes once, also when the page
 * closes in the middle of it.
 */
export function useSprintAdvances(
  user: UserId | undefined,
  cards: EnrollmentCard[] | undefined,
): Advances {
  const [known, setKnown] = useState<{
    cards?: EnrollmentCard[];
    advances: Advances;
  }>({ advances: {} });

  if (user && cards && cards !== known.cards) {
    setKnown({
      cards,
      advances: { ...known.advances, ...advancesOf(user, cards) },
    });
  }

  useEffect(() => {
    if (!user || !cards) return;
    for (const { id, currentSprintNo } of cards) {
      if (currentSprintNo) remember(user, id, currentSprintNo);
    }
  }, [user, cards]);

  return known.advances;
}
