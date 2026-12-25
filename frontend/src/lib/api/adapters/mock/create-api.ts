import type { Api } from "../../ports";
import { unimplementedPorts, unimplementedRealtime } from "../not-implemented";

import { mockAuth } from "./auth";
import type { SimEngine } from "./engine/sim-engine";
import { mockEnrollment } from "./enrollment";
import { mockEnrollmentStatus } from "./enrollment-status";
import { mockKanban } from "./kanban";
import { mockMetrics } from "./metrics";
import { mockNotification } from "./notification";
import { mockReview } from "./review";
import { mockWorkspace } from "./workspace";

/** The ports over one engine. What a later task builds rejects with `NotImplementedError`. */
export function createMockApi(engine: SimEngine): Api {
  const missing = unimplementedPorts();
  return {
    ...missing,
    auth: { ...missing.auth, ...mockAuth(engine) },
    enrollment: {
      ...missing.enrollment,
      ...mockEnrollment(engine),
      ...mockEnrollmentStatus(engine),
    },
    notification: { ...missing.notification, ...mockNotification(engine) },
    kanban: { ...missing.kanban, ...mockKanban(engine) },
    workspace: { ...missing.workspace, ...mockWorkspace(engine) },
    review: { ...missing.review, ...mockReview(engine) },
    metrics: { ...missing.metrics, ...mockMetrics(engine) },
    realtime: unimplementedRealtime(),
    admin: {},
    cert: {},
  };
}
