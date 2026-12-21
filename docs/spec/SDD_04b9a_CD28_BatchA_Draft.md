# WorkSim — SDD §4, CD-28 Amendment Batch A (I-86 – I-93): DRAFT

> **Status:** **confirmed by the team 2026-12-21 (Q-A1 – Q-A4 approved) and merged** into `SDD_04b9_Spec_API_Layer.md` and the §8 files the same day. This file is now the record of the batch; the merged spec files are authoritative. Two points were fixed during the merge without changing confirmed behaviour: the rejected-callback security event is recorded by `AuthRouter` with the existing kind `csrf_failure` (IdentitySvc may not call AdminSvc, both L1, ADR-032 rule 2), and `FlowPurpose` is drawn in CD-03b (namespace `PkgA_Identity`), not CD-03c. **Repository landing (Q-A4):** waits for Shahd's H-03 step 7 answer and her check of `UI_PROGRESS.md` §9 rows 1 – 7 and 24 against §1 below. Code ⊆ doc → a plain `docs/CD28-batch-A` PR, contract code in P1.3. Both directions → **DI-17** and task **S0b** (`docs/S0b-cd28-batch-a`, lane B, parallel with S0: doc rows + `contracts/`, `ports/`, `routes.ts`, `NotImplemented` mock stubs in one PR).
> **Why now:** the G-UI-5 audit (2026-12-19, `frontend/UI_PROGRESS.md` §9) found 31 operations that screens need but CD-28 does not offer. Batch A covers the eight gaps the auth, dashboard and enrollment screens need first — rows **1 – 7 and 24** — and is an entry condition for P1.3 (`docs/impl/KICKOFF_PLAN.md` §2). Later batches follow the phase that first needs them.
> **Baseline:** SRS v1.1 rev. i · ADR-001 – ADR-034 · SDD_04 (442 classes, CD-28 locked with I-57 – I-85) · SDD_02c Part 1 (UC-01 – UC-28, locked).
> **Effect in one line:** 9 new routes (AuthRouter +5, EnrollmentRouter +3, KanbanRouter +1), one changed service signature, 2 new value objects (442 → **444** classes), 1 new domain-only enum, 1 new rate rule, 4 new error codes. **No SRS change, no new ADR, no schema change.**

---

## 1. Gap → operation map

Row numbers and titles as recorded with the G-UI-5 table on 2026-12-19. **Check before confirming:** the eight titles below match rows 1 – 7 and 24 of `UI_PROGRESS.md` §9.

| G-UI-5 row | Gap (screen) | Requirement | New operation(s) | Amendment |
|---|---|---|---|---|
| 1 | Social sign-in: "Continue with Google / LinkedIn" (S-10, S-11) | FR-07 «S», FR-08 «C», UC-03 | `AuthRouter.federatedStart`, `federatedCallback` | I-87 |
| 2 | Resend the verification link (S-12, unverified banner) | FR-02, UI-13, UC-01 A3 | `AuthRouter.resendVerification` | I-86 |
| 3 | Link a Google sign-in to an existing account (S-15) | FR-07 linking rule, UC-03 | `AuthRouter.pendingLink`, `linkFederated` | I-88 |
| 4 | The learner's list of enrollments (S-20 dashboard, enrollment switcher, rail Workspace item) | FR-14, UI-07, SCR-02 | `EnrollmentRouter.myEnrollments` | I-89 |
| 5 | Closed sprints for the sprint seals (S-20, later S-40) | FR-30, SCR-02 | `KanbanRouter.sprints` | I-90 |
| 6 | "Resume" on a paused enrollment (S-20, workspace paused banner) | FR-69, UI-59 | `EnrollmentRouter.resume` | I-91 |
| 7 | Shift state "On Shift now / Off Shift" (S-20 summary, status bar) | FR-19, FR-64, UI-09, UI-39 | `EnrollmentRouter.shift` | I-92 |
| 24 | Which knowledge check is ready ("Take Sprint n knowledge check") | FR-78, UI-49 | folded into `KanbanRouter.sprints` (no separate route) | I-90 |

## 2. Amendments

| # | Amendment | Why | Affects (locked text left as is until confirmation) | Status |
|---|---|---|---|---|
| I-86 | **Resend verification link.** `AuthRouter.resendVerification() None` (POST `/api/auth/verify-email/resend`, A, C, R, T) → new `IdentitySvc.resendVerification(userId) None`: locks the user row (rank 20); verified account → no change; otherwise consumes the user's open `email_verification` tokens (SDD_02c DN-3), issues a new 24-hour token and inserts one `send_email` job. Cooldown through the new `RateRule` **`verify_resend`** (1 per 60 s, subject = user id) → 429 `RateLimited` with `Retry-After` (UI-13 countdown). | UC-01 A3 had no entry point; the 60-second rule needs a server-side limit, not only a disabled button | CD-28a `AuthRouter` (+1); CD-26b `IdentitySvc` (+1); CD-25a rule table (+1 row); §4 one row | Proposed |
| I-87 | **Federated sign-in start and callback «S».** `AuthRouter.federatedStart(provider, returnTo [0..1]) RedirectResponse` (GET `/api/auth/oidc/{provider}/start`, `throttleClient`) → new `IdentitySvc.beginFederated(provider, returnTo [0..1]) FederatedStart` (state, nonce and PKCE verifier from `SecureRandom`; `IdentityProvider.authorizationUrl`); the router stores the signed **flow token** in the cookie `ws_oidc` (`HttpOnly; Secure; SameSite=Lax; Path=/api/auth/oidc; Max-Age=600`) and answers 302. `AuthRouter.federatedCallback(provider, code, state, flowCookie) RedirectResponse` (GET `/api/auth/oidc/{provider}/callback`, `throttleClient`) → **changed** `IdentitySvc.loginFederated(provider, code, state, flow: FlowToken, client: ClientInfo) FederatedOutcome` (was `(provider, code, state) SessionTokens`). `TokenIssuer` gains `issueFlow(claims: FlowClaims, ttl) FlowToken` and `verifyFlow(token, purpose: FlowPurpose, now) FlowClaims` (2 → 4 operations); new value objects **`FlowClaims`** (CD-25b) and **`FederatedOutcome`** (CD-26b); new domain-only enum **`FlowPurpose`** = `oidc_state`, `federated_link` (CD-03c). Flow state lives in a signed, 10-minute cookie, so no table and no Redis key are added. A disabled provider (LinkedIn «C» off) answers 404 `NotFound`. | `loginFederated` existed in CD-26b but no route reached it, and nothing held state, nonce and verifier between the two legs of the OIDC flow (RFC 6749 §10.12, OIDC Core §3.1.2.1) | CD-28a `AuthRouter` (+2); CD-26b `IdentitySvc` (+1, 1 changed signature, + `FederatedOutcome`); CD-25b `TokenIssuer` (+2), + `FlowClaims`; CD-03c + `FlowPurpose`; §4 two rows | Proposed |
| I-88 | **Account linking (FR-07).** When the provider's verified email belongs to an existing WorkSim account with no link for this provider, `loginFederated` returns `FederatedOutcome.linkToken` (purpose `federated_link`, 10 minutes, carries provider, subject, email, `returnTo`) and never links silently; the router sets it as cookie `ws_link` and redirects to `/sign-in/link-account` (S-15). `AuthRouter.pendingLink(linkCookie) PendingLinkView` (GET `/api/auth/oidc/link`, `throttleClient`) → new `IdentitySvc.pendingLink(flow) PendingLinkView` (provider and email for the S-15 sentence; token check only, no database read). `AuthRouter.linkFederated(linkCookie, body: LinkRequest, client) SessionResponse` (POST `/api/auth/oidc/link`, C, `throttleClient`) → new `IdentitySvc.linkFederated(flow, password, client) SessionTokens`: same constant-time password check and lockout as `login` (`login_failures`, `account_lock`, I-57), adds the `FederatedIdentity`, starts a session, clears `ws_link`. A user who already has a different subject for this provider gets 409 **`ProviderAlreadyLinked`** (`ux_fi_user_provider`). | UC-03 requires the password before linking; S-15 had no read or command | CD-28a `AuthRouter` (+2); CD-26b `IdentitySvc` (+2); §4 two rows; §5 one code | Proposed |
| I-89 | **The learner's enrollments.** `EnrollmentRouter.myEnrollments() list~EnrollmentCard~` (GET `/api/enrollments`, A, R, T) → new query `EnrollSvc.enrollments(learnerId) list~EnrollmentCard~` → new unlocked read `EnrollmentRepository.forLearner(learnerId) list~Enrollment~` (5 → 6 operations, index `ix_en_learner_status`). Returns Onboarding, Active, Paused and Completed enrollments; Withdrawn ones are left out. Order: Active, Paused, Onboarding, Completed; newest first inside each. | `activeForLearner` returns only Active and Paused, and no route exposed it (R-1) | CD-28a `EnrollmentRouter` (+1); CD-26c `EnrollSvc` (+1); CD-12a `EnrollmentRepository` (+1); §4 one row | Proposed |
| I-90 | **Sprint summaries with knowledge-check state.** `KanbanRouter.sprints(enrollmentId) list~SprintSummary~` (GET `/api/enrollments/{id}/sprints`, A, R, T) → new query `KanbanSvc.sprints(learnerId, enrollmentId) list~SprintSummary~` (ownership through `EnrollSvc.access`, I-63) → new unlocked read `SprintRepository.forEnrollment(enrollmentId) list~Sprint~` (5 → 6) and `KnowledgeCheckStatusReader.status(sprint)` per sprint, whose `KnowledgeCheckStatus` gains **`checkId: KnowledgeCheckId [0..1]`**. A closed sprint is a seal; a sprint whose check exists and whose attempt 1 is not submitted shows "Take Sprint n knowledge check". KanbanSvc reads the check state through the existing read port, so it still never calls QuizSvc (ADR-032 rule 3). | Gaps 5 and 24 need the same sprint list; one route serves both | CD-28b `KanbanRouter` (+1); CD-26c `KanbanSvc` (+1); CD-13c `SprintRepository` (+1); CD-20 `KnowledgeCheckStatus` (+1 attribute); §4 one row | Proposed |
| I-91 | **Explicit resume.** `EnrollmentRouter.resume(id) EnrollmentView` (POST `/api/enrollments/{id}/resume`, A, C, R, T) → new command `EnrollSvc.resumeByLearner(learnerId, enrollmentId) EnrollmentView`: `access` (another learner's id → 404), lock 40, then Paused → `resume(enrollmentId, action)` exactly as SEQ-38 ③ plus `recordActivity`; Active → no change (another tab already resumed); any other status → 409 **`IllegalEnrollmentTransition`**. Lock order 40 → 100 (ADR-033). Pressing Resume is a meaningful learner action (FR-69), so SEQ-38 behaviour is unchanged. | The "Resume" button of S-20 and the paused banner had no route; until now only login and an L3/L4 action resumed | CD-28a `EnrollmentRouter` (+1); CD-26c `EnrollSvc` (+1); §4 one row; §5 one code | Proposed |
| I-92 | **Shift status.** `EnrollmentRouter.shift(id) ShiftStatusView` (GET `/api/enrollments/{id}/shift`, A, R, T) → new query `EnrollSvc.shiftStatus(learnerId, enrollmentId) ShiftStatusView`: `access`, then `ClockSvc.shiftState(enrollmentId)` and `ClockSvc.nextShiftStart(enrollmentId)` (existing L2 → L0 edge). The view holds `onShift`, `enrollmentStatus` (for Paused), `timezone` and `nextChangeAt` (the next shift start or end); the window itself (start, days) comes from `AuthRouter.me()`. The client re-reads at `nextChangeAt` and on `enrollment.paused` / `enrollment.resumed`. | The status bar and the dashboard summary need business-clock facts that only ClockSvc computes | CD-28a `EnrollmentRouter` (+1); CD-26c `EnrollSvc` (+1); §4 one row | Proposed |
| I-93 | **Error catalogue and rate rule for Batch A.** `IllegalEnrollmentTransition` → 409 (I-91); `ProviderAlreadyLinked` → 409 (I-88); **`FederatedFlowInvalid`** → 401 (state mismatch, expired or replayed flow, wrong purpose; records a security event through `AdminSvc.recordSecurityEvent`, UC-03 A5); **`IdpUnavailable`** → 503 (provider unreachable, UC-03 A6). `RateRule` `verify_resend` (I-86). The two browser-navigation routes (`federatedStart`, `federatedCallback`) never return JSON errors: they redirect to `/sign-in?error=<key>` with key ∈ `federated_expired`, `provider_unavailable`, `email_unverified`, `account_suspended`, `account_locked`, `provider_already_linked` (copy keys, no personal data in the URL). | NFR-22 requires a catalogue entry for each refusal | §5 four codes; CD-25a rule table | Proposed |

## 3. Route rows to add to the CD-28 route catalogue (§4)

| Router operation | Method · path | Guard | Service operation | Source |
|---|---|---|---|---|
| `AuthRouter.resendVerification` | POST `/api/auth/verify-email/resend` | A, C, R, T (+ `verify_resend` inside the service) | `IdentitySvc.resendVerification(userId)` (I-86) | FR-02, UC-01 A3 |
| `AuthRouter.federatedStart` «S» | GET `/api/auth/oidc/{provider}/start?returnTo` | T per client (`throttleClient`) | `IdentitySvc.beginFederated(provider, returnTo)` (I-87) | FR-07, UC-03 |
| `AuthRouter.federatedCallback` «S» | GET `/api/auth/oidc/{provider}/callback?code&state` | T per client | `IdentitySvc.loginFederated(provider, code, state, flow, client)` (I-87, changed) | FR-07, UC-03 |
| `AuthRouter.pendingLink` «S» | GET `/api/auth/oidc/link` | T per client | `IdentitySvc.pendingLink(flow)` (I-88) | FR-07, S-15 |
| `AuthRouter.linkFederated` «S» | POST `/api/auth/oidc/link` | C, T per client (+ `login_failures` / `account_lock` inside the service) | `IdentitySvc.linkFederated(flow, password, client)` (I-88) | FR-07, S-15 |
| `EnrollmentRouter.myEnrollments` | GET `/api/enrollments` | A, R, T | `EnrollSvc.enrollments(learnerId)` (I-89) | FR-14, SCR-02 |
| `EnrollmentRouter.resume` | POST `/api/enrollments/{id}/resume` | A, C, R, T | `EnrollSvc.resumeByLearner(learnerId, id)` (I-91) | FR-69 |
| `EnrollmentRouter.shift` | GET `/api/enrollments/{id}/shift` | A, R, T | `EnrollSvc.shiftStatus(learnerId, id)` (I-92) | FR-19, UI-09 |
| `KanbanRouter.sprints` | GET `/api/enrollments/{id}/sprints` | A, R, T | `KanbanSvc.sprints(learnerId, id)` (I-90) | FR-30, FR-78 |

R-2 gains four public routes (they skip `authenticate` and `authorize` and use `throttleClient`): `federatedStart`, `federatedCallback`, `pendingLink`, `linkFederated`. `resendVerification` is not public: an unverified learner can sign in (UC-01), so the route is authenticated.

## 4. DTOs introduced (camelCase on the wire; fields are guidance for G-UI-4, checked against `SDD_04a_schema.sql`)

| DTO | Fields |
|---|---|
| `EnrollmentCard` | `id`, `simulationId`, `simulationTitle`, `track`, `status` (`EnrollmentStatus`), `currentSprintNo` [0..1], `sprintCount`, `genesisConfirmed` (0 – 6), `workspaceUnlocked`, `createdAt`, `activatedAt` [0..1], `completedAt` [0..1] |
| `SprintSummary` | `sprintNo`, `goal`, `status` (`SprintStatus`), `startedAt` [0..1], `closedAt` [0..1], `completedPoints` [0..1], `requiredPoints`, `donePoints` (current sprint), `knowledgeCheck` { `checkId` [0..1], `state`: `not_unlocked` \| `available` \| `submitted`, `scorePct` [0..1] } |
| `ShiftStatusView` | `enrollmentId`, `enrollmentStatus`, `onShift`, `timezone` (IANA), `nextChangeAt` |
| `PendingLinkView` | `provider` (`IdpProvider`), `email` |
| `LinkRequest` | `password` |
| `RedirectResponse` | HTTP 302 with `Location`; never a JSON body |

`knowledgeCheck.state` is a view label computed from `KnowledgeCheckStatus` (exists, attempt 1 submitted), not a new database enum.

## 5. Error mapping rows to add (§5)

| Domain error (code) | HTTP | Used in |
|---|---|---|
| `FederatedFlowInvalid` (I-93) | 401; the callback route redirects with `federated_expired` | I-87, UC-03 A5 |
| `IllegalEnrollmentTransition` (I-93) | 409 | I-91 |
| `ProviderAlreadyLinked` (I-93) | 409 | I-88 |
| `IdpUnavailable` (I-93) | 503; the callback route redirects with `provider_unavailable` | I-87, UC-03 A6 |

`EmailNotVerified` (403) also covers an identity provider that reports the email as unverified: no account is created and nothing is linked.

## 6. Diagrams (re-drawn; mermaid-cli 11.16.0: 3 / 3 OK)

### 6.1 CD-28a (re-drawn with I-86 – I-89, I-91, I-92)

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

### 6.2 CD-28b (re-drawn with I-90)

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

### 6.3 CD-25b extract (I-87: flow tokens) — the full CD-25b panel is re-drawn on confirmation

```mermaid
classDiagram
    direction TB
    class TokenIssuer {
        <<interface>>
        +issueAccess(claims: AccessClaims, ttl: Duration) AccessToken
        +verifyAccess(token: AccessToken, now: WallInstant) AccessClaims
        +issueFlow(claims: FlowClaims, ttl: Duration) FlowToken
        +verifyFlow(token: FlowToken, purpose: FlowPurpose, now: WallInstant) FlowClaims
    }
    class FlowClaims {
        <<value object>>
        +purpose: FlowPurpose
        +provider: IdpProvider
        +state: OAuthState [0..1]
        +nonce: str [0..1]
        +verifier: PkceVerifier [0..1]
        +subject: str [0..1]
        +email: Email [0..1]
        +returnTo: str [0..1]
        +expiresAt: WallInstant
    }
    class FlowPurpose {
        <<enumeration · domain-only>>
        oidc_state
        federated_link
    }
    class FederatedOutcome {
        <<value object>>
        +session: SessionTokens [0..1]
        +linkToken: FlowToken [0..1]
        +returnTo: str [0..1]
    }
    class IdentitySvc {
        <<stub · CD-26b>>
    }
    class JwtTokenIssuer {
        <<adapter>>
        -signingKey: SecretRef
    }
    TokenIssuer <|.. JwtTokenIssuer
    TokenIssuer ..> FlowClaims : «create» verifyFlow
    FlowClaims ..> FlowPurpose : «use»
    IdentitySvc ..> TokenIssuer : «use» issueFlow · verifyFlow
    IdentitySvc ..> FederatedOutcome : «create» loginFederated
    style IdentitySvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

## 7. Flow notes

- **Federated sign-in (I-87, I-88).** ① `federatedStart` builds state, nonce and verifier, signs them into `ws_oidc` and redirects to the provider. ② The provider calls `federatedCallback`; `loginFederated` verifies the cookie (`purpose = oidc_state`, not expired), compares `state`, calls `IdentityProvider.exchange` with the verifier and nonce, and gets `IdpClaims`. ③ Outcomes: an existing `FederatedIdentity` → session; no account for the email and the email is verified → create a verified learner account and the link in one transaction (UC-01 A7), session; an existing account for the email without this link → `linkToken` (I-88); suspended or locked → error redirect. ④ The browser always ends on a page of the app, never on JSON.
- **Resend (I-86).** One send per 60 seconds per user, measured on the server; the UI countdown reads `Retry-After`. Earlier unused links stop working, so only the newest email works.
- **Resume (I-91).** Same transaction as SEQ-38 ③ (deadline shift, suspended jobs resumed, decision-log entry, notification). Safe to call twice.
- **Polling.** None of the reads is polled on a timer: `shift` is re-read at `nextChangeAt` and on realtime events; `myEnrollments` and `sprints` are invalidated by `enrollment.*` and `sprint.*` events.

## 8. Ripple audit (applied only after confirmation)

| Artifact | Change on confirmation |
|---|---|
| `WorkSim_SRS_v1.1.md` | **None.** All nine operations serve existing FRs and UIs; no Document Diff. |
| `ARCHITECTURE.md` | **None.** No new container, technology or boundary; flow tokens reuse the existing `TokenIssuer` and JWT signing key. |
| `SDD_04b9_Spec_API_Layer.md` (CD-28) | Header status (I-86 – I-93 confirmed); R-2 public-route list (+4); §2 panel replaced by §6.1, walkthrough bullets for `AuthRouter` / `EnrollmentRouter`; §3 panel replaced by §6.2, `KanbanRouter` bullet; §4 nine rows; §5 four codes; §6 eight amendment rows; §8 traceability (+FR-07, FR-08, FR-19, FR-64, FR-69, UI-09, UI-13, UC-03); ISP note (`AuthRouter` 16, `EnrollmentRouter` 10, `KanbanRouter` 6); §9 class count 444, «call» name count |
| `SDD_04b8_Ports_Services_Exemplar.md` | CD-25a rule table + `verify_resend`; CD-25b `TokenIssuer` 4 operations + `FlowClaims`; CD-26b `IdentitySvc` +4 operations, `loginFederated` signature, + `FederatedOutcome`; CD-26c `EnrollSvc` +3, `KanbanSvc` +1; panels re-rendered |
| `SDD_04b3_Spec_Enrollment_Kanban.md` | CD-12a `EnrollmentRepository.forLearner`; CD-13c `SprintRepository.forEnrollment` (walkthrough + SOLID row counts) |
| `SDD_04b6_Spec_Quiz_Portfolio.md` | CD-20 `KnowledgeCheckStatus.checkId` |
| `SDD_04b1a_Enumerations_Core_Types.md` | CD-03c `FlowPurpose` (domain-only: 59 PostgreSQL + **4** domain-only enumerations) |
| `SDD_04_Class_Diagram.md` (index) | §11 amendment rows I-86 – I-93; class total 444 |
| `SDD_02c_Detailed_Use_Cases_Part1.md` | Traceability rows of UC-01 (A3 → `resendVerification`), UC-03 (four new operations), UC-13 / UC-40 reference (`resume`); no flow change |
| `SDD_03_*` | **None.** SEQ-07 and SEQ-09 are Extended (deferred); SEQ-38 behaviour is unchanged |
| `SDD_04a*` (ERD, schema, dictionary) | **None** (no table, column, index or enum value added; `ix_en_learner_status` and `ux_fi_user_provider` already exist) |
| `docs/spec/` in the repository | The updated `SDD_04b9`, `SDD_04b8`, `SDD_04b3`, `SDD_04b6`, `SDD_04b1a` and `SDD_04` index in a `docs/*` PR before P1.3 (see §9 Q-A4) |
| Frontend (UI lane) | `contracts/` DTOs + error codes, `ports/` (`AuthApi` +4: `resendVerification`, `federatedStartUrl`, `pendingLink`, `linkFederated` — the callback is a browser navigation, not a port method; `EnrollmentApi` +3; `KanbanApi` +1), `adapters/http/routes.ts` (+9 rows), mock adapters, `tests/unit/api.routes.test.ts` |
| `PROGRESS.md`, Project memory | Change-log row on confirmation |

## 9. Points for confirmation

| # | Question | Recommendation |
|---|---|---|
| Q-A1 | OIDC state and the pending link travel in **signed 10-minute cookies** (`TokenIssuer.issueFlow`) instead of a new table or Redis key | Yes: no schema change, nothing to clean up, and `SameSite=Lax` cookies still reach the callback, which is a top-level GET from the provider |
| Q-A2 | "Resume" is an explicit route counted as a meaningful action (FR-69); calling it on an Active enrollment is a no-op, not an error | Yes |
| Q-A3 | `myEnrollments` leaves out Withdrawn enrollments (the settings Enrollments tab shows only live ones) | Yes; a history view can add `?include=withdrawn` later without a breaking change |
| Q-A4 | How Batch A reaches the code and `docs/spec/` together. If `frontend/tests/unit/api.routes.test.ts` checks **every SDD_04b9 row against `routes.ts`**, a docs-only PR that adds the nine rows turns the frontend job red. | Shahd checks the direction of that test during H-03 (runbook step 7). **One-directional** (code ⊆ doc): Batch A docs go in a plain `docs/CD28-batch-A` PR and P1.3 adds the contract code. **Both directions:** a short task **S0b** on branch `docs/S0b-cd28-batch-a` (lane B, parallel with S0) adds the doc rows *and* the `contracts/`, `ports/`, `routes.ts` and `NotImplemented` mock stubs in one PR; this needs a new decision (proposed **DI-17**) |

## 10. Validation

| Check | Result |
|---|---|
| mermaid-cli 11.16.0: CD-28a, CD-28b, CD-25b extract | 3 / 3 OK |
| Every new router operation makes one service call (R-5); the 5 authenticated routes take identity only from `AccessClaims` (R-3), the 4 public routes only from the signed flow token | 9 / 9 |
| No `api/` → `repositories/` dependency (R-1) | 0 |
| Service DAG (ADR-032): new calls `EnrollSvc → ClockSvc` (L2 → L0, existing edge), `KanbanSvc → EnrollSvc` (L3 → L2, existing), `KanbanSvc → KnowledgeCheckStatusReader` (existing read port) | 0 new edges |
| Lock order (ADR-033): I-86 user row 20 → jobs 100; I-88 user row 20 → refresh tokens; I-91 enrollment 40 → jobs 100 | monotone |
| Schema impact | none |
| Class count | 442 + 2 (`FlowClaims`, `FederatedOutcome`) = **444**; enumerations 59 PostgreSQL + 4 domain-only |
