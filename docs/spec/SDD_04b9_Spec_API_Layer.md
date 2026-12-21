# WorkSim — SDD §4, Step 4B: Class Diagrams — CD-28: API Layer & Routers

> Part of `claude/SDD_04_Class_Diagram.md` (index: conventions C-1 – C-13, CD-00, package catalogue, patterns, SOLID gate, UML standards). Baseline: SRS v1.1 rev. h · ADR-001 – ADR-033 · SDD_04a rev. 2 (locked) · SDD_04 Batches 1 – 8 (locked 2026-11-19). Notation: `SDD_04b2` §1. Every diagram is validated with mermaid-cli 11.
> **Status:** **approved and locked 2026-11-20** (P-23 option (b); I-57 – I-60 confirmed 2026-11-20). Added after the team approved **P-23 option (b)** (SDD_03 index §3): the `api/` layer, until now only a package in CD-00a, gets its own specification panels so that every REST and WebSocket entry point drawn in SDD_03 is a real class. Contents: **CD-28a** request pipeline, `AuthRouter`, `EnrollmentRouter`, `NotificationRouter` (I-83) and `WebSocketGateway`; **CD-28b** `KanbanRouter`, `WorkspaceRouter`, `ReviewRouter`, `QuizRouter` (I-75), `MetricsRouter`. Amendments (§6): **I-57 – I-60** confirmed with the lock; **I-61 – I-64** (Phase 3–4 refactor, `SDD_03c`) **confirmed 2026-11-20**, which closes open gap G-5 and adds three `WorkspaceRouter` operations to CD-28b (re-rendered); **I-65 – I-67** (Phase 5 refactor, `SDD_03d`) **confirmed 2026-11-20 with the Phase 5 lock**; **I-68 – I-71** (Phase 6 refactor, `SDD_03e`) **confirmed 2026-11-20 with the Phase 6 lock** (none changes a CD-28 class; I-68 states that `WebSocketGateway` never opens a Unit of Work); **I-72 – I-74** (Phase 7 refactor, `SDD_03f`) **confirmed 2026-11-20 with the Phase 7 lock** (none changes a CD-28 class); **I-75 – I-78** (Phase 8 refactor, `SDD_03g`) **confirmed 2026-11-21 with the Phase 8 lock**: I-75 adds `QuizRouter` to CD-28b (re-rendered 2026-11-21; 11 classes in CD-28, 441 in total); I-76 – I-78 change no CD-28 class; **I-79 – I-82** (Phase 9 refactor, `SDD_03h`) **confirmed 2026-11-21 with the Phase 9 lock**: `MetricsRouter` gains the public deliverables and collaboration operations and takes the public slug as text (I-79, CD-28b), `RequestGuard` gains the per-client throttle `throttleClient` (I-82, CD-28a); both panels re-rendered 2026-11-21 (operations only, class count unchanged at 441); I-80 and I-81 change no CD-28 class. **I-83 – I-85** (Detailed Use Case Specifications Part 1, `SDD_02c` §8.1 DN-1, DN-6, DN-8, DN-11) **confirmed 2026-11-22**: `NotificationRouter` added to CD-28a (I-83; 12 classes in CD-28, **442** in total), `WorkspaceRouter.resolveConflict` added to CD-28b (I-84), three error codes added to §5 (I-85); both panels re-rendered 2026-11-22. **I-86 – I-93** (CD-28 amendment **Batch A**, the G-UI-5 gaps 1 – 7 and 24 of `frontend/UI_PROGRESS.md` §9; draft `claude/SDD_04b9a_CD28_BatchA_Draft.md`; baseline SRS v1.1 rev. i · ADR-001 – ADR-034) **confirmed 2026-12-21** with Q-A1 – Q-A4: nine routes on `AuthRouter` (+5: resend verification, federated start, callback, pending link, link), `EnrollmentRouter` (+3: enrollment list, resume, shift status) and `KanbanRouter` (+1: sprint summaries with knowledge-check state); the changed `IdentitySvc.loginFederated`; value objects `FlowClaims` (CD-25b) and `FederatedOutcome` (CD-26b), so **444** classes in total; the domain-only enumeration `FlowPurpose` (CD-03b); the rate rule `verify_resend`; four error codes; both panels re-rendered 2026-12-21. No SRS, ADR or schema change. Amendments change no other locked diagram except where §6 names a re-drawn panel; they are stated here and in the index §11, as I-53 did.

**Layer.** All classes in this part live in `api/` (CD-00a), the outermost application layer and one of the two composition roots. They carry the stereotype «boundary» (the UML / Jacobson boundary class: the system's interface to an actor). Only the operations are specified; routers hold no state except their injected collaborators.

**Scope.** The seven classes named by the team (`WebSocketGateway`, `AuthRouter`, `EnrollmentRouter`, `KanbanRouter`, `WorkspaceRouter`, `ReviewRouter`, `MetricsRouter`) plus three supporting classes every route needs: the abstract base `ApiRouter`, `RequestGuard` (authentication, CSRF, role, rate limit) and `ErrorMapper` (error catalog, NFR-22). The quiz router was added this way with the SEQ-42 refactor (`QuizRouter`, I-75, confirmed 2026-11-21), and the notification router with the Detailed Use Case Specifications (`NotificationRouter`, I-83, confirmed 2026-11-22); admin and certification routers are added in the same style when the flows that use them (Tier-2, deferred Extended diagrams) are drawn.

---

## 1. Rules of the `api/` layer

| # | Rule | Enforced by |
|---|---|---|
| R-1 | A router or the gateway calls **application services** (`services/`) and, for live agent turns only, `AgentOrchestrator` (`agents/`). It never calls a repository or read port and never changes a domain object. The ports it may use are request-level infrastructure from `services/ports/`: `TokenIssuer` and `RateLimiter` (through `RequestGuard`), `PresenceStore` and the subscription side of `EventPublisher` (gateway). | CD-00a arrows; `import-linter` contract 1 (index §7.2) extended with a forbidden contract `api → repositories` |
| R-2 | Every route declares `RequestGuard` as a FastAPI dependency: `authenticate` (access JWT from the HttpOnly cookie), `requireCsrf` (double-submit token on every state-changing method), `authorize` (role permission of the route, FR-09), `throttle` (`api_per_user`, 100 / min, NFR-17). Public routes skip `authenticate` and `authorize` only: `register`, `verifyEmail`, `login`, `refresh`, `requestPasswordReset`, `resetPassword`, `publicPortfolio`, `publicDeliverables`, `publicCollaboration`, and the four federated routes `federatedStart`, `federatedCallback`, `pendingLink`, `linkFederated` (I-87, I-88). The three public portfolio routes and the four federated routes have no access claims, so they are throttled per client with `throttleClient` (`public_per_ip`, I-82) instead of `throttle`; on the federated routes the caller's identity comes only from the signed flow cookie (I-87). `resendVerification` is not public: an unverified learner can sign in (UC-01), so it is authenticated (I-86). | Route table §4 |
| R-3 | The caller's identity comes **only** from `AccessClaims.userId`, never from a path or body field. Every route scoped to an enrollment first calls `EnrollSvc.access(userId, enrollmentId)`, which answers `NotFound` when the enrollment belongs to someone else, so another learner's ids cannot be probed (404, not 403). **Resource-scoped routes** (keyed by a ticket, working-copy, run, pull-request, comment or notification id) pass `claims.userId` to the service, and the service checks ownership with `EnrollSvc.access` before it locks anything (I-63, I-65) or, for a notification, by its recipient (I-83); the answer for another user's resource is the same `NotFound`. | `EnrollSvc.access` (I-58); service-side check (I-63, I-65, I-83) |
| R-4 | Request bodies are Pydantic v2 DTOs (`schemas/`). A router converts them into domain value objects (`Email`, `ShiftWindow`, `PortfolioSlug`, …); a value object that rejects its input is a 422 with field errors before any service runs. **Exception (I-79):** the public portfolio routes take the slug as path text (`slug: str`); `MetricsSvc` parses it, and a slug `PortfolioSlug.parse` rejects is `NotFound` (404), the same answer as every other unavailable portfolio, so the format check reveals nothing (FR-85, I-18). | `schemas/` → `domain/shared` types (CD-00a); I-79 |
| R-5 | A router makes **one** service call per write (plus the R-3 ownership read). Business rules, transactions and locks belong to the service; `ErrorMapper` turns every `DomainError` into an error-catalog response. | Code review; SOLID row S |

## 2. CD-28a — Request pipeline, `AuthRouter`, `EnrollmentRouter`, `NotificationRouter`, `WebSocketGateway`

> **2026-11-21 (I-82 confirmed with the Phase 9 lock):** `RequestGuard` gains `throttleClient(client: ClientInfo)` with the rule `public_per_ip`; the «use» label on `RateLimiter` names both rules. Re-rendered with mermaid-cli 11.16.0.

> **2026-11-22 (I-83 confirmed with the SDD_02c Part 1 lock):** `NotificationRouter` added with its «call» dependencies on `NotifySvc` (stub of CD-22) and `IdentitySvc` (digest preference). Re-rendered with mermaid-cli 11.

> **2026-12-21 (I-86 – I-89, I-91 – I-93 confirmed, Batch A):** `AuthRouter` gains `resendVerification`, `federatedStart`, `federatedCallback`, `pendingLink` and `linkFederated` (11 → 16 operations) and the «call» `AdminSvc.recordSecurityEvent` for a rejected callback (I-93); `EnrollmentRouter` gains `myEnrollments`, `resume` and `shift` (7 → 10); the «call» label on `EnrollSvc` names `enrollments`, `resumeByLearner` and `shiftStatus`. Re-rendered with mermaid-cli 11.16.0.

```mermaid
classDiagram
    direction TB
    class TokenIssuer {
        <<stub · CD-25b>>
    }
    class RateLimiter {
        <<stub · CD-25a>>
    }
    class PresenceStore {
        <<stub · CD-25a>>
    }
    class EventPublisher {
        <<stub · CD-25c>>
    }
    class IdentitySvc {
        <<stub · CD-26b>>
    }
    class AdminSvc {
        <<stub · CD-23b>>
    }
    class EnrollSvc {
        <<stub · CD-26c>>
    }
    class ChatSvc {
        <<stub · CD-26c>>
    }
    class NotifySvc {
        <<stub · CD-22>>
    }
    class AgentOrchestrator {
        <<stub · CD-17b>>
    }
    class ApiRouter {
        <<abstract · boundary>>
        #prefix: str
        #guard: RequestGuard
        #errors: ErrorMapper
    }
    class RequestGuard {
        <<boundary>>
        +authenticate(request: HttpRequest) AccessClaims
        +requireCsrf(request: HttpRequest, claims: AccessClaims) None
        +authorize(claims: AccessClaims, permission: Permission) None
        +throttle(claims: AccessClaims) None
        +throttleClient(client: ClientInfo) None
    }
    class ErrorMapper {
        <<boundary>>
        +toResponse(error: DomainError) ProblemResponse
    }
    class AuthRouter {
        <<boundary>>
        +register(body: RegisterRequest) UserView
        +verifyEmail(token: SecretToken) None
        +resendVerification() None
        +login(body: LoginRequest, client: ClientInfo) SessionResponse
        +refresh(refreshCookie: SecretToken) SessionResponse
        +logout(refreshCookie: SecretToken) None
        +requestPasswordReset(body: EmailRequest) None
        +resetPassword(body: ResetRequest) None
        +federatedStart(provider: IdpProvider, returnTo: str [0..1]) RedirectResponse
        +federatedCallback(provider: IdpProvider, code: str, state: str, flowCookie: FlowToken) RedirectResponse
        +pendingLink(linkCookie: FlowToken) PendingLinkView
        +linkFederated(linkCookie: FlowToken, body: LinkRequest, client: ClientInfo) SessionResponse
        +me() ProfileView
        +updateProfile(body: ProfileRequest) ProfileView
        +requestDataExport() DataRequestView
        +requestDeletion() None
    }
    class EnrollmentRouter {
        <<boundary>>
        +catalog(filter: CatalogFilter) list~CatalogEntry~
        +myEnrollments() list~EnrollmentCard~
        +enroll(body: EnrollRequest) EnrollmentView
        +onboarding(id: EnrollmentId) OnboardingView
        +genesisStage(id: EnrollmentId, stage: GenesisStage) ArtifactView
        +confirmStage(id: EnrollmentId, stage: GenesisStage) OnboardingView
        +completeOnboarding(id: EnrollmentId, body: ShiftWindowRequest) EnrollmentView
        +resume(id: EnrollmentId) EnrollmentView
        +shift(id: EnrollmentId) ShiftStatusView
        +withdraw(id: EnrollmentId) None
    }
    class NotificationRouter {
        <<boundary>>
        +list(cursor: Cursor [0..1]) NotificationPage
        +markRead(id: NotificationId) None
        +markAllRead() None
        +setDigest(body: DigestRequest) None
    }
    class WebSocketGateway {
        <<boundary>>
        -subscriptions: Map~EnrollmentId, set~Socket~~
        +connect(socket: Socket, request: HttpRequest) None
        +subscribe(socket: Socket, frame: SubscribeFrame) None
        +onChatSend(socket: Socket, frame: ChatSendFrame) None
        +onPing(socket: Socket) None
        +onEvent(event: IntegrationEvent) None
        +closeUserSessions(userId: UserId, code: int) None
    }

    ApiRouter <|-- AuthRouter
    ApiRouter <|-- EnrollmentRouter
    ApiRouter <|-- NotificationRouter
    ApiRouter "0..*" --> "1" RequestGuard : guard {FastAPI dependency on every route}
    ApiRouter "0..*" --> "1" ErrorMapper : errors {error catalog · NFR-22}
    WebSocketGateway "0..*" --> "1" RequestGuard : guard {handshake only}
    RequestGuard ..> TokenIssuer : «use» verifyAccess
    RequestGuard ..> RateLimiter : «use» api_per_user · public_per_ip
    RequestGuard ..> AdminSvc : «call» recordSecurityEvent
    AuthRouter ..> IdentitySvc : «call»
    AuthRouter ..> AdminSvc : «call» recordSecurityEvent {federatedCallback only · I-93}
    EnrollmentRouter ..> EnrollSvc : «call» catalog · enrollments · enroll · onboarding · genesisArtifact · confirmGenesisStage · completeOnboarding · resumeByLearner · shiftStatus · withdraw
    NotificationRouter ..> NotifySvc : «call» inbox · markRead · markAllRead
    NotificationRouter ..> IdentitySvc : «call» setDigestPreference
    WebSocketGateway ..> ChatSvc : «call» postLearnerMessage · history
    WebSocketGateway ..> AgentOrchestrator : «call» runTurn (live)
    WebSocketGateway ..> EnrollSvc : «call» access (subscribe)
    WebSocketGateway ..> PresenceStore : «use»
    WebSocketGateway ..> EventPublisher : «use» subscription side

    style TokenIssuer fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style RateLimiter fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style PresenceStore fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style EventPublisher fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style IdentitySvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style AdminSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style EnrollSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style ChatSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style NotifySvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style AgentOrchestrator fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **`ApiRouter` «abstract».** Holds the route prefix and the two collaborators every router shares: the `RequestGuard` and the `ErrorMapper`. The concrete routers add only endpoint operations. Each operation is one FastAPI path operation; the decorator (method and path) is listed in §4.
- **`RequestGuard`.** The R-2 pipeline as four operations, called in order by every protected route (SEQ-08 ②), plus the per-client throttle of the public routes:
  - `authenticate` verifies the access JWT with `TokenIssuer.verifyAccess` and returns `AccessClaims` (user, role, refresh-token family). An expired token gives `TokenExpired` (401), which starts the client's single silent refresh (SEQ-08 ③).
  - `requireCsrf` compares the `X-CSRF-Token` header with the CSRF cookie on `POST`, `PUT`, `PATCH`, `DELETE` (ADR-022, single origin).
  - `authorize` checks the route's `Permission` against the role. A refusal is recorded through `AdminSvc.recordSecurityEvent` and returns 403 (FR-09).
  - `throttle` applies `api_per_user` through `RateLimiter.hit` (429 + `Retry-After`).
  - `throttleClient` (I-82, confirmed 2026-11-21) applies `public_per_ip` (subject = client IP; default 100 / 1 min, configurable) through `RateLimiter.hit` on the three public portfolio routes, which have no access claims (SEQ-46, NFR-17).
- **`ErrorMapper`.** One table from `DomainError` codes to HTTP status and error-catalog text (NFR-22, §5). It never exposes stack traces or internal ids.
- **`AuthRouter`.** The identity endpoints. Each calls exactly one `IdentitySvc` operation; `login`, `refresh` and `logout` also set or expire the `HttpOnly; Secure; SameSite=Lax` cookies and issue the CSRF token (SEQ-08). `me()` reads through the query operation `IdentitySvc.profile` (I-58). `register` answers 409 `EmailTaken` for an email that is already registered (I-85, SDD_02c UC-01 A2). **Batch A (confirmed 2026-12-21):**
  - `resendVerification` (I-86) → `IdentitySvc.resendVerification(userId)`: a verified account is a no-op; otherwise the open verification tokens are consumed, a new 24-hour token and one `send_email` job are inserted; cooldown through the rate rule `verify_resend` (1 / 60 s per user) → 429 with `Retry-After` for the UI-13 countdown.
  - `federatedStart` and `federatedCallback` «S» (I-87, FR-07, UC-03) are browser navigations that answer 302, never JSON. `federatedStart` → `IdentitySvc.beginFederated`, which builds state, nonce and PKCE verifier; the router stores them as a signed 10-minute flow token in the cookie `ws_oidc` (`HttpOnly; Secure; SameSite=Lax; Path=/api/auth/oidc; Max-Age=600`; Q-A1: no table, no Redis key). `federatedCallback` → `IdentitySvc.loginFederated(provider, code, state, flow, client)`, which returns a `FederatedOutcome`: a session (cookies set, redirect to `returnTo` or the role home), or a link token for an existing account (cookie `ws_link`, redirect to `/sign-in/link-account`). Every failure redirects to `/sign-in?error=<key>`. On `FederatedFlowInvalid` the router records a security event through `AdminSvc.recordSecurityEvent` (kind `csrf_failure`, route = the callback path; the OIDC `state` check is the OAuth CSRF defence, RFC 6749 §10.12), as `RequestGuard.authorize` does for a refusal; IdentitySvc never calls AdminSvc (both L1, ADR-032 rule 2). A disabled provider (LinkedIn «C» off) is 404.
  - `pendingLink` and `linkFederated` «S» (I-88, S-15) read the `ws_link` cookie: `pendingLink` → `IdentitySvc.pendingLink(flow)` (provider and email, token check only); `linkFederated` → `IdentitySvc.linkFederated(flow, password, client)`, with the same constant-time password check and lockout as `login` (I-57); success adds the `FederatedIdentity`, starts the session and clears `ws_link`. An account that already has another subject for this provider gets 409 `ProviderAlreadyLinked`.
- **`EnrollmentRouter`.** The catalog, enrollment and Genesis onboarding endpoints (SEQ-13, SEQ-14). Commands go to `EnrollSvc.enroll`, `confirmGenesisStage`, `completeOnboarding` and `withdraw` «S»; reads go to the query operations `catalog`, `onboarding` and `genesisArtifact` (I-58). `completeOnboarding` builds the `ShiftWindow` value object from the request (R-4). `withdraw` accepts an Onboarding, Active or Paused enrollment (SRS rev. h §2.1.3; `EnrollmentLifecycle`, CD-12a). **Batch A (confirmed 2026-12-21):** `myEnrollments` (I-89) → the query `EnrollSvc.enrollments(learnerId)` over `EnrollmentRepository.forLearner`: Onboarding, Active, Paused and Completed enrollments, ordered Active, Paused, Onboarding, Completed and newest first inside each; Withdrawn ones are left out (Q-A3). `resume(id)` (I-91) → `EnrollSvc.resumeByLearner(learnerId, id)`: ownership (404 for another learner's id), lock 40, then a Paused enrollment resumes exactly as SEQ-38 ③ and counts as meaningful activity (FR-69); an Active enrollment is an idempotent no-op that changes nothing (another tab already resumed it); any other status is 409 `IllegalEnrollmentTransition` (Q-A2). `shift(id)` (I-92) → the query `EnrollSvc.shiftStatus(learnerId, id)`, which reads `ClockSvc.shiftState` and `nextShiftStart` and returns `onShift`, `enrollmentStatus`, `timezone` and `nextChangeAt`; the client re-reads at `nextChangeAt` and on `enrollment.paused` / `enrollment.resumed`, never on a timer.
- **`NotificationRouter` (I-83, confirmed 2026-11-22).** The notification centre of SDD_02c UC-08 (FR-105, FR-106, UI-56): `list` (the caller's notifications newest first, read and unread, paged by cursor, with the unread count) → the query `NotifySvc.inbox(userId, cursor)`, which reads `NotificationInbox`; `markRead(id)` → `NotifySvc.markRead(userId, [id])`; `markAllRead()` → `NotifySvc.markAllRead(userId)`; `setDigest(body)` «S» → `IdentitySvc.setDigestPreference(userId, enabled)`, which writes `users.email_digest_enabled` (Package A owns the column). NotifySvc ignores ids whose recipient is not the caller, so another user's notification id changes nothing (R-3).
- **`WebSocketGateway`.** The single WSS endpoint (SEQ-05). `connect` authenticates the handshake through the guard (Origin check, access JWT); `subscribe` checks ownership with `EnrollSvc.access` and touches `PresenceStore`; `onChatSend` hands a learner message to `ChatSvc.postLearnerMessage` (which applies `api_per_user`, ownership and the channel check itself) and starts the live turn with `AgentOrchestrator.runTurn` (SEQ-32); the gateway never opens a Unit of Work: the orchestrator opens the live turn's persist Unit of Work (I-68, confirmed 2026-11-20); `onEvent` fans out integration events received from Redis Pub/Sub; `closeUserSessions` closes every socket of a user on `session.revoked` (code 4401). `subscriptions` is the only state in `api/`: the sockets of this process per enrollment, rebuilt on reconnect.

## 3. CD-28b — `KanbanRouter`, `WorkspaceRouter`, `ReviewRouter`, `QuizRouter`, `MetricsRouter`

> **2026-11-20 (I-62, I-63 confirmed):** `WorkspaceRouter` gains `openWorkingCopy`, `file` and `recordPaste` «C»; the `EnrollSvc.access` dependency applies to `workspace(enrollmentId)` only, because resource-scoped routes leave the ownership check to SnapshotSvc (R-3). Re-rendered with mermaid-cli 11.16.0.

> **2026-11-21 (I-75 confirmed with the Phase 8 lock):** `QuizRouter` added with its «call» dependency on `QuizSvc` (stub of CD-26c). Re-rendered with mermaid-cli 11.16.0.

> **2026-11-21 (I-79 confirmed with the Phase 9 lock):** `MetricsRouter` gains `publicDeliverables` and `publicCollaboration`, and `publicPortfolio` takes the slug as text (`slug: str`, parsed by MetricsSvc, R-4 exception); the «call» label on `MetricsSvc` names the two new operations. Re-rendered with mermaid-cli 11.16.0.

> **2026-11-22 (I-84 confirmed with the SDD_02c Part 1 lock):** `WorkspaceRouter` gains `resolveConflict` (FR-42, UI-32, SDD_02c UC-28); the «call» label on `SnapshotSvc` names it. Re-rendered with mermaid-cli 11.

> **2026-12-21 (I-90 confirmed, Batch A):** `KanbanRouter` gains `sprints(enrollmentId)` (5 → 6 operations); the «call» label on `KanbanSvc` names it. Re-rendered with mermaid-cli 11.16.0.

```mermaid
classDiagram
    direction TB
    class ApiRouter {
        <<stub · CD-28a>>
    }
    class KanbanSvc {
        <<stub · CD-26c>>
    }
    class SnapshotSvc {
        <<stub · CD-26c>>
    }
    class ReviewSvc {
        <<stub · CD-26d>>
    }
    class MetricsSvc {
        <<stub · CD-21c>>
    }
    class EnrollSvc {
        <<stub · CD-26c>>
    }
    class QuizSvc {
        <<stub · CD-26c>>
    }
    class KanbanRouter {
        <<boundary>>
        +board(enrollmentId: EnrollmentId) BoardView
        +sprints(enrollmentId: EnrollmentId) list~SprintSummary~
        +moveTicket(ticketId: TicketId, body: MoveRequest) TicketView
        +flagBlocked(ticketId: TicketId, body: BlockRequest) TicketView
        +clearFlag(ticketId: TicketId) TicketView
        +answerStandup(promptId: StandupPromptId, body: StandupRequest) None
    }
    class WorkspaceRouter {
        <<boundary>>
        +workspace(enrollmentId: EnrollmentId) WorkspaceView
        +openWorkingCopy(ticketId: TicketId) WorkingCopyView
        +file(copyId: WorkingCopyId, path: FilePath) FileView
        +saveFile(copyId: WorkingCopyId, body: SaveFileRequest) SaveOutcome
        +recordPaste(copyId: WorkingCopyId, body: PasteRequest) None
        +runVisibleTests(copyId: WorkingCopyId) RunTicket
        +runStatus(runId: SandboxRunId) RunView
        +diffSummary(copyId: WorkingCopyId) DiffSummary
        +updateFromMain(copyId: WorkingCopyId) ConflictView
        +resolveConflict(copyId: WorkingCopyId, body: ResolveRequest) ConflictView
    }
    class ReviewRouter {
        <<boundary>>
        +submit(copyId: WorkingCopyId) PrView
        +pullRequest(prId: PullRequestId) PrView
        +reply(commentId: CommentId, body: ReplyRequest) None
        +resolve(commentId: CommentId) None
        +withdraw(prId: PullRequestId) None
    }
    class QuizRouter {
        <<boundary>>
        +currentAttempt(checkId: KnowledgeCheckId) AttemptView
        +answer(attemptId: QuizAttemptId, body: AnswerRequest) AnswerFeedback
        +startRetake(checkId: KnowledgeCheckId) QuizAttemptId
    }
    class MetricsRouter {
        <<boundary>>
        +myMetrics(enrollmentId: EnrollmentId) MetricsView
        +changeSlug(body: SlugRequest) None
        +setVisibility(body: VisibilityRequest) None
        +publicPortfolio(slug: str) PublicPortfolioView
        +publicDeliverables(slug: str, enrollmentId: EnrollmentId) DeliverablesPage
        +publicCollaboration(slug: str, enrollmentId: EnrollmentId, cursor: Cursor [0..1]) CollaborationPage
    }

    ApiRouter <|-- KanbanRouter
    ApiRouter <|-- WorkspaceRouter
    ApiRouter <|-- ReviewRouter
    ApiRouter <|-- QuizRouter
    ApiRouter <|-- MetricsRouter
    KanbanRouter ..> KanbanSvc : «call» board · sprints · moveTicket · flagBlocked · clearFlag · answerStandup
    WorkspaceRouter ..> EnrollSvc : «call» access {workspace(enrollmentId) only · I-63}
    WorkspaceRouter ..> SnapshotSvc : «call» workingCopyView · fileView · saveFile · recordPaste · requestVisibleRun · runStatus · diffSummary · updateFromMain · resolveConflict
    ReviewRouter ..> ReviewSvc : «call» submit · pullRequest · reply · resolve · withdraw
    QuizRouter ..> QuizSvc : «call» currentAttempt · answer · startRetake {claims.userId · R-3 · I-75}
    MetricsRouter ..> MetricsSvc : «call» learnerMetrics · changeSlug · setVisibility · publicPortfolio · publicDeliverables · publicCollaboration

    style ApiRouter fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style KanbanSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SnapshotSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style ReviewSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style MetricsSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style EnrollSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style QuizSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **`KanbanRouter`.** Board read through `KanbanSvc.board` (I-58, which reads `BoardQuery`) and the learner's board commands: `moveTicket` (T2, T3; SEQ-16), `flagBlocked` / `clearFlag` (F1, F2; SEQ-17) and `answerStandup` «S» (FR-31; one answer per prompt, a second gets 409 `AlreadyAnswered`, I-85). A rejected move returns the `RuleViolation` named by `KanbanStateMachine` (UI-23, SF-09). The commands pass `claims.userId`; KanbanSvc checks ownership (I-63). **`sprints(enrollmentId)` (I-90, confirmed 2026-12-21)** → the query `KanbanSvc.sprints(learnerId, enrollmentId)`: ownership through `EnrollSvc.access`, then `SprintRepository.forEnrollment` and `KnowledgeCheckStatusReader.status` per sprint (which now carries `checkId`). It serves the dashboard's sprint seals (closed sprints) and the "Take Sprint n knowledge check" call to action (check exists, attempt 1 not submitted); KanbanSvc still never calls QuizSvc (ADR-032 rule 3).
- **`WorkspaceRouter`.** `workspace(enrollmentId)` passes the workspace gate `EnrollSvc.access(...).workspaceUnlocked` (FR-17, SEQ-14 ①). Every other route is keyed by a ticket, working-copy or run id and goes to `SnapshotSvc` with `claims.userId`; SnapshotSvc checks ownership and the gate itself (I-63): `workingCopyView` and `fileView` (I-62 queries, SEQ-22), autosave `saveFile` (SEQ-22), `recordPaste` «C» (FR-37 telemetry, I-62), `requestVisibleRun` (SEQ-23, rate limit `visible_runs` inside the service), `diffSummary` (SEQ-26), `updateFromMain` (SEQ-31), and `resolveConflict` (I-84: one conflicting file resolved as `keep_mine`, `take_main` or `edit_manually` with the edited content; returns the remaining conflicts; SDD_02c UC-28); `runStatus` is the I-58 query that adds the queue position (`QueuePositionQuery`).
- **`ReviewRouter`.** PR submission and the learner's review actions (SEQ-26, SEQ-28): `ReviewSvc.submit`, `reply`, `resolve`, `withdraw`; `pullRequest` is the I-58 query. ReviewSvc checks ownership through `EnrollSvc.access` (I-65, confirmed 2026-11-20). `submit` on a working copy with an unresolved conflicting file gets 409 `UnresolvedConflicts` (I-84, I-85).
- **`QuizRouter` (I-75, confirmed 2026-11-21).** The sprint knowledge check (SEQ-42): `currentAttempt` (the next unanswered question, or after attempt 1 the results, UI-49, UI-51), `answer` (immediate feedback, UI-50) and `startRetake` (practice attempt, FR-81). Each passes `claims.userId`; QuizSvc checks ownership with `EnrollSvc.access` before it locks the check (R-3).
- **`MetricsRouter`.** The learner's metrics (`MetricsSvc.learnerMetrics`, I-58; UI-52, UI-53), portfolio settings (`changeSlug`, `setVisibility`; UI-55) and the three public, unauthenticated operations of SEQ-46 (I-79, confirmed 2026-11-21), each throttled per client (`throttleClient`, I-82) and each passing the slug as text: `publicPortfolio(slug)` → `MetricsSvc.publicPortfolio` (page, Overview and Competency Metrics), `publicDeliverables(slug, enrollmentId)` → `MetricsSvc.publicDeliverables` (Code Deliverables tab) and `publicCollaboration(slug, enrollmentId, cursor)` → `MetricsSvc.publicCollaboration` (Collaboration Logs tab, paged by cursor). MetricsSvc parses the slug and reads through `PortfolioReader`; every unavailable case, a malformed slug included, is the same 404, and every tab request checks visibility again.

## 4. Route catalogue

Method and path are the FastAPI decorator of each operation. "Guard" lists the R-2 steps applied (A = authenticate, C = CSRF, R = role, T = throttle). Phase 1–4 routes are drawn in SDD_03b and SDD_03c, Phase 5 routes in SDD_03d (locked), the chat frames in SDD_03e (locked 2026-11-20), the quiz routes in SDD_03g (SEQ-42, locked 2026-11-21), the public portfolio routes in SDD_03h (SEQ-46, locked 2026-11-21); `AuthRouter.login` and `KanbanRouter.moveTicket` also appear in SDD_03f (SEQ-38 ①, SEQ-40 ④, locked 2026-11-20); the notification and conflict-resolution routes are specified by SDD_02c UC-08 and UC-28 (I-83, I-84); the nine Batch A routes are specified by I-86 – I-92 (confirmed 2026-12-21; DTOs in `SDD_04b9a` §4); the others are listed so that the classes are complete and are drawn when their phase is refactored.

| Router operation | Method · path | Guard | Service operation | SEQ |
|---|---|---|---|---|
| `AuthRouter.register` | POST `/api/auth/register` | C, T | `IdentitySvc.register` | SEQ-07 |
| `AuthRouter.verifyEmail` | POST `/api/auth/verify-email` | C, T | `IdentitySvc.verifyEmail` | SEQ-07 |
| `AuthRouter.resendVerification` | POST `/api/auth/verify-email/resend` | A, C, R, T (+ `verify_resend` inside the service) | `IdentitySvc.resendVerification(userId)` (I-86) | FR-02, UC-01 A3 |
| `AuthRouter.login` | POST `/api/auth/login` | — (`login_per_ip` inside the service) | `IdentitySvc.login` | SEQ-08, SEQ-38 |
| `AuthRouter.refresh` | POST `/api/auth/refresh` | C | `IdentitySvc.refresh` | SEQ-08 |
| `AuthRouter.logout` | POST `/api/auth/logout` | C | `IdentitySvc.logout` | SEQ-08 |
| `AuthRouter.requestPasswordReset` | POST `/api/auth/password-reset` | C, T | `IdentitySvc.requestPasswordReset` | SEQ-10 |
| `AuthRouter.resetPassword` | POST `/api/auth/password-reset/confirm` | C, T | `IdentitySvc.resetPassword` | SEQ-10 |
| `AuthRouter.federatedStart` «S» | GET `/api/auth/oidc/{provider}/start?returnTo` | T per client (`throttleClient`) | `IdentitySvc.beginFederated(provider, returnTo)` (I-87) | FR-07, UC-03 |
| `AuthRouter.federatedCallback` «S» | GET `/api/auth/oidc/{provider}/callback?code&state` | T per client | `IdentitySvc.loginFederated(provider, code, state, flow, client)` (I-87, changed signature) | FR-07, UC-03 |
| `AuthRouter.pendingLink` «S» | GET `/api/auth/oidc/link` | T per client | `IdentitySvc.pendingLink(flow)` (I-88) | FR-07, UC-03 A2 |
| `AuthRouter.linkFederated` «S» | POST `/api/auth/oidc/link` | C, T per client (+ `login_failures` / `account_lock` inside the service) | `IdentitySvc.linkFederated(flow, password, client)` (I-88) | FR-07, UC-03 A2 |
| `AuthRouter.me` | GET `/api/auth/me` | A, R, T | `IdentitySvc.profile` (I-58) | — |
| `AuthRouter.updateProfile` | PATCH `/api/auth/me` | A, C, R, T | `IdentitySvc.updateProfile` | SEQ-08 ② |
| `AuthRouter.requestDataExport` | POST `/api/auth/me/export` | A, C, R, T | `IdentitySvc.requestDataExport` | — |
| `AuthRouter.requestDeletion` | POST `/api/auth/me/deletion` | A, C, R, T | `IdentitySvc.requestDeletion` | — |
| `EnrollmentRouter.catalog` | GET `/api/simulations` | A, R, T | `EnrollSvc.catalog` (I-58) | SEQ-13 |
| `EnrollmentRouter.myEnrollments` | GET `/api/enrollments` | A, R, T | `EnrollSvc.enrollments(learnerId)` (I-89) | FR-14, SCR-02 |
| `EnrollmentRouter.enroll` | POST `/api/enrollments` | A, C, R, T | `EnrollSvc.enroll` | SEQ-13 |
| `EnrollmentRouter.onboarding` | GET `/api/enrollments/{id}/onboarding` | A, R, T | `EnrollSvc.onboarding` (I-58) | SEQ-14 |
| `EnrollmentRouter.genesisStage` | GET `/api/enrollments/{id}/onboarding/stages/{n}` | A, R, T | `EnrollSvc.genesisArtifact` (I-58) | SEQ-14 |
| `EnrollmentRouter.confirmStage` | POST `/api/enrollments/{id}/onboarding/stages/{n}/confirm` | A, C, R, T | `EnrollSvc.access` → `confirmGenesisStage` | SEQ-14 |
| `EnrollmentRouter.completeOnboarding` | POST `/api/enrollments/{id}/onboarding/complete` | A, C, R, T | `EnrollSvc.access` → `completeOnboarding` | SEQ-14 |
| `EnrollmentRouter.withdraw` «S» | POST `/api/enrollments/{id}/withdraw` | A, C, R, T | `EnrollSvc.withdraw` (Onboarding, Active or Paused; SRS rev. h) | FR-15 |
| `EnrollmentRouter.resume` | POST `/api/enrollments/{id}/resume` | A, C, R, T | `EnrollSvc.resumeByLearner(learnerId, id)` (I-91) | FR-69, UI-59 |
| `EnrollmentRouter.shift` | GET `/api/enrollments/{id}/shift` | A, R, T | `EnrollSvc.shiftStatus(learnerId, id)` (I-92) | FR-19, FR-64, UI-09 |
| `NotificationRouter.list` | GET `/api/notifications?cursor` | A, R, T | `NotifySvc.inbox(userId, cursor)` (I-83) | FR-105 |
| `NotificationRouter.markRead` | POST `/api/notifications/{id}/read` | A, C, R, T | `NotifySvc.markRead(userId, [id])` | FR-105 |
| `NotificationRouter.markAllRead` | POST `/api/notifications/read-all` | A, C, R, T | `NotifySvc.markAllRead(userId)` | FR-105 |
| `NotificationRouter.setDigest` «S» | PUT `/api/notifications/digest` | A, C, R, T | `IdentitySvc.setDigestPreference(userId, enabled)` (I-83) | FR-106 |
| `KanbanRouter.board` | GET `/api/enrollments/{id}/board` | A, R, T | `KanbanSvc.board` (I-58) | SEQ-05, SEQ-16 |
| `KanbanRouter.sprints` | GET `/api/enrollments/{id}/sprints` | A, R, T | `KanbanSvc.sprints(learnerId, id)` (I-90) | FR-30, FR-78 |
| `KanbanRouter.moveTicket` | POST `/api/tickets/{id}/move` | A, C, R, T | `KanbanSvc.moveTicket` (learner id, I-63) | SEQ-16, SEQ-40 |
| `KanbanRouter.flagBlocked` / `clearFlag` | POST · DELETE `/api/tickets/{id}/flag` | A, C, R, T | `KanbanSvc.flagBlocked` / `clearFlag` (learner id, I-63) | SEQ-17 |
| `KanbanRouter.answerStandup` «S» | POST `/api/standups/{id}/answer` | A, C, R, T | `KanbanSvc.answerStandup` | FR-31 |
| `WorkspaceRouter.workspace` | GET `/api/enrollments/{id}/workspace` | A, R, T | `EnrollSvc.access` (gate) | SEQ-14 |
| `WorkspaceRouter.openWorkingCopy` | GET `/api/tickets/{id}/working-copy` | A, R, T | `SnapshotSvc.workingCopyView(learnerId, ticketId)` (I-62) | SEQ-22 |
| `WorkspaceRouter.file` | GET `/api/working-copies/{id}/files?path=` | A, R, T | `SnapshotSvc.fileView(learnerId, copyId, path)` (I-62) | SEQ-22 |
| `WorkspaceRouter.saveFile` | PUT `/api/working-copies/{id}/files` | A, C, R, T | `SnapshotSvc.saveFile` (`SaveFile.learnerId`, I-63) | SEQ-22 |
| `WorkspaceRouter.recordPaste` «C» | POST `/api/working-copies/{id}/pastes` | A, C, R, T | `SnapshotSvc.recordPaste(learnerId, copyId, path, charCount)` (I-62) | SEQ-22 |
| `WorkspaceRouter.runVisibleTests` | POST `/api/working-copies/{id}/runs` | A, C, R, T | `SnapshotSvc.requestVisibleRun` (learner id, I-63) | SEQ-23 |
| `WorkspaceRouter.runStatus` | GET `/api/runs/{id}` | A, R, T | `SnapshotSvc.runStatus` (I-58) | SEQ-05, SEQ-23 |
| `WorkspaceRouter.diffSummary` | GET `/api/working-copies/{id}/diff` | A, R, T | `SnapshotSvc.diffSummary(learnerId, copyId)` (I-63) | SEQ-26 |
| `WorkspaceRouter.updateFromMain` | POST `/api/working-copies/{id}/update-from-main` | A, C, R, T | `SnapshotSvc.updateFromMain(learnerId, copyId)` (I-63) | SEQ-31 |
| `WorkspaceRouter.resolveConflict` | POST `/api/working-copies/{id}/conflicts/resolve` | A, C, R, T | `SnapshotSvc.resolveConflict(learnerId, copyId, path, resolution, content [0..1])` (I-84) | FR-42 |
| `ReviewRouter.submit` | POST `/api/working-copies/{id}/pull-request` | A, C, R, T | `ReviewSvc.submit(learnerId, copyId)` (I-65) | SEQ-26 |
| `ReviewRouter.pullRequest` | GET `/api/pull-requests/{id}` | A, R, T | `ReviewSvc.pullRequest` (I-58) | SEQ-05, SEQ-28 |
| `ReviewRouter.reply` / `resolve` | POST `/api/comments/{id}/replies` · `/resolve` | A, C, R, T | `ReviewSvc.reply` / `resolve` (learner id, I-65) | SEQ-28 |
| `ReviewRouter.withdraw` | POST `/api/pull-requests/{id}/withdraw` | A, C, R, T | `ReviewSvc.withdraw` (learner id, I-65) | FR-46 |
| `QuizRouter.currentAttempt` | GET `/api/knowledge-checks/{id}/attempts/current` | A, R, T | `QuizSvc.currentAttempt(learnerId, checkId)` (I-75) | SEQ-42 |
| `QuizRouter.answer` | POST `/api/attempts/{id}/answers` | A, C, R, T | `QuizSvc.answer(learnerId, attemptId, questionId, optionId)` (I-75) | SEQ-42 |
| `QuizRouter.startRetake` | POST `/api/knowledge-checks/{id}/attempts` | A, C, R, T | `QuizSvc.startRetake(learnerId, checkId)` (I-75) | SEQ-42 |
| `MetricsRouter.myMetrics` | GET `/api/enrollments/{id}/metrics` | A, R, T | `MetricsSvc.learnerMetrics` (I-58) | SEQ-44 |
| `MetricsRouter.changeSlug` / `setVisibility` | PUT `/api/portfolio/slug` · `/visibility` | A, C, R, T | `MetricsSvc.changeSlug` / `setVisibility` | UI-55 |
| `MetricsRouter.publicPortfolio` | GET `/api/public/portfolios/{slug}` | T per client (`throttleClient`, rule `public_per_ip`, I-82) | `MetricsSvc.publicPortfolio(slug)` (slug parsed by MetricsSvc; malformed → 404, I-79) | SEQ-46 |
| `MetricsRouter.publicDeliverables` | GET `/api/public/portfolios/{slug}/deliverables?enrollment` | T per client (`throttleClient`, I-82) | `MetricsSvc.publicDeliverables(slug, enrollmentId)` (I-79) | SEQ-46 |
| `MetricsRouter.publicCollaboration` | GET `/api/public/portfolios/{slug}/collaboration?enrollment&cursor` | T per client (`throttleClient`, I-82) | `MetricsSvc.publicCollaboration(slug, enrollmentId, cursor)` (I-79) | SEQ-46 |
| `WebSocketGateway.connect` · `subscribe` · `onChatSend` · `onPing` | GET `/ws` (upgrade) and frames | A at handshake, then per frame T (`api_per_user` applied inside `ChatSvc.postLearnerMessage` for `chat.send`) | `EnrollSvc.access`, `ChatSvc.postLearnerMessage` / `history`, `AgentOrchestrator.runTurn` | SEQ-05, SEQ-32, SEQ-35 |

**Gap G-5 closed (I-63, confirmed 2026-11-20).** `SnapshotSvc.diffSummary` and `updateFromMain` now take `(learnerId, copyId)`, and every learner-facing KanbanSvc and SnapshotSvc operation checks ownership (and, for SnapshotSvc, the workspace gate) with `EnrollSvc.access` before it locks. R-3 therefore holds for every route above; the SDD_03 index records G-5 as resolved.

## 5. Error mapping (`ErrorMapper`, NFR-22)

| Domain error (code) | HTTP | Used in |
|---|---|---|
| `ValidationError`, value-object rejection (`InvalidShiftWindow`, `InvalidEmail`, …) | 422 + field errors | SEQ-14 ④, SEQ-17 |
| `InvalidCredentials`, `TokenExpired`, `SessionExpired`, `SessionRevoked` | 401 (refresh paths also clear cookies) | SEQ-08 |
| `FederatedFlowInvalid` (I-93: state mismatch, expired or replayed flow token, wrong purpose) | 401; the callback route redirects with `federated_expired` and the router records a security event (`csrf_failure`) | I-87, I-88; SDD_02c UC-03 A5 |
| `AccountSuspended`, `Forbidden`, `EmailNotVerified` (also an identity provider that reports the email as unverified, I-93), `WorkspaceLocked`, `CsrfMismatch`, `ReadOnlyFile` (I-62) | 403 | SEQ-08, SEQ-13, SEQ-14, SEQ-22; UC-03 A3 |
| `NotFound` (including another user's resource, R-3, and a malformed slug on a public portfolio route, I-79) | 404 | SEQ-05, SEQ-13, SEQ-14, SEQ-16 – SEQ-28, SEQ-42, SEQ-46 |
| `EnrollmentLimit`, `StageOutOfOrder`, `OnboardingIncomplete`, `RuleViolation` (Kanban), `StaleSave`, `NotPassing`, `BaseBehindMain`, `ReplyRequired`, `EmailTaken` (I-85), `AlreadyAnswered` (I-85), `UnresolvedConflicts` (I-85), `IllegalEnrollmentTransition` (I-93), `ProviderAlreadyLinked` (I-93) | 409 + the rule that was hit | SEQ-13, SEQ-14, SEQ-16, SEQ-22, SEQ-26, SEQ-28; SDD_02c UC-01, UC-03, UC-18, UC-28; I-88, I-91 |
| `RepoLimitExceeded` (SF-08, I-62) | 413 + the limit that was hit | SEQ-22 |
| `AccountLocked` | 423 + remaining lockout time | SEQ-08 |
| `RateLimited` | 429 + `Retry-After` (over WSS: the `chat.error` frame carries the rule and `retryAfter`, SEQ-32) | SEQ-08, SEQ-23, SEQ-32, SEQ-46; I-86 (`verify_resend`) |
| `IdpUnavailable` (I-93) | 503; the callback route redirects with `provider_unavailable` | I-87; SDD_02c UC-03 A6 |
| `LockOrderViolation`, `EventCascadeTooDeep`, any unmapped error | 500 with a correlation id only; logged (NFR-26) | — |

**Browser-navigation routes (I-93).** `federatedStart` and `federatedCallback` never return a JSON error body: every refusal redirects to `/sign-in?error=<key>` with key ∈ `federated_expired`, `provider_unavailable`, `email_unverified`, `account_suspended`, `account_locked`, `provider_already_linked`. The keys select catalog copy on the sign-in page; no personal data goes into the URL.

## 6. Amendments (I-57 – I-93)

| # | Amendment | Why | Affects (locked text left as is) | Status |
|---|---|---|---|---|
| I-57 | **Account lockout through `RateLimiter`.** Two more `RateRule` values join the CD-25a table: `login_failures` (5 / 15 min, subject = account email) and `account_lock` (1 / 15 min, subject = account email). IdentitySvc `peek`s `account_lock` before checking a password; a failed check `hit`s `login_failures`, and when its decision reports `remaining = 0` (the 5th failure in 15 minutes) it `hit`s `account_lock` and inserts the lockout `send_email` job. `RateLimiter` gains a third operation, `reset(rule, subject)`, used after a successful login to clear `login_failures` (SEQ-08 rev. 1 behaviour). | SEQ-08 rev. 1 used bare Redis keys; CD-25a already says lockout keys live in Redis, but no port operation named them | CD-25a rule table (+2 rows), `RateLimiter` (2 → 3 operations, within the 1 – 4 guideline), `RedisRateLimiter` | Confirmed 2026-11-20 |
| I-58 | **Query operations for the `api/` layer (R-1).** Routers may not read repositories, so the reads they need become service operations. They take no locks and add no service dependency: `IdentitySvc.profile(userId) ProfileView`; `EnrollSvc.catalog(filter) list~CatalogEntry~`, `access(learnerId, enrollmentId) EnrollmentAccess` (status, `workspaceUnlocked`; `NotFound` for non-owners), `onboarding(learnerId, enrollmentId) OnboardingView`, `genesisArtifact(learnerId, enrollmentId, stage) GenesisArtifactView`; `KanbanSvc.board(learnerId, enrollmentId) BoardView`; `SnapshotSvc.runStatus(learnerId, runId) RunView`; `ReviewSvc.pullRequest(learnerId, prId) PrView`; `MetricsSvc.learnerMetrics(learnerId, enrollmentId) MetricsView`. `genesisArtifact` gives EnrollSvc the port `ObjectStore` (read only). | CD-00a forbids `api/` → `repositories/`; SEQ-05 rev. 2 and SEQ-13/14 rev. 1 read repositories from the API | CD-26b, CD-26c, CD-26d, CD-21c operation lists; CD-26 §2.5 matrix (EnrollSvc ports: + `ObjectStore`) | Confirmed 2026-11-20 |
| I-59 | **First standup job.** `EnrollSvc.completeOnboarding` also inserts the first `standup_prompt` «S» job when standups are enabled, next to `sprint_planning` and `inactivity_check`. Later prompts are inserted by `StandupPromptHandler` itself. | SEQ-14 rev. 1 step 41 inserts it; CD-12 §1.4 lists only two jobs | CD-12 §1.4 row `EnrollmentActivated` | Confirmed 2026-11-20 |
| I-60 | **Eligibility input type.** `EnrollmentEligibility.check` and `EnrollmentFactory.create` receive a `LearnerStatus` value (verified, account status) instead of the `Learner` aggregate, because EnrollSvc reads eligibility through `IdentitySvc.learnerStatus()` since I-55. Label change only; the rule is unchanged. | Consistency of CD-12b with I-55 | CD-12b signature labels | Confirmed 2026-11-20 |
| I-61 | **Working copy opened on `TicketMoved`.** SnapshotSvc's `TicketMoved` handler opens the ticket's working copy on T2 of a learner ticket (create on the first pull, otherwise resume), in the move transaction, replacing the same-level KanbanSvc → SnapshotSvc call of SEQ-16 rev. 1 (ADR-032). | Same-level service calls are forbidden (ADR-032 rule 2) | CD-26 §2.5 SnapshotSvc handlers + `TicketMoved`; index §3.2 row | Confirmed 2026-11-20 |
| I-62 | **Workspace queries and paste telemetry.** `SnapshotSvc.workingCopyView(learnerId, ticketId)`, `fileView(learnerId, copyId, path)` (queries), `recordPaste(learnerId, copyId, path, charCount)` «C»; `WorkspaceRouter.openWorkingCopy` / `file` / `recordPaste` «C» with the three routes in §4; `ErrorMapper` codes `ReadOnlyFile` → 403 and `RepoLimitExceeded` → 413. | SEQ-22 needs reads the router may not take from repositories (R-1), and FR-37 paste telemetry needs an entry point | CD-26c SnapshotSvc operations; CD-28b `WorkspaceRouter` (re-rendered 2026-11-20); §5 | Confirmed 2026-11-20 |
| I-63 | **Ownership in the service (closes G-5).** Learner-facing KanbanSvc and SnapshotSvc operations carry the learner id and check ownership (and, for SnapshotSvc, the workspace gate) with `EnrollSvc.access` before locking. Signature sync: `SnapshotSvc.diffSummary(learnerId, copyId)`, `updateFromMain(learnerId, copyId)`; the `SaveFile` command gains `learnerId`. R-3 extended to resource-scoped routes; the CD-28b «call» `WorkspaceRouter → EnrollSvc.access` applies to `workspace(enrollmentId)` only. | Routes keyed by a ticket, copy or run id cannot call `access(userId, enrollmentId)` without first reading the resource | CD-26c signatures; R-3; CD-28b label (re-rendered) | Confirmed 2026-11-20 |
| I-64 | **Alternative work and peer steps.** `KanbanSvc.alternativeWorkCandidates(enrollmentId) list~TicketId~` (query); `assignAlternativeWork(enrollmentId) TicketId [0..1]`; `progressPeer(ticketId, from) PeerStepResult` (`moved` · `unchanged` · `held`); tool `assign_buffer_task` executes `KanbanSvc.moveTicket(Actor.agent(scrum_master), ticketId, to_do)` (T1). | Services never call `agents/`, so the handler sequences the SM turn and the deterministic guarantee (SEQ-17, SEQ-19) | CD-26c KanbanSvc operations; CD-17c tool row | Confirmed 2026-11-20 |
| I-65 | **ReviewSvc ownership and activity.** ReviewSvc gains the downward call `EnrollSvc.access` · `recordActivity` (L4 → L2, allowed by ADR-032 rule 1) and applies I-63 to `submit`, `reply`, `resolve`, `withdraw` and `pullRequest`. `SnapshotSvc.buildSnapshot(learnerId, copyId)` checks ownership, the workspace gate, `canSubmitPr()` and base = current `main` before writing any blob. | CD-28 R-3 and the activity record of SEQ-26 need EnrollSvc; ReviewSvc had no such edge, and `buildSnapshot(copyId)` would write S3 objects before any check | CD-00b edge ReviewSvc → EnrollSvc; CD-26 §2.5 ReviewSvc row; CD-26c `buildSnapshot` | **Confirmed 2026-11-20** (with the Phase 5 lock, `SDD_03d` §7.7) |
| I-66 | **Review job context, comment lookup, T4.** `ReviewSvc.reviewContext(revisionId) ReviewTurnContext [0..1]` (query); `PullRequestRepository.forComment(commentId) PullRequest` (7 operations); the gate-only acknowledgement runs as a `review_round` job without tools; T4 = `KanbanSvc.moveTicket(Actor.system(), ticketId, code_review)`; an off-shift review job is moved with `Job.suspend()` → `resume(dueAt)`. | The handler decides cancel / move / run before the LLM call; comment routes carry only the comment id; services never call `agents/` | CD-26d ReviewSvc; CD-16a `PullRequestRepository`; CD-26c `applyReviewOutcome` note | **Confirmed 2026-11-20** (with the Phase 5 lock, `SDD_03d` §7.7) |
| I-67 | **Post-merge housekeeping.** SnapshotSvc's `TicketMoved` handler (I-61) also archives the ticket's working copy on T7 (Done); the QA Automation announcement turn runs in the `qa_run` job after `recordQa`; `prepareQa` runs in the approval transaction. | Rev. 2 drew ReviewSvc archiving a SnapshotSvc aggregate and calling the QA agent (ADR-032) | Index §3.2 row `TicketMoved` → SnapshotSvc; CD-18b `qa_run` note | **Confirmed 2026-11-20** (with the Phase 5 lock, `SDD_03d` §7.7) |
| I-68 | **Live-turn Unit of Work.** For a live turn, `AgentOrchestrator` opens one Unit of Work through `UnitOfWorkFactory` after the LLM stages, for the persist step only (`markQueued`, authorized tools, `persistTurn`); a scheduled turn joins the handler's `jobUow`. `WebSocketGateway` never opens a Unit of Work (R-1, R-5). | SEQ-03 did not say who opens the live turn's Unit of Work; no transaction may span an LLM call | CD-17b walkthrough; no CD-28 change | **Confirmed 2026-11-20** (`SDD_03e` §8.4, Phase 6 lock) |
| I-69 | **Watchdog cancel per message.** `JobScheduling.cancelPending(enrollmentId, kind, reason, key: DedupeKey [0..1]) int`; dedupe key `chat_reply_watchdog:{learnerMessageId}`. | The locked signature would cancel other messages' watchdogs | CD-18a signature | **Confirmed 2026-11-20** (`SDD_03e` §8.4, Phase 6 lock) |
| I-70 | **Reply link and queued release.** `LearnerMessage.markAnswered(reply)` creates the one `MessageReply` of any learner message and sets `answered` only for a queued one; a queued-group `persistTurn` locks the messages ascending (86) and notifies `queued_replies_released` through NotifySvc; a canned turn answers none and ensures the next `release_queued`. | Live replies need the reply link; agents reach NotifySvc only through ChatSvc | CD-17a, CD-26c notes | **Confirmed 2026-11-20** (`SDD_03e` §8.4, Phase 6 lock) |
| I-71 | **Pending-reply query.** `ChatSvc.pendingTrigger(messageIds) TurnTrigger [0..1]`; `MessageRepository.byIds(ids)` (unlocked read; 7 operations). Used by `ChatReplyWatchdogHandler` and `QueuedReplyHandler` before the LLM call. | Handlers must decide skip or run before the LLM call | CD-26c ChatSvc; CD-17a `MessageRepository` | **Confirmed 2026-11-20** (`SDD_03e` §8.4, Phase 6 lock) |
| I-72 | **Event scheduling on `SprintStarted`.** EventSvc handles `SprintStarted` and calls `scheduleEvents` for Sprint 2 and later. | KanbanSvc (L3) may not call EventSvc (L4); nothing called `scheduleEvents` | Index §3.2; CD-13 §2.5; CD-26 §2.5; no CD-28 change | **Confirmed 2026-11-20** (`SDD_03f` §9.4, Phase 7 lock) |
| I-73 | **Event patch to `main`.** `SnapshotSvc.applyEventPatch(enrollmentId, patch, eventId) MainRevisionId` overlays the authored patch blobs on the head under the codebase lock; no S3 write, because the patch files are stored under `content/{version_id}/…` at content publication (SDD_04a §16.2). | EventSvc cannot read the head manifest that `advanceMain` needs | CD-26c, CD-26d, CD-19c; no CD-28 change | **Confirmed 2026-11-20** (`SDD_03f` §9.4, Phase 7 lock) |
| I-74 | **Announcement fallback.** `EventSvc.markAnnounced(eventId, cardPosted)` posts the authored card through `ChatSvc.postSystemCard` when the PM posted none. | The handler alone knows whether the turn posted a card | CD-26d; no CD-28 change | **Confirmed 2026-11-20** (`SDD_03f` §9.4, Phase 7 lock) |
| I-75 | **`QuizRouter` «boundary».** `ApiRouter` subclass: `currentAttempt(checkId) AttemptView` (GET `/api/knowledge-checks/{id}/attempts/current`, A, R, T), `answer(attemptId, body: AnswerRequest) AnswerFeedback` (POST `/api/attempts/{id}/answers`, A, C, R, T), `startRetake(checkId) QuizAttemptId` (POST `/api/knowledge-checks/{id}/attempts`, A, C, R, T); «call» `QuizSvc` `currentAttempt` · `answer` · `startRetake` with `claims.userId`; QuizSvc checks ownership with `EnrollSvc.access` (R-3). `AttemptView` is the next unanswered question or, after attempt 1, the results (UI-51). | §Scope reserves a quiz router for the SEQ-42 refactor; D-9 needs a class for the quiz entry points | CD-28b (+1 class, re-rendered 2026-11-21; 440 → 441); §4 three route rows; §8 traceability (SEQ-42, FR-79 – FR-81, UI-49 – UI-51) | **Confirmed 2026-11-21** (`SDD_03g` §10.3, Phase 8 lock) |
| I-76 | **`KnowledgeCheckRepository.forAttempt(attemptId)`** (unlocked read). | The answer route is keyed by the attempt id | CD-20; no CD-28 change | **Confirmed 2026-11-21** (Phase 8 lock) |
| I-77 | **`Sprint.unlockKnowledgeCheck(at)`** records `KnowledgeCheckUnlocked`. | I-43 needs an aggregate operation to record the event | CD-13c; no CD-28 change | **Confirmed 2026-11-21** (Phase 8 lock) |
| I-78 | **`EnrollSvc.advanceSprint(enrollmentId, sprintNo)`**, called by KanbanSvc in the gate transaction. | No service operation reached `Enrollment.advanceSprint` | CD-26c; no CD-28 change | **Confirmed 2026-11-21** (Phase 8 lock) |
| I-79 | **Public tab operations; one 404 for a malformed slug.** `MetricsRouter.publicDeliverables(slug, enrollmentId) DeliverablesPage` and `publicCollaboration(slug, enrollmentId, cursor) CollaborationPage` (routes in §4) → `MetricsSvc.publicDeliverables` / `publicCollaboration` → `PortfolioReader.deliverables` / `collaboration`. The public `MetricsRouter` operations take the slug as path text; MetricsSvc parses it and a rejected slug is `NotFound` (404), not 422 (exception to R-4 for public slug routes). | No service or router operation reached the existing reader operations (R-1); a 422 would reveal the slug rule's result | CD-28b `MetricsRouter` (+2, `publicPortfolio(slug: str)`; re-rendered 2026-11-21); CD-21c `MetricsSvc` (+2); §4 two rows; R-4 exception | **Confirmed 2026-11-21** (`SDD_03h` §11.3, Phase 9 lock) |
| I-80 | **Projection status through the recompute job.** `MetricsSvc.onEnrollmentStatus` ensures a pending `metric_recompute` instead of writing the projection in the producer's transaction; `recompute` removes a Withdrawn projection or upserts the status. | A projection upsert (rank 90) after SEQ-43's job locks (rank 100) would violate ADR-033 | CD-21c; index §3.2; SEQ-43 walkthrough wording; no CD-28 change | **Confirmed 2026-11-21** (Phase 9 lock) |
| I-81 | **`EnrollSvc.summary(enrollmentId) EnrollmentSummary`** (query) and the edge MetricsSvc → EnrollSvc «call» `summary` (L5 → L2). | The recompute needs the enrollment's status, learner, simulation and track; `MetricsUnitOfWork` has no enrollment repository | CD-26c; CD-26 §2.5; CD-00b (re-rendered 2026-11-21); no CD-28 change | **Confirmed 2026-11-21** (Phase 9 lock) |
| I-82 | **Public-route throttle.** `RequestGuard.throttleClient(client: ClientInfo) None` with the new `RateRule` `public_per_ip` (subject = client IP; default 100 / 1 min, configurable). | `throttle(claims)` needs access claims; §4 listed "T (per IP)" with no rule behind it (NFR-17) | CD-28a `RequestGuard` (4 → 5; re-rendered 2026-11-21); CD-25a rule table (+1 row); §4 guard column | **Confirmed 2026-11-21** (Phase 9 lock) |
| I-83 | **`NotificationRouter` «boundary» (SDD_02c DN-6).** `ApiRouter` subclass: `list(cursor) NotificationPage` (GET `/api/notifications?cursor`, A, R, T), `markRead(id) None` (POST `/api/notifications/{id}/read`), `markAllRead() None` (POST `/api/notifications/read-all`), `setDigest(body: DigestRequest) None` «S» (PUT `/api/notifications/digest`), writes with A, C, R, T. «call» NotifySvc `inbox` · `markRead` · `markAllRead` and IdentitySvc `setDigestPreference`. New operations: `NotifySvc.inbox(userId, cursor) NotificationPage` (query: newest first, read and unread, with the unread count); `NotificationInbox.list(userId, page) Page~Notification~` (2 → 3 operations, index `ix_nt_user`); `IdentitySvc.setDigestPreference(userId, enabled) None` (writes `users.email_digest_enabled`). `NotifySvc.markRead` / `markAllRead` already exist (CD-22) and touch only the caller's notifications. | UC-08 (FR-105, FR-106, UI-56) had no entry point in `api/`; R-1 forbids reading `NotificationInbox` from a router | CD-28a (+1 class, re-rendered 2026-11-22; 441 → **442**); CD-22 `NotifySvc` (+1 query), `NotificationInbox` (+1); CD-26b `IdentitySvc` (+1); §4 four route rows; R-3 wording; no schema change | **Confirmed 2026-11-22** (`SDD_02c` §8.1 DN-6, Part 1 lock) |
| I-84 | **Per-file conflict resolution (SDD_02c DN-6, DN-11).** `WorkspaceRouter.resolveConflict(copyId, body: ResolveRequest) ConflictView` (POST `/api/working-copies/{id}/conflicts/resolve`, A, C, R, T) → `SnapshotSvc.resolveConflict(learnerId, copyId, path, resolution: FileResolution, content [0..1]) ConflictView`: ownership and workspace gate (I-63), lock enrollment 40 → working copy 82, `WorkingCopy.resolve(path, resolution)` with `RepoLimits` for `keep_mine` and `edit_manually`, `stateVersion` + 1, returns the remaining conflicts. `WorkingCopy.canSubmitPr()` is false while any conflicting file is unresolved, so `buildSnapshot` refuses with `UnresolvedConflicts` (409). | UC-28 (FR-42, UI-32) had no entry point; DN-11 needs the submit rule | CD-28b `WorkspaceRouter` (+1, re-rendered 2026-11-22); CD-26c `SnapshotSvc` (+1); CD-14b `canSubmitPr` note; §4 one route row; no schema change (`working_copy_files.resolution` exists) | **Confirmed 2026-11-22** (`SDD_02c` §8.1 DN-6, DN-11, Part 1 lock) |
| I-85 | **Error-catalog codes from SDD_02c Part 1.** `EmailTaken` → 409 (`IdentitySvc.register`, DN-1), `AlreadyAnswered` → 409 (`KanbanSvc.answerStandup`, one answer per prompt, DN-8), `UnresolvedConflicts` → 409 (I-84, DN-11). | The use case specifications name these refusals; NFR-22 requires a catalog entry for each | §5; error catalog (NFR-22) | **Confirmed 2026-11-22** (`SDD_02c` §8.1, Part 1 lock) |
| I-86 | **Resend verification link.** `AuthRouter.resendVerification() None` (POST `/api/auth/verify-email/resend`, A, C, R, T) → new `IdentitySvc.resendVerification(userId) None`: locks the user row (rank 20); a verified account → no change; otherwise consumes the user's open `email_verification` tokens (SDD_02c DN-3), issues a new 24-hour token and inserts one `send_email` job. Cooldown through the new `RateRule` **`verify_resend`** (1 per 60 s, subject = user id) → 429 `RateLimited` with `Retry-After` (UI-13 countdown). | UC-01 A3 had no entry point; the 60-second rule needs a server-side limit, not only a disabled button | CD-28a `AuthRouter` (+1); CD-26b `IdentitySvc` (+1, re-drawn); CD-25a rule table (+1 row); §4 one row | **Confirmed 2026-12-21** (Batch A) |
| I-87 | **Federated sign-in start and callback «S».** `AuthRouter.federatedStart(provider, returnTo [0..1]) RedirectResponse` (GET `/api/auth/oidc/{provider}/start`, `throttleClient`) → new `IdentitySvc.beginFederated(provider, returnTo [0..1]) FederatedStart` (state, nonce and PKCE verifier from `SecureRandom`; `IdentityProvider.authorizationUrl`); the router stores the signed **flow token** in the cookie `ws_oidc` (`HttpOnly; Secure; SameSite=Lax; Path=/api/auth/oidc; Max-Age=600`) and answers 302. `AuthRouter.federatedCallback(provider, code, state, flowCookie) RedirectResponse` (GET `/api/auth/oidc/{provider}/callback`, `throttleClient`) → **changed** `IdentitySvc.loginFederated(provider, code, state, flow: FlowToken, client: ClientInfo) FederatedOutcome` (was `(provider, code, state) SessionTokens`). `TokenIssuer` gains `issueFlow(claims: FlowClaims, ttl) FlowToken` and `verifyFlow(token, purpose: FlowPurpose, now) FlowClaims` (2 → 4 operations); new value objects **`FlowClaims`** (CD-25b) and **`FederatedOutcome`** (CD-26b); new domain-only enumeration **`FlowPurpose`** = `oidc_state`, `federated_link` (CD-03b, namespace `PkgA_Identity`). Flow state lives in a signed 10-minute cookie, so no table and no Redis key are added (Q-A1). A disabled provider (LinkedIn «C» off) answers 404 `NotFound`. | `loginFederated` existed in CD-26b but no route reached it, and nothing held state, nonce and verifier between the two legs of the OIDC flow (RFC 6749 §10.12, OIDC Core §3.1.2.1) | CD-28a `AuthRouter` (+2); CD-26b `IdentitySvc` (+1, 1 changed signature, + `FederatedOutcome`; re-drawn); CD-25b `TokenIssuer` (+2), + `FlowClaims` (re-drawn); CD-03b + `FlowPurpose` (re-drawn); §4 two rows | **Confirmed 2026-12-21** (Batch A, Q-A1) |
| I-88 | **Account linking (FR-07).** When the provider's verified email belongs to an existing WorkSim account with no link for this provider, `loginFederated` returns `FederatedOutcome.linkToken` (purpose `federated_link`, 10 minutes, carries provider, subject, email, `returnTo`) and never links silently; the router sets it as cookie `ws_link` and redirects to `/sign-in/link-account` (S-15). `AuthRouter.pendingLink(linkCookie) PendingLinkView` (GET `/api/auth/oidc/link`, `throttleClient`) → new `IdentitySvc.pendingLink(flow) PendingLinkView` (provider and email for the S-15 sentence; token check only, no database read). `AuthRouter.linkFederated(linkCookie, body: LinkRequest, client) SessionResponse` (POST `/api/auth/oidc/link`, C, `throttleClient`) → new `IdentitySvc.linkFederated(flow, password, client) SessionTokens`: same constant-time password check and lockout as `login` (`login_failures`, `account_lock`, I-57), adds the `FederatedIdentity`, starts a session, clears `ws_link`. A user who already has a different subject for this provider gets 409 **`ProviderAlreadyLinked`** (`ux_fi_user_provider`). | UC-03 requires the password before linking; S-15 had no read or command | CD-28a `AuthRouter` (+2); CD-26b `IdentitySvc` (+2, re-drawn); §4 two rows; §5 one code | **Confirmed 2026-12-21** (Batch A) |
| I-89 | **The learner's enrollments.** `EnrollmentRouter.myEnrollments() list~EnrollmentCard~` (GET `/api/enrollments`, A, R, T) → new query `EnrollSvc.enrollments(learnerId) list~EnrollmentCard~` → new unlocked read `EnrollmentRepository.forLearner(learnerId) list~Enrollment~` (5 → 6 operations, index `ix_en_learner_status`). Returns Onboarding, Active, Paused and Completed enrollments; Withdrawn ones are left out (Q-A3; a later `?include=withdrawn` is not a breaking change). Order: Active, Paused, Onboarding, Completed; newest first inside each. | `activeForLearner` returns only Active and Paused, and no route exposed it (R-1) | CD-28a `EnrollmentRouter` (+1); CD-26c `EnrollSvc` (+1, re-drawn); CD-12a `EnrollmentRepository` (+1, re-drawn); §4 one row | **Confirmed 2026-12-21** (Batch A, Q-A3) |
| I-90 | **Sprint summaries with knowledge-check state.** `KanbanRouter.sprints(enrollmentId) list~SprintSummary~` (GET `/api/enrollments/{id}/sprints`, A, R, T) → new query `KanbanSvc.sprints(learnerId, enrollmentId) list~SprintSummary~` (ownership through `EnrollSvc.access`, I-63) → new unlocked read `SprintRepository.forEnrollment(enrollmentId) list~Sprint~` (5 → 6) and `KnowledgeCheckStatusReader.status(sprintId)` per sprint, whose `KnowledgeCheckStatus` gains **`checkId: KnowledgeCheckId [0..1]`**. A closed sprint is a seal; a sprint whose check exists and whose attempt 1 is not submitted shows "Take Sprint n knowledge check". KanbanSvc reads the check state through the existing read port, so it still never calls QuizSvc (ADR-032 rule 3). | Gaps 5 and 24 need the same sprint list; one route serves both | CD-28b `KanbanRouter` (+1); CD-26c `KanbanSvc` (+1, re-drawn); CD-13c `SprintRepository` (+1, re-drawn); CD-20 `KnowledgeCheckStatus` (+1 attribute, re-drawn); §4 one row | **Confirmed 2026-12-21** (Batch A) |
| I-91 | **Explicit resume.** `EnrollmentRouter.resume(id) EnrollmentView` (POST `/api/enrollments/{id}/resume`, A, C, R, T) → new command `EnrollSvc.resumeByLearner(learnerId, enrollmentId) EnrollmentView`: `access` (another learner's id → 404), lock 40; Paused → `resume(enrollmentId, …)` exactly as SEQ-38 ③ plus `recordActivity` (pressing Resume is a meaningful learner action, FR-69); Active → idempotent no-op, nothing changes (another tab already resumed); any other status → 409 **`IllegalEnrollmentTransition`**. Lock order 40 → 100 (ADR-033). SEQ-38 behaviour is unchanged. | The "Resume" button of S-20 and the paused banner had no route; until now only login and an L3/L4 action resumed | CD-28a `EnrollmentRouter` (+1); CD-26c `EnrollSvc` (+1, re-drawn); §4 one row; §5 one code | **Confirmed 2026-12-21** (Batch A, Q-A2) |
| I-92 | **Shift status.** `EnrollmentRouter.shift(id) ShiftStatusView` (GET `/api/enrollments/{id}/shift`, A, R, T) → new query `EnrollSvc.shiftStatus(learnerId, enrollmentId) ShiftStatusView`: `access`, then `ClockSvc.shiftState(enrollmentId)` and `ClockSvc.nextShiftStart(enrollmentId)` (existing L2 → L0 edge). The view holds `onShift`, `enrollmentStatus` (for Paused), `timezone` and `nextChangeAt` (the next shift start or end); the window itself (start, days) comes from `AuthRouter.me()`. The client re-reads at `nextChangeAt` and on `enrollment.paused` / `enrollment.resumed`. | The status bar and the dashboard summary need business-clock facts that only ClockSvc computes | CD-28a `EnrollmentRouter` (+1); CD-26c `EnrollSvc` (+1, re-drawn); §4 one row | **Confirmed 2026-12-21** (Batch A) |
| I-93 | **Error catalog and rate rule for Batch A.** `IllegalEnrollmentTransition` → 409 (I-91); `ProviderAlreadyLinked` → 409 (I-88); **`FederatedFlowInvalid`** → 401 (state mismatch, expired or replayed flow, wrong purpose); **`IdpUnavailable`** → 503 (provider unreachable, UC-03 A6). On `FederatedFlowInvalid` **`AuthRouter.federatedCallback`** records a security event through `AdminSvc.recordSecurityEvent` (UC-03 A5) with the existing kind **`csrf_failure`** and the callback route (the OIDC `state` check is the OAuth CSRF defence, RFC 6749 §10.12), so no `security_event_kind` value is added; the router records it, as `RequestGuard` does, because IdentitySvc may not call AdminSvc (both L1, ADR-032 rule 2). `RateRule` `verify_resend` (I-86). The two browser-navigation routes never return JSON errors: they redirect to `/sign-in?error=<key>` (§5). *Merge note: the draft left the caller of `recordSecurityEvent` and the event kind open; both were fixed here without changing the behaviour the team confirmed.* | NFR-22 requires a catalog entry for each refusal | §5 four codes and the redirect keys; CD-25a rule table; CD-28a «call» `AuthRouter → AdminSvc` | **Confirmed 2026-12-21** (Batch A) |

## 7. Implementation mapping (CD-28)

| Class | Module | Notes |
|---|---|---|
| `ApiRouter` | `app/api/routers/base.py` | Wraps one `fastapi.APIRouter`; registers the guard dependency on every route |
| `RequestGuard` | `app/api/security.py` | FastAPI dependencies `authenticated`, `csrf`, `require(permission)`, `throttled`, `throttled_client` (I-82) |
| `ErrorMapper` | `app/api/errors.py` | Registered as the exception handler for `DomainError` |
| `AuthRouter`, `EnrollmentRouter`, `NotificationRouter`, `KanbanRouter`, `WorkspaceRouter`, `ReviewRouter`, `QuizRouter`, `MetricsRouter` | `app/api/routers/{auth,enrollment,notifications,kanban,workspace,review,quiz,metrics}.py` | DTOs in `app/schemas/*` (Pydantic v2) |
| `WebSocketGateway` | `app/api/ws/gateway.py` | One instance per API process; Redis subscription loop in `app/api/ws/fanout.py` |
| Composition root | `app/api/deps.py` | Builds services, ports and adapters and injects them (CD-00a «wire») |

## 8. Traceability and SOLID gate

**Traceability.** FR-02 – FR-05, FR-07 [S], FR-08 [C], FR-09, FR-12 – FR-19, FR-64, FR-69, FR-22 – FR-24, FR-31, FR-37, FR-38, FR-40, FR-42, FR-43, FR-46, FR-51, FR-55, FR-63, FR-78 – FR-81, FR-83 – FR-87, FR-105, FR-106, NFR-02, NFR-13, NFR-17, NFR-22, UI-09, UI-13, UI-14, UI-23, UI-32, UI-39, UI-49 – UI-52, UI-54 – UI-56, UI-59, SCR-02, CI-02, CI-05, SF-08 · ADR-020, ADR-022, ADR-029, ADR-031, ADR-032 · SEQ-05, SEQ-08, SEQ-13, SEQ-14, SEQ-16, SEQ-17, SEQ-22, SEQ-23, SEQ-26, SEQ-28 (drawn with these classes, locked); SEQ-32, SEQ-35 (drawn in `SDD_03e`, locked 2026-11-20); SEQ-38, SEQ-40 (drawn in `SDD_03f`, locked 2026-11-20); SEQ-42 (drawn in `SDD_03g` with `QuizRouter`, locked 2026-11-21); SEQ-46 (drawn in `SDD_03h` rev. 2 with `MetricsRouter` and `RequestGuard`, locked 2026-11-21) · SDD_02c UC-01, UC-03, UC-08, UC-13, UC-14, UC-18, UC-22, UC-28 (Part 1, locked 2026-11-22) · P-23, I-75, I-79, I-82, I-83 – I-85, I-86 – I-93 (Batch A, G-UI-5 rows 1 – 7 and 24).

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-28a | Guard, error mapping, the gateway and each router are separate; routers only translate HTTP ↔ service calls (R-5) | A new endpoint is a new operation on one router; a new router is a new `ApiRouter` subclass registered in `deps.py` (`NotificationRouter`, I-83) | Every router keeps the `ApiRouter` contract (prefix, guard, mapper); no route skips the guard except the listed public ones | `RequestGuard` 5 operations: the four R-2 steps used together on protected routes, `throttleClient` alone on the public routes (I-82); each router sees only the services it calls (`NotificationRouter`: NotifySvc and IdentitySvc; `AuthRouter`: IdentitySvc, and AdminSvc for the rejected federated callback only, I-93) | Routers depend on services and request-level ports only (R-1); adapters are wired in `deps.py` | **Pass** |
| CD-28b | One router per bounded area of the UI (board, workspace, review, knowledge check, metrics) | As CD-28a | As CD-28a | Each router depends on one or two services | No arrow to a repository or read port (`BoardQuery`, `QueuePositionQuery`, `PortfolioReader` are reached through their services, I-58, I-79) | **Pass** |

`AuthRouter` has 16 operations (after I-86 – I-88), `EnrollmentRouter` 10 (after I-89, I-91, I-92), `WorkspaceRouter` 10 (after I-62 and I-84), `KanbanRouter` 6 (after I-90) and `MetricsRouter` 6 (after I-79): each is the single HTTP surface of its area, one path operation per operation; ISP applies to its clients (the browser calls them one at a time).

## 9. Validation

| Check | Result |
|---|---|
| mermaid-cli 11 render: CD-28a, CD-28b (CD-28b re-rendered 2026-11-20 after I-62 / I-63, 2026-11-21 after I-75, 2026-11-21 after I-79 and 2026-11-22 after I-84; CD-28a re-rendered 2026-11-21 after I-82 and 2026-11-22 after I-83; both re-rendered 2026-12-21 after I-86 – I-93) | **2 / 2 OK** |
| Associations with two multiplicities and a role name (C-3) | 3 / 3 (`ApiRouter → RequestGuard`, `ApiRouter → ErrorMapper`, `WebSocketGateway → RequestGuard`) |
| Generalizations and dependencies with no multiplicity (C-13); every dependency stereotyped | 8 + 18 / 26 (+ `AuthRouter ..> AdminSvc`, I-93) |
| One home per class (C-1) | 12 classes (7 in CD-28a, 5 in CD-28b; `QuizRouter` added by I-75, `NotificationRouter` by I-83); **444** across CD-03c and Batches 2 – 8 + CD-28, 0 duplicates (I-62 – I-93 add operations only, except I-75 and I-83, which add a router each, and I-87, which adds `FlowClaims` in CD-25b and `FederatedOutcome` in CD-26b) |
| Stub labels point to the class's real home | 17 / 17 (CD-17b, CD-21c, CD-22, CD-23b, CD-25a – c, CD-26b – d, CD-28a; `QuizSvc` → CD-26c, `NotifySvc` → CD-22) |
| Classes per panel (C-1, about 15) | 17 and 12 (including stubs) |
| No `api/` class depends on a `repositories/` class (R-1) | 0 dependencies |
| Every operation named in a «call» label exists in SDD_04, in I-58, I-62, I-79, I-83, I-84 or I-89 – I-92 | 47 / 47 distinct names (Batch A adds `enrollments`, `resumeByLearner`, `shiftStatus` and `sprints`, drawn in CD-26c 2026-12-21; `recordSecurityEvent` was already named; `currentAttempt`, `answer`, `startRetake` are CD-26c `QuizSvc` operations; `publicDeliverables`, `publicCollaboration` are the I-79 `MetricsSvc` operations; `markRead`, `markAllRead` are CD-22 `NotifySvc` operations; `inbox`, `setDigestPreference` are I-83; `resolveConflict` is I-84) |
| SOLID gate | 2 / 2 panels pass |
