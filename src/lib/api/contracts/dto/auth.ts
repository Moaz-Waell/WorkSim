import type { Instant, TimeZone, UserId } from "../common";
import type {
  AccountStatus,
  DataRequestKind,
  RequestStatus,
  UiTheme,
  UserRole,
} from "../enums";

/**
 * CD-28 names these types but not their fields, so the fields are proposed from the SRS and
 * the screens (gap G-UI-4).
 */
export interface UserView {
  id: UserId;
  displayName: string;
  email: string;
  emailVerified: boolean;
  role: UserRole;
  status: AccountStatus;
}

export interface RegisterRequest {
  displayName: string;
  email: string;
  password: string;
  acceptsDataProcessing: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

/** The tokens travel in HttpOnly cookies, so the UI sees only who signed in. */
export interface SessionResponse {
  user: UserView;
  expiresAt: Instant;
}

export interface EmailRequest {
  email: string;
}

export interface ResetRequest {
  token: string;
  password: string;
}

/** 0 is Sunday, as in `Date.getDay()`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** An 8-hour shift on at least 4 workdays (FR-19). */
export interface ShiftWindow {
  timeZone: TimeZone;
  /** Local start time, "HH:mm". */
  start: string;
  workdays: Weekday[];
}

export interface ProfileView extends UserView {
  bio: string;
  skills: string[];
  avatarUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  uiTheme: UiTheme;
  emailDigestEnabled: boolean;
  /** Absent until the first onboarding is complete. */
  shiftWindow?: ShiftWindow;
  /** A change that starts on the next business day (ADR-030). */
  nextShiftWindow?: ShiftWindow & { effectiveFrom: Instant };
}

/** Only the fields that are present change. */
export type ProfileRequest = Partial<
  Pick<
    ProfileView,
    | "displayName"
    | "bio"
    | "skills"
    | "avatarUrl"
    | "githubUrl"
    | "linkedinUrl"
    | "uiTheme"
    | "shiftWindow"
  >
>;

export interface DataRequestView {
  kind: DataRequestKind;
  status: RequestStatus;
  requestedAt: Instant;
  /** Present once an export is completed. */
  downloadUrl?: string;
}
