import type { EnrollmentId, Instant, Page } from "../common";
import type {
  EnrollmentStatus,
  MetricCode,
  TrackType,
  Verdict,
  Visibility,
} from "../enums";

/**
 * CD-28 names these types but not their fields, so the fields are proposed from the SRS and
 * the screens (gap G-UI-4).
 */
export interface MetricValue {
  code: MetricCode;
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
  startedAt: Instant;
  completedAt?: Instant;
  eventsHandled: number;
  knowledgeScores: { sprint: number; score: number }[];
  metrics: MetricValue[];
}

export interface PublicPortfolioView {
  slug: string;
  displayName: string;
  bio: string;
  skills: string[];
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
  diff: string;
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
