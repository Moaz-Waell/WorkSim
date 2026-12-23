import type { ApiErrorCode } from "@/lib/api/contracts";

/**
 * What the user reads for each error code (plan §4.5): "{What happened}. {What to do}."
 * A screen may show its own, more exact text, for example with a countdown.
 */
export const errors: Record<ApiErrorCode, string> = {
  ValidationError: "Some fields need a correction. Check the marked ones.",
  InvalidShiftWindow:
    "This shift window is not valid. Choose a start time, a time zone and at least 4 workdays.",
  InvalidEmail: "This email address is not valid. Check the spelling.",
  InvalidCredentials:
    "Email or password is incorrect. Check both and try again.",
  TokenExpired: "Your session has expired. Sign in again to continue.",
  SessionExpired: "Your session has expired. Sign in again to continue.",
  SessionRevoked:
    "You were signed out on this device. Sign in again to continue.",
  FederatedFlowInvalid:
    "This sign-in attempt is no longer valid. Start again from the sign-in page.",
  AccountSuspended:
    "Your account is suspended. Contact the platform administrator if you think this is a mistake.",
  Forbidden: "You don't have access to this page. Go back to your dashboard.",
  EmailNotVerified:
    "Your email is not verified yet. Open the link we sent you, or ask for a new one.",
  WorkspaceLocked:
    "The workspace is still locked. Finish onboarding to open it.",
  CsrfMismatch: "This page is out of date. Reload it and try again.",
  ReadOnlyFile:
    "This file is protected and can't be edited. Change another file instead.",
  NotFound: "We couldn't find that. Check the link, or go back.",
  EnrollmentLimit:
    "You can have at most 2 active simulations, and one per simulation. Finish or withdraw from one first.",
  StageOutOfOrder:
    "This stage is not open yet. Finish the current stage first.",
  OnboardingIncomplete:
    "Some onboarding stages are not confirmed. Confirm them first.",
  RuleViolation:
    "The board does not allow this move. Check the rules of the ticket.",
  StaleSave:
    "A newer version of this file was saved elsewhere. Reload the latest one or overwrite it.",
  NotPassing:
    "The visible tests do not pass on your latest changes. Run them until they pass.",
  BaseBehindMain:
    "main has moved on since you started. Update from main, then submit again.",
  ReplyRequired:
    "This comment has no reply yet. Reply to it before marking it resolved.",
  EmailTaken: "An account with this email already exists. Sign in instead.",
  AlreadyAnswered:
    "You already answered today's standup. The next one comes tomorrow.",
  UnresolvedConflicts:
    "Some files still have conflicts. Resolve them, then submit again.",
  IllegalEnrollmentTransition:
    "This simulation can't be resumed in its current state. Reload the page to see the latest status.",
  ProviderAlreadyLinked:
    "Your WorkSim account is already linked to a different account at this provider. Sign in with that one, or use your password.",
  RepoLimitExceeded:
    "Files can be at most 1 MB and the repository at most 200 files or 10 MB. Make it smaller.",
  AccountLocked:
    "Too many failed attempts. Wait until the lock ends, then try again.",
  RateLimited: "Too many requests. Wait a moment, then try again.",
  IdpUnavailable:
    "The sign-in provider is not responding. Try again later, or sign in with your email and password.",
  LockOrderViolation: "Something went wrong on our side. Try again.",
  EventCascadeTooDeep: "Something went wrong on our side. Try again.",
  InternalError: "Something went wrong on our side. Try again.",
  NetworkError:
    "The server did not answer. Check your connection, then try again.",
  NotImplemented: "This part is not built yet. Come back later.",
};
