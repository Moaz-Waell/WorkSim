import type { EnrollmentId, Instant, SimulationId } from "../common";
import type { Difficulty, EnrollmentStatus, TrackType } from "../enums";
import type { ShiftWindow } from "./auth";

/**
 * CD-28 names these types but not their fields, so the fields are proposed from the SRS and
 * the screens (gap G-UI-4).
 */
export interface CatalogFilter {
  search?: string;
  track?: TrackType;
  difficulties?: Difficulty[];
  domains?: string[];
}

export interface TrackView {
  type: TrackType;
  languages: string[];
  testTools: string[];
  summary: string;
}

export interface CatalogEntry {
  id: SimulationId;
  title: string;
  domain: string;
  description: string;
  difficulty: Difficulty;
  sprintCount: number;
  competencies: string[];
  tracks: TrackView[];
  /** The published version that a new enrollment is pinned to. */
  versionNumber: number;
  /** The caller's open enrollment in this simulation. */
  enrollment?: {
    id: EnrollmentId;
    track: TrackType;
    status: EnrollmentStatus;
    currentSprint: number;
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
  versionNumber: number;
  track: TrackType;
  status: EnrollmentStatus;
  currentSprint: number;
  sprintCount: number;
  startedAt: Instant;
}

/** The six Genesis stages (FR-16). The shift window is the seventh step of the UI. */
export type GenesisStage = 1 | 2 | 3 | 4 | 5 | 6;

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
