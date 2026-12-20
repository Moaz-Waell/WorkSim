import type {
  CollaborationPage,
  Cursor,
  DeliverablesPage,
  EnrollmentId,
  MetricsView,
  PublicPortfolioView,
  SlugRequest,
  VisibilityRequest,
} from "../contracts";

/** CD-28b `MetricsRouter`. The three public operations need no session. */
export interface MetricsApi {
  myMetrics(enrollmentId: EnrollmentId): Promise<MetricsView>;
  changeSlug(body: SlugRequest): Promise<void>;
  setVisibility(body: VisibilityRequest): Promise<void>;
  publicPortfolio(slug: string): Promise<PublicPortfolioView>;
  publicDeliverables(
    slug: string,
    enrollmentId: EnrollmentId,
  ): Promise<DeliverablesPage>;
  publicCollaboration(
    slug: string,
    enrollmentId: EnrollmentId,
    cursor?: Cursor,
  ): Promise<CollaborationPage>;
}
