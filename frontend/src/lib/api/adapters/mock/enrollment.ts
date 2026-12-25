import type { CatalogEntry, CatalogFilter } from "../../contracts";
import type { EnrollmentApi } from "../../ports";

import {
  createEnrollment,
  openEnrollments,
  publishedVersion,
  toEnrollmentView,
} from "./engine/enrollment-service";
import type { SimEngine } from "./engine/sim-engine";

function matches(entry: CatalogEntry, filter: CatalogFilter): boolean {
  const { search, track, difficulties, domains } = filter;
  const text = `${entry.title} ${entry.businessDomain} ${entry.description}`;
  return (
    (!search || text.toLowerCase().includes(search.trim().toLowerCase())) &&
    (!track || entry.tracks.some((offer) => offer.track === track)) &&
    (!difficulties?.length || difficulties.includes(entry.difficulty)) &&
    (!domains?.length || domains.includes(entry.businessDomain))
  );
}

/** The other enrollment operations are in `enrollment-status.ts`, onboarding comes in P3.1. */
export function mockEnrollment(
  engine: SimEngine,
): Pick<EnrollmentApi, "catalog" | "enroll"> {
  return {
    catalog: (filter) =>
      engine.read("enrollment.catalog", ({ tables, user }) => {
        const open = openEnrollments(tables, user.id);
        return Object.values(tables.simulations)
          .flatMap((simulation): CatalogEntry[] => {
            const version = publishedVersion(tables, simulation.id);
            if (!version) return [];
            const enrollment = open.find(
              (row) => row.simulationId === simulation.id,
            );
            return [
              {
                ...simulation,
                versionNo: version.versionNo,
                difficulty: version.difficulty,
                estimatedSprints: version.estimatedSprints,
                baselineCompetencies: version.baselineCompetencies,
                description: version.description,
                tracks: version.tracks,
                ...(enrollment && {
                  enrollment: {
                    id: enrollment.id,
                    track: enrollment.track,
                    status: enrollment.status,
                    currentSprintNo: enrollment.currentSprintNo,
                  },
                }),
              },
            ];
          })
          .filter((entry) => matches(entry, filter));
      }),
    enroll: ({ simulationId, track }) =>
      engine.write("enrollment.enroll", ({ tables, user, now }) =>
        toEnrollmentView(
          tables,
          createEnrollment(tables, {
            simulationId,
            track,
            learnerId: user.id,
            now,
          }),
        ),
      ),
  };
}
