import {
  ApiError,
  type PortfolioEnrollment,
  type PublicPortfolioView,
} from "../../contracts";
import type { MetricsApi } from "../../ports";

import type { SimEngine } from "./engine/sim-engine";

/** Reading only. The formulas (MetricsCalculator) and the other operations come in P9.2. */
export function mockMetrics(
  engine: SimEngine,
): Pick<MetricsApi, "publicPortfolio"> {
  return {
    publicPortfolio: (slug) =>
      engine.read("metrics.publicPortfolio", ({ tables }) => {
        const portfolio = Object.values(tables.portfolios).find(
          (row) => row.slug === slug && row.visibility === "public",
        );
        const owner = portfolio && tables.users[portfolio.userId];
        if (!owner) throw new ApiError("NotFound");
        const enrollments = Object.values(tables.enrollments)
          .filter(
            ({ learnerId, status }) =>
              learnerId === owner.id && status !== "withdrawn",
          )
          .map((row): PortfolioEnrollment => {
            const record = tables.metrics[row.id];
            return {
              id: row.id,
              simulationTitle: tables.simulations[row.simulationId]!.title,
              track: row.track,
              status: row.status,
              createdAt: row.createdAt,
              completedAt: row.completedAt,
              eventsHandled: record?.eventsHandled ?? 0,
              knowledgeScores: record?.knowledgeScores ?? [],
              metrics: record?.values ?? [],
            };
          });
        return {
          slug: portfolio.slug,
          fullName: owner.fullName,
          bio: owner.bio,
          skillTags: owner.skillTags,
          enrollments,
        } satisfies PublicPortfolioView;
      }),
  };
}
