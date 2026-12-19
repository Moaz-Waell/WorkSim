import type {
  CatalogEntry,
  CatalogFilter,
  EnrollmentStatus,
} from "../../contracts";
import type { EnrollmentApi } from "../../ports";

import type { SimEngine } from "./engine/sim-engine";

const OPEN: EnrollmentStatus[] = ["onboarding", "active", "paused"];

function matches(entry: CatalogEntry, filter: CatalogFilter): boolean {
  const { search, track, difficulties, domains } = filter;
  const text = `${entry.title} ${entry.domain} ${entry.description}`;
  return (
    (!search || text.toLowerCase().includes(search.trim().toLowerCase())) &&
    (!track || entry.tracks.some(({ type }) => type === track)) &&
    (!difficulties?.length || difficulties.includes(entry.difficulty)) &&
    (!domains?.length || domains.includes(entry.domain))
  );
}

/** Enrolling comes in P2.2, onboarding in P3.1. */
export function mockEnrollment(
  engine: SimEngine,
): Pick<EnrollmentApi, "catalog"> {
  return {
    catalog: (filter) =>
      engine.read("enrollment.catalog", ({ tables, user }) =>
        Object.values(tables.versions)
          .filter(({ status }) => status === "published")
          .map((version): CatalogEntry => {
            const simulation = tables.simulations[version.simulationId]!;
            const enrollment = Object.values(tables.enrollments).find(
              (row) =>
                row.userId === user.id &&
                OPEN.includes(row.status) &&
                tables.versions[row.versionId]?.simulationId === simulation.id,
            );
            return {
              ...simulation,
              tracks: version.tracks,
              versionNumber: version.number,
              ...(enrollment && {
                enrollment: {
                  id: enrollment.id,
                  track: enrollment.track,
                  status: enrollment.status,
                  currentSprint: enrollment.currentSprint,
                },
              }),
            };
          })
          .filter((entry) => matches(entry, filter)),
      ),
  };
}
