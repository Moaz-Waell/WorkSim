import type { EnrollmentId, Instant, SimulationId, TimeZone } from "../common";
import type { Difficulty, EnrollmentStatus, TrackType } from "../enums";
import type { ShiftWindow } from "./auth";

/**
 * CD-28 names these types but not their fields. The fields are provisional (G-UI-4) and
 * follow the columns of SDD_04a; `README.md` lists the ones that are not a column.
 */
export interface CatalogFilter {
  search?: string;
  track?: TrackType;
  difficulties?: Difficulty[];
  domains?: string[];
}

export interface TrackView {
  track: TrackType;
  languages: string[];
  testTools: string[];
  summary: string;
}

export interface CatalogEntry {
  id: SimulationId;
  title: string;
  businessDomain: string;
  description: string;
  difficulty: Difficulty;
  estimatedSprints: number;
  baselineCompetencies: string[];
  tracks: TrackView[];
  /** The published version that a new enrollment is pinned to. */
  versionNo: number;
  /** The caller's open enrollment in this simulation. */
  enrollment?: {
    id: EnrollmentId;
    track: TrackType;
    status: EnrollmentStatus;
    /** Absent until onboarding is complete. */
    currentSprintNo?: number;
  };
}

export interface EnrollRequest {
  simulationId: SimulationId;
  track: TrackType;
}

export interface EnrollmentView {
  id: EnrollmentId;
  simulationId: SimulationId;
  simulationTitle: string;
  versionNo: number;
  track: TrackType;
  status: EnrollmentStatus;
  /** Absent until onboarding is complete. */
  currentSprintNo?: number;
  estimatedSprints: number;
  createdAt: Instant;
}

/** The six Genesis stages (FR-16). The shift window is the seventh step of the UI. */
export type GenesisStage = 1 | 2 | 3 | 4 | 5 | 6;

/** One row of the learner's enrollment list, which leaves out withdrawn ones (I-89). */
export interface EnrollmentCard {
  id: EnrollmentId;
  simulationId: SimulationId;
  simulationTitle: string;
  track: TrackType;
  status: EnrollmentStatus;
  /** Absent until onboarding is complete. */
  currentSprintNo?: number;
  sprintCount: number;
  /** How many Genesis stages are confirmed. */
  genesisConfirmed: 0 | GenesisStage;
  workspaceUnlocked: boolean;
  createdAt: Instant;
  activatedAt?: Instant;
  completedAt?: Instant;
}

/** Read again at `nextChangeAt` and when the enrollment pauses or resumes, never on a timer (I-92). */
export interface ShiftStatusView {
  enrollmentId: EnrollmentId;
  enrollmentStatus: EnrollmentStatus;
  onShift: boolean;
  timezone: TimeZone;
  /** The next start or end of a shift. */
  nextChangeAt: Instant;
}

export interface OnboardingView {
  enrollmentId: EnrollmentId;
  confirmedStages: GenesisStage[];
  /** The first stage that is not confirmed; absent when all are. */
  currentStage?: GenesisStage;
  completed: boolean;
}

export interface ArtifactView {
  stage: GenesisStage;
  title: string;
  /** The narrative author, such as "Business Analyst". Not a squad agent. */
  author: string;
  revision: number;
  /** Markdown. For the BPMN stage, the text alternative of the diagram. */
  body: string;
  /** Only for the BPMN stage: the pre-rendered SVG. */
  diagramUrl?: string;
}

export type ShiftWindowRequest = ShiftWindow;
