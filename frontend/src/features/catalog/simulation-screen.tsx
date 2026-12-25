"use client";

import { Skeleton } from "@/components/patterns/skeleton";
import { en } from "@/content/strings/en";
import { MisplacedSheet } from "@/design/illustrations/misplaced-sheet";
import { EnrollSection } from "@/features/enrollment/enroll-section";
import { SystemLink, SystemMessage } from "@/features/shell/system-message";
import type { SimulationId } from "@/lib/api/contracts";
import { useCatalog } from "@/lib/api/query/use-catalog";
import { useShownError } from "@/lib/api/query/use-shown-error";

import { CatalogError } from "./catalog-error";
import {
  Competencies,
  Progress,
  SimulationHeader,
  Squad,
  WhatYouBuild,
} from "./simulation-sections";

/**
 * S-22. CD-28 has no route for one simulation, so it comes from the full list (R5). The list
 * also tells how many enrollments are open.
 */
export function SimulationScreen({
  simulationId,
}: {
  simulationId: SimulationId;
}) {
  const catalog = useCatalog();
  const error = useShownError(catalog);
  const entry = catalog.data?.find(({ id }) => id === simulationId);

  if (error) {
    return (
      <CatalogError
        error={error}
        retrying={catalog.isFetching}
        onRetry={() => void catalog.refetch()}
      />
    );
  }
  if (!catalog.data) return <Skeleton variant="text" count={8} />;
  if (!entry) {
    return (
      <SystemMessage
        illustration={<MisplacedSheet />}
        message={en["system.notFound"]}
      >
        <SystemLink href="/catalog" variant="primary">
          {en["simulation.back"]}
        </SystemLink>
        <SystemLink href="/dashboard">{en["action.goToDashboard"]}</SystemLink>
      </SystemMessage>
    );
  }
  return (
    <div className="grid max-w-300 gap-10">
      <SimulationHeader entry={entry} />
      <WhatYouBuild entry={entry} />
      <EnrollSection entry={entry} catalog={catalog.data} />
      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[4fr_7fr]">
        <Competencies names={entry.baselineCompetencies} />
        <Progress />
      </div>
      <Squad />
    </div>
  );
}
