import type {
  CatalogFilter,
  EnrollmentId,
  EnrollmentStatus,
  GenesisStage,
  KnowledgeCheckId,
  PullRequestId,
  SandboxRunId,
  TicketId,
  WorkingCopyId,
} from "../contracts";

/**
 * One factory per port. The first part is the port, the second the operation, so
 * `["kanban"]` matches every board query and `["kanban", "board", id]` one board.
 */
export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    me: () => ["auth", "me"] as const,
    pendingLink: () => ["auth", "pendingLink"] as const,
  },
  enrollment: {
    all: ["enrollment"] as const,
    mine: () => ["enrollment", "mine"] as const,
    /** With the status, so that a pause or a resume asks again (I-92). */
    shift: (id: EnrollmentId, status: EnrollmentStatus) =>
      ["enrollment", "shift", id, status] as const,
    catalog: (filter: CatalogFilter = {}) =>
      ["enrollment", "catalog", filter] as const,
    onboarding: (id: EnrollmentId) => ["enrollment", "onboarding", id] as const,
    genesisStage: (id: EnrollmentId, stage: GenesisStage) =>
      ["enrollment", "genesisStage", id, stage] as const,
  },
  notification: {
    all: ["notification"] as const,
    list: () => ["notification", "list"] as const,
  },
  kanban: {
    all: ["kanban"] as const,
    board: (id: EnrollmentId) => ["kanban", "board", id] as const,
    sprints: (id: EnrollmentId) => ["kanban", "sprints", id] as const,
  },
  workspace: {
    all: ["workspace"] as const,
    workspace: (id: EnrollmentId) => ["workspace", "workspace", id] as const,
    workingCopy: (id: TicketId) => ["workspace", "workingCopy", id] as const,
    file: (id: WorkingCopyId, path: string) =>
      ["workspace", "file", id, path] as const,
    run: (id: SandboxRunId) => ["workspace", "run", id] as const,
    diff: (id: WorkingCopyId) => ["workspace", "diff", id] as const,
  },
  review: {
    all: ["review"] as const,
    pullRequest: (id: PullRequestId) => ["review", "pullRequest", id] as const,
  },
  quiz: {
    all: ["quiz"] as const,
    attempt: (id: KnowledgeCheckId) => ["quiz", "attempt", id] as const,
  },
  metrics: {
    all: ["metrics"] as const,
    mine: (id: EnrollmentId) => ["metrics", "mine", id] as const,
    portfolio: (slug: string) => ["metrics", "portfolio", slug] as const,
    deliverables: (slug: string, id: EnrollmentId) =>
      ["metrics", "deliverables", slug, id] as const,
    collaboration: (slug: string, id: EnrollmentId) =>
      ["metrics", "collaboration", slug, id] as const,
  },
};
