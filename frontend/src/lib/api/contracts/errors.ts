/**
 * The error catalogue of CD-28 §5 (`ErrorMapper`), code by code with its HTTP status.
 * `tests/unit/contracts.errors.test.ts` compares it with SDD_04b9.
 */
export const ERROR_STATUS = {
  ValidationError: 422,
  InvalidShiftWindow: 422,
  InvalidEmail: 422,
  InvalidCredentials: 401,
  TokenExpired: 401,
  SessionExpired: 401,
  SessionRevoked: 401,
  FederatedFlowInvalid: 401,
  AccountSuspended: 403,
  Forbidden: 403,
  EmailNotVerified: 403,
  WorkspaceLocked: 403,
  CsrfMismatch: 403,
  ReadOnlyFile: 403,
  NotFound: 404,
  EnrollmentLimit: 409,
  StageOutOfOrder: 409,
  OnboardingIncomplete: 409,
  RuleViolation: 409,
  StaleSave: 409,
  NotPassing: 409,
  BaseBehindMain: 409,
  ReplyRequired: 409,
  EmailTaken: 409,
  AlreadyAnswered: 409,
  UnresolvedConflicts: 409,
  IllegalEnrollmentTransition: 409,
  ProviderAlreadyLinked: 409,
  RepoLimitExceeded: 413,
  AccountLocked: 423,
  RateLimited: 429,
  IdpUnavailable: 503,
  LockOrderViolation: 500,
  EventCascadeTooDeep: 500,
} as const;

export type CatalogueErrorCode = keyof typeof ERROR_STATUS;

/** Not in CD-28: states that only the client can name. */
export const CLIENT_ERROR_STATUS = {
  /** Any unmapped server error: a 500 with a correlation id only. */
  InternalError: 500,
  /** The request never reached the server. */
  NetworkError: 0,
  /** The adapter has no implementation of the operation yet. */
  NotImplemented: 501,
} as const;

export type ApiErrorCode =
  CatalogueErrorCode | keyof typeof CLIENT_ERROR_STATUS;

export interface ApiErrorDetails {
  /** The rule that was hit, for example "T2" or "FR-23" (UI-23). */
  rule?: string;
  /** Seconds to wait (`Retry-After`, or the remaining lockout). */
  retryAfter?: number;
  /** Messages by field name. */
  fieldErrors?: Record<string, string>;
  /** The correlation id of a 500, shown as "Reference: {id}" (UI-58). */
  reference?: string;
}

const STATUSES: Record<ApiErrorCode, number> = {
  ...ERROR_STATUS,
  ...CLIENT_ERROR_STATUS,
};

/**
 * What every port method rejects with (FE-R4). The text for the user comes from
 * `src/content/strings/errors.ts`; `message` is for logs.
 */
export class ApiError extends Error {
  override readonly name: string = "ApiError";
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly rule?: string;
  readonly retryAfter?: number;
  readonly fieldErrors?: Record<string, string>;
  readonly reference?: string;

  constructor(code: ApiErrorCode, details: ApiErrorDetails = {}) {
    super(details.rule ? `${code} (${details.rule})` : code);
    this.code = code;
    this.status = STATUSES[code];
    Object.assign(this, details);
  }
}

/** The operation belongs to a later task. Carries its name, such as "review.submit". */
export class NotImplementedError extends ApiError {
  override readonly name = "NotImplementedError";
  readonly operation: string;

  constructor(operation: string) {
    super("NotImplemented");
    this.message = `${operation} is not implemented in this adapter yet`;
    this.operation = operation;
  }
}
