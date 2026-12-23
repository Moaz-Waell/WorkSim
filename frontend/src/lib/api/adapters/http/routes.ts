import type { RestPorts } from "../../ports";

export interface Route {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** As in CD-28 §4. Each `{…}` takes the next argument of the operation. */
  path: string;
  /** Arguments after those of the path, sent in the query string. */
  query?: readonly string[];
}

type RouteTable = {
  readonly [Port in keyof RestPorts]: {
    readonly [Operation in keyof RestPorts[Port]]: Route;
  };
};

/**
 * The CD-28 route catalogue (SDD_04b9 §4). `tests/unit/api.routes.test.ts` compares every
 * method, path and query with the specification.
 */
export const ROUTES: RouteTable = {
  auth: {
    register: { method: "POST", path: "/api/auth/register" },
    verifyEmail: { method: "POST", path: "/api/auth/verify-email" },
    resendVerification: {
      method: "POST",
      path: "/api/auth/verify-email/resend",
    },
    login: { method: "POST", path: "/api/auth/login" },
    refresh: { method: "POST", path: "/api/auth/refresh" },
    logout: { method: "POST", path: "/api/auth/logout" },
    requestPasswordReset: { method: "POST", path: "/api/auth/password-reset" },
    resetPassword: { method: "POST", path: "/api/auth/password-reset/confirm" },
    federatedStartUrl: {
      method: "GET",
      path: "/api/auth/oidc/{provider}/start",
      query: ["returnTo"],
    },
    pendingLink: { method: "GET", path: "/api/auth/oidc/link" },
    linkFederated: { method: "POST", path: "/api/auth/oidc/link" },
    me: { method: "GET", path: "/api/auth/me" },
    updateProfile: { method: "PATCH", path: "/api/auth/me" },
    requestDataExport: { method: "POST", path: "/api/auth/me/export" },
    requestDeletion: { method: "POST", path: "/api/auth/me/deletion" },
  },
  enrollment: {
    catalog: { method: "GET", path: "/api/simulations" },
    myEnrollments: { method: "GET", path: "/api/enrollments" },
    enroll: { method: "POST", path: "/api/enrollments" },
    onboarding: { method: "GET", path: "/api/enrollments/{id}/onboarding" },
    genesisStage: {
      method: "GET",
      path: "/api/enrollments/{id}/onboarding/stages/{n}",
    },
    confirmStage: {
      method: "POST",
      path: "/api/enrollments/{id}/onboarding/stages/{n}/confirm",
    },
    completeOnboarding: {
      method: "POST",
      path: "/api/enrollments/{id}/onboarding/complete",
    },
    resume: { method: "POST", path: "/api/enrollments/{id}/resume" },
    shift: { method: "GET", path: "/api/enrollments/{id}/shift" },
    withdraw: { method: "POST", path: "/api/enrollments/{id}/withdraw" },
  },
  notification: {
    list: { method: "GET", path: "/api/notifications", query: ["cursor"] },
    markRead: { method: "POST", path: "/api/notifications/{id}/read" },
    markAllRead: { method: "POST", path: "/api/notifications/read-all" },
    setDigest: { method: "PUT", path: "/api/notifications/digest" },
  },
  kanban: {
    board: { method: "GET", path: "/api/enrollments/{id}/board" },
    sprints: { method: "GET", path: "/api/enrollments/{id}/sprints" },
    moveTicket: { method: "POST", path: "/api/tickets/{id}/move" },
    flagBlocked: { method: "POST", path: "/api/tickets/{id}/flag" },
    clearFlag: { method: "DELETE", path: "/api/tickets/{id}/flag" },
    answerStandup: { method: "POST", path: "/api/standups/{id}/answer" },
  },
  workspace: {
    workspace: { method: "GET", path: "/api/enrollments/{id}/workspace" },
    openWorkingCopy: { method: "GET", path: "/api/tickets/{id}/working-copy" },
    file: {
      method: "GET",
      path: "/api/working-copies/{id}/files",
      query: ["path"],
    },
    saveFile: { method: "PUT", path: "/api/working-copies/{id}/files" },
    recordPaste: { method: "POST", path: "/api/working-copies/{id}/pastes" },
    runVisibleTests: { method: "POST", path: "/api/working-copies/{id}/runs" },
    runStatus: { method: "GET", path: "/api/runs/{id}" },
    diffSummary: { method: "GET", path: "/api/working-copies/{id}/diff" },
    updateFromMain: {
      method: "POST",
      path: "/api/working-copies/{id}/update-from-main",
    },
    resolveConflict: {
      method: "POST",
      path: "/api/working-copies/{id}/conflicts/resolve",
    },
  },
  review: {
    submit: { method: "POST", path: "/api/working-copies/{id}/pull-request" },
    pullRequest: { method: "GET", path: "/api/pull-requests/{id}" },
    reply: { method: "POST", path: "/api/comments/{id}/replies" },
    resolve: { method: "POST", path: "/api/comments/{id}/resolve" },
    withdraw: { method: "POST", path: "/api/pull-requests/{id}/withdraw" },
  },
  quiz: {
    currentAttempt: {
      method: "GET",
      path: "/api/knowledge-checks/{id}/attempts/current",
    },
    answer: { method: "POST", path: "/api/attempts/{id}/answers" },
    startRetake: {
      method: "POST",
      path: "/api/knowledge-checks/{id}/attempts",
    },
  },
  metrics: {
    myMetrics: { method: "GET", path: "/api/enrollments/{id}/metrics" },
    changeSlug: { method: "PUT", path: "/api/portfolio/slug" },
    setVisibility: { method: "PUT", path: "/api/portfolio/visibility" },
    publicPortfolio: { method: "GET", path: "/api/public/portfolios/{slug}" },
    publicDeliverables: {
      method: "GET",
      path: "/api/public/portfolios/{slug}/deliverables",
      query: ["enrollment"],
    },
    publicCollaboration: {
      method: "GET",
      path: "/api/public/portfolios/{slug}/collaboration",
      query: ["enrollment", "cursor"],
    },
  },
};

/**
 * Routes of CD-28 without a port method. The provider sends the browser to the callback, and
 * the server answers with a redirect to a page of the app (I-87, I-93).
 */
export const NAVIGATION_ROUTES = {
  "auth.federatedCallback": {
    method: "GET",
    path: "/api/auth/oidc/{provider}/callback",
    query: ["code", "state"],
  },
} as const satisfies Record<string, Route>;
