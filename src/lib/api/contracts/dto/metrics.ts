import type { EnrollmentId, Instant, Page } from "../common";
import type {
  EnrollmentStatus,
  MetricCode,
  TrackType,
  Verdict,
  Visibility,
} from "../enums";

/**
 * CD-28 names these types but not their fields. The fields are provisional (G-UI-4) and
 * follow the columns of SDD_04a; `README.md` lists the ones that are not a column.
 */
export interface MetricValue {
  metric: MetricCode;
  /** 0 to 100; absent while there is nothing to measure ("Not yet available"). */
  value?: number;
}

export interface MetricsView {
  enrollmentId: EnrollmentId;
  metrics: MetricValue[];
  computedAt: Instant;
}

export interface SlugRequest {
  slug: string;
}

export interface VisibilityRequest {
  visibility: Visibility;
}

export interface PortfolioEnrollment {
  id: EnrollmentId;
  simulationTitle: string;
  track: TrackType;
  status: EnrollmentStatus;
  createdAt: Instant;
  completedAt?: Instant;
  eventsHandled: number;
  knowledgeScores: { sprintNo: number; scorePct: number }[];
  metrics: MetricValue[];
}

export interface PublicPortfolioView {
  slug: string;
  fullName: string;
  bio?: string;
  skillTags: string[];
  avatarUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  enrollments: PortfolioEnrollment[];
}

export interface Deliverable {
  ticketKey: string;
  title: string;
  revisionCount: number;
  verdicts: Verdict[];
  mergedAt: Instant;
  unifiedDiff: string;
  recordedAt: Instant;
}

export interface DeliverablesPage {
  items: Deliverable[];
}

export interface CollaborationEntry {
  ticketKey?: string;
  author: string;
  isAgent: boolean;
  text: string;
  recordedAt: Instant;
}

export type CollaborationPage = Page<CollaborationEntry>;
