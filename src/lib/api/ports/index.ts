import type { AdminApi } from "./admin";
import type { AuthApi } from "./auth";
import type { CertApi } from "./cert";
import type { EnrollmentApi } from "./enrollment";
import type { KanbanApi } from "./kanban";
import type { MetricsApi } from "./metrics";
import type { NotificationApi } from "./notification";
import type { QuizApi } from "./quiz";
import type { RealtimeApi } from "./realtime";
import type { ReviewApi } from "./review";
import type { WorkspaceApi } from "./workspace";

/**
 * One port per CD-28 router, operation by operation (FE-R4). What the server reads from the
 * cookie or the connection (`refreshCookie`, `client`) is not a parameter, and no port takes
 * a user id (FE-R5). Every method rejects with an `ApiError`.
 */
export interface RestPorts {
  auth: AuthApi;
  enrollment: EnrollmentApi;
  notification: NotificationApi;
  kanban: KanbanApi;
  workspace: WorkspaceApi;
  review: ReviewApi;
  quiz: QuizApi;
  metrics: MetricsApi;
}

export interface Api extends RestPorts {
  realtime: RealtimeApi;
  admin: AdminApi;
  cert: CertApi;
}

/** "kanban.moveTicket" and so on. */
export type OperationName = {
  [Port in keyof RestPorts]: `${Port}.${keyof RestPorts[Port] & string}`;
}[keyof RestPorts];

export type {
  AdminApi,
  AuthApi,
  CertApi,
  EnrollmentApi,
  KanbanApi,
  MetricsApi,
  NotificationApi,
  QuizApi,
  RealtimeApi,
  ReviewApi,
  WorkspaceApi,
};
