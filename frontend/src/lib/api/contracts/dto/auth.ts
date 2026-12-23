import type { Instant, TimeZone, UserId } from "../common";
import type {
  AccountStatus,
  DataRequestKind,
  IdpProvider,
  RequestStatus,
  UiTheme,
  UserRole,
} from "../enums";

/**
 * CD-28 names these types but not their fields. The fields are provisional (G-UI-4) and
 * follow the columns of SDD_04a; `README.md` lists the ones that are not a column.
 */
export interface UserView {
  id: UserId;
  fullName: string;
  email: string;
  emailVerified: boolean;
  role: UserRole;
  status: AccountStatus;
}

export interface RegisterRequest {
  fullName: string;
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

/** A sign-in that waits for the password of the existing account (S-15, I-88). */
export interface PendingLinkView {
  provider: IdpProvider;
  email: string;
}

export interface LinkRequest {
  password: string;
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
  timezone: TimeZone;
  /** Local start time, "HH:mm". */
  shiftStart: string;
  workdays: Weekday[];
}

export interface ProfileView extends UserView {
  bio?: string;
  skillTags: string[];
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

type Clearable = "bio" | "githubUrl" | "linkedinUrl";

/** Only the fields that are present change; `null` clears a field that may be empty. */
export type ProfileRequest = Partial<
  Pick<ProfileView, "fullName" | "skillTags" | "uiTheme" | "shiftWindow"> & {
    [Field in Clearable]: string | null;
  }
>;

export interface DataRequestView {
  kind: DataRequestKind;
  status: RequestStatus;
  requestedAt: Instant;
  completedAt?: Instant;
  /** Both present once an export is completed. */
  downloadUrl?: string;
  exportExpiresAt?: Instant;
}
