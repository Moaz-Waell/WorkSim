# WorkSim — SDD §3: Detailed Sequence Diagrams — Phase 1–2: Identity, Enrollment & Onboarding

> Part of `claude/SDD_03_Sequence_Diagrams.md` (index: scope, catalogue, conventions D-1 – D-12, design decisions, SRS impact). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-033 · SDD_04 (locked 2026-11-19) + CD-28 (`SDD_04b9_Spec_API_Layer.md`, 2026-11-20). Every diagram is validated with mermaid-cli 11.
> **Status (2026-11-20):** Phase 1–2 refactored to UML 2.5 notation (D-8 – D-12) and approved and locked 2026-11-20: **SEQ-08 rev. 2, SEQ-13 rev. 2, SEQ-14 rev. 2**. The REST entry points are the CD-28 router classes (P-23 option (b), approved 2026-11-20). Behaviour is unchanged from the locked rev. 1 unless a revision note says otherwise.

**Notation used in this part (index §2.2).** Lifelines are `instanceName : ClassName` with the SDD_04 class; lifelines outside WorkSim's code are marked *external* in each mapping table. Permanent objects (routers, services, ports, repositories) sit in the header with dashed lifelines and no X. Each Unit of Work is ephemeral: it appears at its «create» `open()` and ends with the UML X at its «destroy» `close()` (D-11). Every synchronous call has one activation bar, every return is labelled, and self-calls (domain operations on an aggregate the service holds) are plain arrows (D-10). Asynchronous messages (`-)`) are post-commit publications. Numbered sections ① – ④ inside a diagram are separate interactions, each started by the learner.

**Common entry (CD-28 R-2, R-3).** Every protected route passes `RequestGuard` (`authenticate`, `requireCsrf`, `authorize`, `throttle`) before its own work; SEQ-08 ② draws it once, and SEQ-13 and SEQ-14 refer to it instead of repeating it. Every route scoped to an enrollment checks ownership with `EnrollSvc.access(userId, enrollmentId)`; another learner's enrollment gives `NotFound`.

---

## 5. Phase 1–2 — Identity, Enrollment & Onboarding

### SEQ-08: Login, Session Refresh & Logout

**Scope:** password login with throttling and lockout, the request pipeline every route runs (authentication, CSRF, role, rate limit), silent refresh with rotation and reuse detection, and logout. Federated sign-in (SEQ-09) and password reset (SEQ-10) are deferred.

> **rev. 2 (2026-11-20, UML 2.5 refactor; for team review):** the generic "FastAPI REST API + security middleware" is drawn as `authRouter : AuthRouter` and `guard : RequestGuard` (CD-28a). Redis counters and lock keys are the `RateLimiter` rules `login_per_ip`, `login_failures`, `account_lock` and `api_per_user` (CD-25a, **I-57**). PostgreSQL reads and writes go through `UserRepository` and `RefreshTokenRepository` inside an ephemeral Unit of Work (CD-25c). The lockout email is a `send_email` job (Transactional Outbox, CD-18b) instead of a direct SMTP call; the email is still sent asynchronously. The resume of a Paused enrollment is the `UserLoggedIn` event handled by EnrollSvc in the same transaction (index §3.2, ref SEQ-38). The logged 403 is `AdminSvc.recordSecurityEvent`. `session.revoked` is published after commit through `EventPublisher` (ADR-020). Observable behaviour (status codes, messages, limits, cookie attributes) is unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant proxy as proxy : ReverseProxy
    participant authRouter as authRouter : AuthRouter
    participant guard as guard : RequestGuard
    participant identitySvc as identitySvc : IdentitySvc
    participant limiter as limiter : RateLimiter
    participant users as users : UserRepository
    participant hasher as hasher : PasswordHasher
    participant random as random : SecureRandom
    participant families as families : RefreshTokenRepository
    participant tokens as tokens : TokenIssuer
    participant jobs as jobs : JobScheduling
    participant dispatcher as dispatcher : DomainEventDispatcher
    participant enrollSvc as enrollSvc : EnrollSvc
    participant adminSvc as adminSvc : AdminSvc
    participant publisher as publisher : EventPublisher

    Note over learner,publisher: ① Login
    learner->>+web: submit email and password
    web->>+proxy: POST /api/auth/login [HTTPS · 443]
    proxy->>+authRouter: login(body, client = ip + user agent) [HTTP]
    authRouter->>+identitySvc: login(Credentials(email, password), client)
    identitySvc->>+limiter: hit(login_per_ip, client.ip, now)
    limiter-->>-identitySvc: RateDecision
    alt not allowed · more than 20 attempts this minute from this IP
        Note over identitySvc: result = RateLimited(retryAfter)
    else within the IP limit
        identitySvc->>+limiter: peek(account_lock, email, now)
        limiter-->>-identitySvc: RateDecision
        alt not allowed · account locked
            Note over identitySvc: result = AccountLocked(retryAfter = remaining lockout)
        else not locked
            create participant uow as uow : UnitOfWork
            identitySvc--)uow: «create» open()
            identitySvc->>+users: byEmail(Email.parse(email))
            users-->>-identitySvc: User [0..1]
            identitySvc->>+hasher: verify(password, user.passwordHash or DUMMY_HASH)
            hasher-->>-identitySvc: bool · constant time for unknown emails
            alt wrong password or unknown email
                identitySvc->>+limiter: hit(login_failures, email, now)
                limiter-->>-identitySvc: RateDecision
                opt remaining = 0 · 5th failure within 15 min
                    identitySvc->>+limiter: hit(account_lock, email, now)
                    limiter-->>-identitySvc: locked for 15 min
                    identitySvc->>+jobs: add(Job.schedule(send_email, lockout notice))
                    jobs-->>-identitySvc: ok
                end
                identitySvc->>+uow: commit()
                uow-->>-identitySvc: committed
                Note over identitySvc: result = InvalidCredentials · same message for both cases
            else not user.canLogIn() · account suspended
                Note over identitySvc: result = AccountSuspended
            else valid
                identitySvc->>+limiter: reset(login_failures, email)
                limiter-->>-identitySvc: ok
                identitySvc->>+random: secretToken(32)
                random-->>-identitySvc: refresh secret
                identitySvc->>identitySvc: family = RefreshTokenFamily.start(user.id, TokenHash.of(secret), now, 7 days, client)
                identitySvc->>+families: save(family)
                families-->>-identitySvc: ok
                identitySvc->>+tokens: issueAccess(AccessClaims(userId, role, familyId), 15 min)
                tokens-->>-identitySvc: AccessToken
                identitySvc->>+uow: commit()
                uow->>+dispatcher: dispatch([UserLoggedIn], uow)
                dispatcher->>+enrollSvc: handle(UserLoggedIn, uow)
                Note over enrollSvc: Paused enrollment → resume with shifted deadlines (ref SEQ-38)
                enrollSvc-->>-dispatcher: done
                dispatcher-->>-uow: no further events
                uow-->>-identitySvc: committed
                Note over identitySvc: result = SessionTokens(access, refresh secret, role)
            end
            destroy uow
            identitySvc-xuow: «destroy» close()
        end
    end
    identitySvc-->>-authRouter: SessionTokens | RateLimited | AccountLocked | InvalidCredentials | AccountSuspended
    alt SessionTokens
        authRouter-->>proxy: 200 + Set-Cookie access, refresh (HttpOnly · Secure · SameSite=Lax) + CSRF token
    else RateLimited
        authRouter-->>proxy: 429 + Retry-After
    else AccountLocked
        authRouter-->>proxy: 423 + remaining lockout time
    else InvalidCredentials
        authRouter-->>proxy: 401 "Email or password is incorrect"
    else AccountSuspended
        authRouter-->>proxy: 403 + error-catalog message
    end
    deactivate authRouter
    proxy-->>-web: response
    web-->>-learner: role home (Learner dashboard · Admin console) | inline error

    Note over learner,publisher: ② Authenticated request · every route of every router (example: updateProfile)
    learner->>+web: save profile
    web->>+authRouter: PATCH /api/auth/me · cookies + X-CSRF-Token [HTTPS]
    authRouter->>+guard: authenticate(request)
    guard->>+tokens: verifyAccess(access cookie, now)
    tokens-->>-guard: AccessClaims | TokenExpired
    guard-->>-authRouter: AccessClaims
    authRouter->>+guard: requireCsrf(request, claims)
    guard-->>-authRouter: ok | CsrfMismatch
    authRouter->>+guard: throttle(claims)
    guard->>+limiter: hit(api_per_user, claims.userId, now)
    limiter-->>-guard: RateDecision
    guard-->>-authRouter: ok | RateLimited
    authRouter->>+guard: authorize(claims, permission of the route)
    alt role not permitted
        guard->>+adminSvc: recordSecurityEvent(forbidden_route, userId, route)
        adminSvc-->>-guard: recorded
        guard-->>authRouter: Forbidden
    else permitted
        guard-->>authRouter: ok
    end
    deactivate guard
    Note over authRouter: Forbidden → 403 · otherwise the route runs (IdentitySvc.updateProfile · other SEQ diagrams)
    authRouter-->>-web: 200 | 401 | 403 | 429
    web-->>-learner: result

    Note over learner,publisher: ③ Silent refresh · access JWT expired
    learner->>+web: any action
    web->>+authRouter: request with expired access JWT [HTTPS]
    authRouter->>+guard: authenticate(request)
    guard->>+tokens: verifyAccess(access cookie, now)
    tokens-->>-guard: TokenExpired
    guard-->>-authRouter: TokenExpired
    authRouter-->>-web: 401 TokenExpired
    web->>+authRouter: refresh(refresh cookie) · POST /api/auth/refresh + X-CSRF-Token [HTTPS]
    authRouter->>+identitySvc: refresh(secret)
    create participant uow2 as uow : UnitOfWork
    identitySvc--)uow2: «create» open()
    identitySvc->>+families: familyOf(TokenHash.of(secret))
    families-->>-identitySvc: RefreshTokenFamily [0..1]
    alt no family · token expired · family revoked
        Note over identitySvc: result = SessionExpired
    else token valid and unused
        identitySvc->>+random: secretToken(32)
        random-->>-identitySvc: next secret
        identitySvc->>identitySvc: family.rotate(presented, TokenHash.of(next), now, 7 days)
        identitySvc->>+families: save(family) · used mark + successor in the same family
        families-->>-identitySvc: ok
        identitySvc->>+tokens: issueAccess(claims, 15 min)
        tokens-->>-identitySvc: AccessToken
        identitySvc->>+uow2: commit()
        uow2-->>-identitySvc: committed
        Note over identitySvc: result = SessionTokens
    else token already used · rotate raises RefreshTokenReuse
        Note over identitySvc: rotate() has revoked the whole family (revokeAll)
        identitySvc->>+families: save(family)
        families-->>-identitySvc: ok
        identitySvc->>+uow2: commit()
        uow2-)publisher: publish(session.revoked → user:{id}) · post-commit (ref SEQ-05)
        uow2-->>-identitySvc: committed
        Note over identitySvc: result = SessionRevoked
    end
    destroy uow2
    identitySvc-xuow2: «destroy» close()
    identitySvc-->>-authRouter: SessionTokens | SessionExpired | SessionRevoked
    authRouter-->>-web: 200 + new cookies | 401 + clear cookies
    web-->>-learner: original request retried once | sign-in page

    Note over learner,publisher: ④ Logout
    learner->>+web: click Log out
    web->>+authRouter: logout(refresh cookie) · POST /api/auth/logout + X-CSRF-Token [HTTPS]
    authRouter->>+guard: requireCsrf(request, claims)
    guard-->>-authRouter: ok
    authRouter->>+identitySvc: logout(secret)
    create participant uow3 as uow : UnitOfWork
    identitySvc--)uow3: «create» open()
    identitySvc->>+families: familyOf(TokenHash.of(secret))
    families-->>-identitySvc: RefreshTokenFamily
    identitySvc->>identitySvc: family.revokeAll(now)
    identitySvc->>+families: save(family)
    families-->>-identitySvc: ok
    identitySvc->>+uow3: commit()
    uow3-)publisher: publish(session.revoked → user:{id}) · closes open sockets (ref SEQ-05)
    uow3-->>-identitySvc: committed
    destroy uow3
    identitySvc-xuow3: «destroy» close()
    identitySvc-->>-authRouter: done
    authRouter-->>-web: 204 + expire both cookies
    web-->>-learner: sign-in page
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Learner` (actor) | Learner (human actor, SDD_02) | — | — |
| `web : WebApp` | *external* to the backend class model: Next.js web application (SDD_01) | — | `frontend/` |
| `proxy : ReverseProxy` | *external* runtime: TLS reverse proxy (ADR-022); every HTTPS call passes it, drawn once in ① | — | Caddy / Nginx |
| `authRouter : AuthRouter` | `AuthRouter` «boundary» | CD-28a | `app/api/routers/auth.py` |
| `guard : RequestGuard` | `RequestGuard` «boundary» | CD-28a | `app/api/security.py` |
| `identitySvc : IdentitySvc` | `IdentitySvc` «service» (L1) | CD-26b | `app/services/identity.py` |
| `limiter : RateLimiter` | `RateLimiter` «interface» (realized by `RedisRateLimiter`) | CD-25a | `app/services/ports/rate_limit.py` |
| `users : UserRepository` | `UserRepository` «interface» (reached as `IdentityUnitOfWork.users`) | CD-10a | `app/repositories/` |
| `hasher : PasswordHasher` | `PasswordHasher` «interface» (realized by `Argon2idPasswordHasher`) | CD-25b | `app/services/ports/passwords.py` |
| `random : SecureRandom` | `SecureRandom` «interface» (realized by `OsSecureRandom`) | CD-25b | `app/services/ports/random.py` |
| `families : RefreshTokenRepository` | `RefreshTokenRepository` «interface» (`IdentityUnitOfWork.refreshTokens`) | CD-10b | `app/repositories/` |
| `tokens : TokenIssuer` | `TokenIssuer` «interface» (realized by `JwtTokenIssuer`) | CD-25b | `app/services/ports/tokens.py` |
| `jobs : JobScheduling` | `JobScheduling` «interface» (`IdentityUnitOfWork.jobs`) | CD-18a | `app/repositories/` |
| `dispatcher : DomainEventDispatcher` | `DomainEventDispatcher` «service» | CD-25c | `app/services/events/dispatcher.py` |
| `enrollSvc : EnrollSvc` | `EnrollSvc` «service» (L2), here as the registered `UserLoggedIn` handler | CD-26c | `app/services/handlers/enroll.py` |
| `adminSvc : AdminSvc` | `AdminSvc` «service» (L1) | CD-23b | `app/services/admin.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» (used by `PostCommitPublisher`, realized by `RedisEventPublisher`) | CD-25c | `app/services/ports/events.py` |
| `uow : UnitOfWork` (three instances, one per interaction) | `UnitOfWork` «interface», seen by IdentitySvc as `IdentityUnitOfWork`; realized by `SqlAlchemyUnitOfWork` | CD-25c, CD-26b | `app/repositories/uow.py` |

Operations used: `AuthRouter.login` / `updateProfile` / `refresh` / `logout`; `RequestGuard.authenticate` / `requireCsrf` / `throttle` / `authorize`; `IdentitySvc.login` / `refresh` / `logout`; `RateLimiter.hit` / `peek` / `reset` (I-57); `UserRepository.byEmail`; `PasswordHasher.verify`; `SecureRandom.secretToken`; `RefreshTokenRepository.familyOf` / `save`; `TokenIssuer.verifyAccess` / `issueAccess`; `JobScheduling.add`; `UnitOfWork.commit`; `DomainEventDispatcher.dispatch`; `EventHandler.handle`; `AdminSvc.recordSecurityEvent`; `EventPublisher.publish`. Domain operations drawn as self-calls or inside labels: `RefreshTokenFamily.start` / `rotate` / `revokeAll`, `TokenHash.of`, `Email.parse`, `User.canLogIn`, `Job.schedule`, `AccessClaims`. Not SDD_04 operations: `open()` / `close()` (Unit of Work creation and disposal by `UnitOfWorkFactory`), `DUMMY_HASH` (a private constant of IdentitySvc), the HTTP requests, status codes and cookies at the `api/` boundary.

**Walkthrough**

- **Steps 1–6 (entry and IP throttle):** the login request reaches `AuthRouter.login` through the reverse proxy. IdentitySvc first applies `login_per_ip` (more than 20 attempts per minute from one IP → `RateLimited`, NFR-17).
- **Steps 7–8 (account lock):** a locked account is refused before the password is checked. `peek(account_lock)` returns the remaining lockout time, which the response shows (UI-14).
- **Steps 9–13 (credentials):** a Unit of Work opens. The user is read by email and the password is verified with Argon2id (NFR-12). For an unknown email a dummy hash is verified, so the response time does not reveal which emails are registered.
- **Steps 14–21 (failure):** the failure is counted under `login_failures`. The 5th failure within 15 minutes sets `account_lock` for 15 minutes and inserts a `send_email` job with the lockout notice (FR-05, SI-07); the job commits with this transaction and the worker sends it (CD-18b). Both unknown email and wrong password give the same `InvalidCredentials`.
- **Suspended account:** a correct password on a suspended account gives `AccountSuspended` (FR-100). The check comes after the password, so it reveals nothing to someone without the password.
- **Steps 22–36 (session):** the failure counter is reset (I-57). A 32-byte refresh secret starts a new token family stored only as its SHA-256 hash, valid 7 days; a 15-minute access JWT carries user, role and family (NFR-13). On commit, `UserLoggedIn` is dispatched in the same transaction; EnrollSvc resumes a Paused enrollment with shifted deadlines (FR-69, SDD_02 R-03, ref SEQ-38).
- **Steps 37–45 (response):** the Unit of Work is closed (X). `AuthRouter` maps the result: 200 with `HttpOnly; Secure; SameSite=Lax` cookies and a CSRF token, or 429, 423, 401 or 403 with the error-catalog message (§5 of CD-28). The client opens the role's home (UI-07).
- **Steps 46–64 (every protected request, ②):** the guard verifies the access JWT, the CSRF token on state-changing requests and the per-user limit of 100 requests per minute, then checks the route's permission. A refused role is recorded as a security event and answered with 403 (FR-09, NFR-17). Otherwise the route's own service call runs (here `IdentitySvc.updateProfile`; drawn in other diagrams).
- **Steps 65–71 (expired access token, ③):** an expired JWT is answered with 401 `TokenExpired`, which makes the client call refresh once.
- **Steps 72–85 (rotation):** the family is found by the token hash. A valid, unused token is rotated: it is marked used and a successor is added to the same family, then a new access JWT is issued, all in one transaction.
- **Steps 86–90 (reuse):** a token that was already used means it was copied. `rotate()` revokes the whole family; it is saved and, after commit, `session.revoked` closes the user's open sockets through the `user:{id}` channel (SEQ-05). No family, an expired token or a revoked family gives `SessionExpired`.
- **Steps 91–94:** close, then 200 with new cookies (the original request is retried) or 401 with cleared cookies and the sign-in page.
- **Steps 95–112 (logout, ④):** after the CSRF check, the token's family is revoked and saved; after commit `session.revoked` closes open sockets, and the response expires both cookies (FR-03, FR-04).

**Design notes**

- Rate-limit and lockout state lives in Redis behind `RateLimiter` with TTLs. It is transient, which matches SDD_01 (Redis holds no durable state); losing Redis only resets the windows.
- Lockout returns HTTP 423 (team decision 2026-11-15) so the client can show the remaining time; the text comes from the error catalog (NFR-22).
- The access JWT is stateless. After logout it stays valid for at most 15 minutes, but its cookie is already cleared and every socket is closed, which is within NFR-13.
- Lock order (ADR-033, CD-26 §2.7 rows 6–7): login inserts a new family (no lock), then the `UserLoggedIn` handler locks the enrollment (40) and its jobs (100); refresh and logout lock only the family (30).

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| Email/password login, logout revokes refresh token | FR-03, UI-14 | — |
| Session cookies, rotation, family revocation, CSRF | FR-04, NFR-13 | ADR-022 (single origin) |
| Account lockout + email, per-IP limit | FR-05, NFR-17, SI-07 | I-57 |
| Password hashing, no secrets in logs | NFR-12 | — |
| RBAC on every request, 403 + security event | FR-09, UI-07 | CD-28 R-2 |
| Suspended accounts cannot log in | FR-100 | — |
| Resume after login | FR-69 (SDD_02 R-03) | ADR-004, index §3.2 (`UserLoggedIn`) |
| Socket closure on revocation | FR-03, NFR-13 | ADR-020 |
| Classes, Unit of Work, post-commit publication | — | ADR-031, ADR-032, ADR-033 (CD-10a/b, CD-18a, CD-23b, CD-25a – c, CD-26b/c, CD-28a) |

---

### SEQ-13: Enroll & Initialize Workspace

**Scope:** catalog browsing and the enrollment transaction that creates everything an enrollment needs before onboarding.

> **rev. 2 (2026-11-20, UML 2.5 refactor; for team review):** the REST API is `enrollmentRouter : EnrollmentRouter` (CD-28a). The catalog read is `EnrollSvc.catalog` → `ContentCatalog.catalog` (I-58). The user-row lock is `uow.lock(LockSet)` at rank 20 (ADR-033). The verified-email and limit checks are `EnrollmentFactory.create` with `EnrollmentEligibility`, fed with `IdentitySvc.learnerStatus` (I-55, I-60); the roster is `SquadComposition` inside the factory. Repository, backlog and channel creation are the `EnrollmentCreated` handlers of SnapshotSvc, KanbanSvc and ChatSvc in the same transaction (I-27), instead of direct calls. Rev. 1's "create empty Decision Log" is dropped: the Decision Log is an append-only log with no header row (CD-12a), so nothing exists to create; its first entry is written by Sprint 1 planning (SEQ-18). The published version is loaded before eligibility is evaluated; the outcomes and status codes are unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant enrollmentRouter as enrollmentRouter : EnrollmentRouter
    participant enrollSvc as enrollSvc : EnrollSvc
    participant catalog as catalog : ContentCatalog
    participant identitySvc as identitySvc : IdentitySvc
    participant enrollments as enrollments : EnrollmentRepository
    participant dispatcher as dispatcher : DomainEventDispatcher
    participant snapshotSvc as snapshotSvc : SnapshotSvc
    participant kanbanSvc as kanbanSvc : KanbanSvc
    participant chatSvc as chatSvc : ChatSvc

    Note over learner,chatSvc: ① Browse the catalog · every route passes RequestGuard first (ref SEQ-08 ②)
    learner->>+web: open catalog · set filters and search text
    web->>+enrollmentRouter: catalog(filter) · GET /api/simulations?track&difficulty&domain&q [HTTPS]
    enrollmentRouter->>+enrollSvc: catalog(filter)
    enrollSvc->>+catalog: catalog(filter)
    catalog-->>-enrollSvc: list of CatalogEntry · latest published version of each simulation
    enrollSvc-->>-enrollmentRouter: list of CatalogEntry
    enrollmentRouter-->>-web: 200 cards · title, domain, tracks, difficulty, sprints, languages
    web-->>-learner: catalog cards
    learner->>+web: choose simulation and track
    web->>web: confirmation dialog · track languages and tools, enrollment rules, track is permanent
    web-->>-learner: dialog

    Note over learner,chatSvc: ② Enroll · one transaction
    learner->>+web: confirm enrollment
    web->>+enrollmentRouter: enroll(body = simulationId, track) · POST /api/enrollments + X-CSRF-Token [HTTPS]
    enrollmentRouter->>+enrollSvc: enroll(claims.userId, simulationId, track)
    create participant uow as uow : UnitOfWork
    enrollSvc--)uow: «create» open()
    enrollSvc->>+uow: lock(LockSet.of([User(learnerId)])) · rank 20
    uow-->>-enrollSvc: locked · serializes concurrent enrollments of this learner
    enrollSvc->>+identitySvc: learnerStatus(learnerId)
    identitySvc-->>-enrollSvc: LearnerStatus(verified, accountStatus)
    enrollSvc->>+enrollments: activeForLearner(learnerId)
    enrollments-->>-enrollSvc: list of Enrollment · onboarding, active or paused
    enrollSvc->>+catalog: currentPublished(simulationId)
    catalog-->>-enrollSvc: SimulationVersion | NotFound
    enrollSvc->>enrollSvc: EnrollmentFactory.create(status, version, track, active, now) · EnrollmentEligibility + SquadComposition
    alt NotFound · simulation not published or track not offered
        enrollSvc->>+uow: rollback()
        uow-->>-enrollSvc: rolled back
        Note over enrollSvc: result = NotFound
    else EmailNotVerified
        enrollSvc->>+uow: rollback()
        uow-->>-enrollSvc: rolled back
        Note over enrollSvc: result = EmailNotVerified
    else EnrollmentLimit · already active in this simulation, or 2 active
        enrollSvc->>+uow: rollback()
        uow-->>-enrollSvc: rolled back
        Note over enrollSvc: result = EnrollmentLimit(rule)
    else enrollment created · status onboarding, pinned versionId, permanent track, squad of 7..8
        enrollSvc->>+enrollments: add(enrollment)
        enrollments-->>-enrollSvc: ok
        enrollSvc->>+uow: commit()
        uow->>+dispatcher: dispatch([EnrollmentCreated], uow)
        dispatcher->>+snapshotSvc: handle(EnrollmentCreated, uow)
        snapshotSvc-->>-dispatcher: codebase + main r0 → the version's starter blobs
        dispatcher->>+kanbanSvc: handle(EnrollmentCreated, uow)
        kanbanSvc-->>-dispatcher: sprints + Sprint 1 learner, peer and Buffer tickets in Backlog
        dispatcher->>+chatSvc: handle(EnrollmentCreated, uow)
        chatSvc-->>-dispatcher: channels #35;general, #35;dev-team, #35;qa-testing, #35;mentor + DM threads
        dispatcher-->>-uow: no further events
        uow-->>-enrollSvc: committed
        Note over enrollSvc: result = EnrollmentId
    end
    destroy uow
    enrollSvc-xuow: «destroy» close()
    enrollSvc-->>-enrollmentRouter: EnrollmentId | NotFound | EmailNotVerified | EnrollmentLimit
    enrollmentRouter-->>-web: 201 Created | 404 | 403 "verify your email to enroll" | 409 + rule that was hit
    web-->>-learner: Genesis onboarding stepper (ref SEQ-14) | inline error
    Note over enrollSvc,chatSvc: No job is inserted yet · the simulation clock starts when onboarding completes (SEQ-14)
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Learner` (actor) | Learner (human actor, SDD_02) | — | — |
| `web : WebApp` | *external*: Next.js web application (SDD_01) | — | `frontend/` |
| `enrollmentRouter : EnrollmentRouter` | `EnrollmentRouter` «boundary» | CD-28a | `app/api/routers/enrollment.py` |
| `enrollSvc : EnrollSvc` | `EnrollSvc` «service» (L2) | CD-26c | `app/services/enroll.py` |
| `catalog : ContentCatalog` | `ContentCatalog` «interface», read port (realized by `SqlAlchemyContentCatalog`) | CD-11a | `app/repositories/` |
| `identitySvc : IdentitySvc` | `IdentitySvc` «service» (L1) | CD-26b | `app/services/identity.py` |
| `enrollments : EnrollmentRepository` | `EnrollmentRepository` «interface» (`EnrollUnitOfWork.enrollments`) | CD-12a | `app/repositories/` |
| `dispatcher : DomainEventDispatcher` | `DomainEventDispatcher` «service» | CD-25c | `app/services/events/dispatcher.py` |
| `snapshotSvc : SnapshotSvc` | `SnapshotSvc` «service» (L3), as `EnrollmentCreated` handler | CD-26c | `app/services/handlers/snapshot.py` |
| `kanbanSvc : KanbanSvc` | `KanbanSvc` «service» (L3), as `EnrollmentCreated` handler | CD-26c | `app/services/handlers/kanban.py` |
| `chatSvc : ChatSvc` | `ChatSvc` «service» (L3), as `EnrollmentCreated` handler | CD-26c | `app/services/handlers/chat.py` |
| `uow : UnitOfWork` | `UnitOfWork` «interface», seen as `EnrollUnitOfWork`; handlers join it (I-55) | CD-25c, CD-26c | `app/repositories/uow.py` |

Operations used: `EnrollmentRouter.catalog` / `enroll`; `EnrollSvc.catalog` (I-58) / `enroll`; `ContentCatalog.catalog` / `currentPublished`; `UnitOfWork.lock` / `rollback` / `commit`; `LockSet.of`; `IdentitySvc.learnerStatus`; `EnrollmentRepository.activeForLearner` / `add`; `DomainEventDispatcher.dispatch`; `EventHandler.handle`. Domain operations in labels: `EnrollmentFactory.create` (uses `EnrollmentEligibility.check` and `SquadComposition.compose`). Not SDD_04 operations: `open()` / `close()`, the client's own dialog (self-call of `web`), HTTP status codes.

**Walkthrough**

- **Steps 1–8 (catalog):** filters and search return the latest published version of each simulation as cards (FR-12, UI-17). The runtime never reads a draft (`ContentCatalog`, ADR-018).
- **Steps 9–11 (confirmation):** choosing a track opens the dialog with the track's languages and tools, the enrollment limits and the fact that the track is permanent (UI-18).
- **Steps 12–17 (transaction start):** the router passes the learner id from the access token (CD-28 R-3). The Unit of Work opens and locks the learner's user row first (rank 20), so two simultaneous enrollment requests of the same learner are serialized and the FR-14 limits cannot be beaten by a race.
- **Steps 18–24 (reads and rules):** the learner's status comes from IdentitySvc (EnrollSvc cannot read users itself, I-55), the active enrollments and the current published version are read, then `EnrollmentFactory.create` applies the rules: unverified email (FR-02, UI-13), a second active enrollment in this simulation or a third overall (FR-14), a track the version does not offer.
- **Steps 25–30 (refusals):** any refusal rolls back; nothing was written.
- **Steps 31–42 (creation):** the new enrollment (status Onboarding, pinned version FR-101, permanent track, squad of the six roles plus the complementary-track peer, FR-13, FR-53) is added. On commit `EnrollmentCreated` is dispatched in the same transaction (I-27): SnapshotSvc creates the codebase with `main` r0 pointing at the version's starter blobs (FR-36, ADR-005); KanbanSvc creates the sprints and copies the Sprint 1 learner, peer and Buffer tickets into the Backlog (FR-25); ChatSvc creates the channels and DM threads (FR-51).
- **Steps 43–46:** the Unit of Work is closed; 201 Created and the stepper opens (ref SEQ-14), or 404, 403 or 409 with the rule that was hit.

**Design notes**

- `main` r0 references the version's immutable starter blobs instead of copying them. A published version never changes (ADR-018), so the first new blob is written at the first merge or event patch.
- Tickets stay in Backlog. Moving them to To Do is Sprint Planning (T1), after onboarding.
- No job is inserted. The simulation clock starts only when onboarding completes (SEQ-14).
- Lock order (CD-26 §2.7 row 8): only the user row (20) is locked; everything else is an insert.

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| Catalog of published simulations | FR-12, UI-17 | ADR-018, I-58 |
| Verified-email gate | FR-02, UI-13 | I-55, I-60 |
| Enrollment limits, permanent track | FR-14, UI-18 | — |
| Pinned version, repository `main`, backlog, channels, roster | FR-13, FR-36, FR-51, FR-53, FR-101 | ADR-005, ADR-017, ADR-018, I-27 |
| Buffer task present in each sprint | FR-25 | — |
| Decision Log available from the first entry | FR-56 | ADR-011 |
| Classes, Unit of Work, event dispatch | — | ADR-031, ADR-032, ADR-033 (CD-11a, CD-12a/b, CD-25c, CD-26b/c, CD-28a) |

---

### SEQ-14: Genesis Onboarding & Workspace Unlock

**Scope:** the workspace gate, the six read-only Genesis stages, the shift-window confirmation and the transaction that activates the enrollment and starts its clock.

> **rev. 2 (2026-11-20, UML 2.5 refactor; for team review):** the REST API is `workspaceRouter : WorkspaceRouter` (gate) and `enrollmentRouter : EnrollmentRouter` (CD-28). `assert_unlocked`, `get_onboarding` and `get_stage` are the I-58 queries `EnrollSvc.access`, `onboarding` and `genesisArtifact` (the artifact read is `ObjectStore.get`). A stage confirmation is `EnrollSvc.confirmGenesisStage` under the enrollment lock. The shift-window validation is the `ShiftWindow` value object built by the router (CD-28 R-4), with the same rules as rev. 1's `ClockSvc.validate_shift`. In the activation, the locks are taken user (20) → enrollment (40) as CD-26 finding F-8 requires; the shift window is saved through `ClockSvc.changeShiftWindow` (I-28); `Enrollment.activate` sets the clock origin; and EnrollSvc inserts the jobs through `JobScheduling` with times from ClockSvc (CD-12 §1.4, I-59), where rev. 1 drew ClockSvc writing them. Behaviour is unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant workspaceRouter as workspaceRouter : WorkspaceRouter
    participant enrollmentRouter as enrollmentRouter : EnrollmentRouter
    participant enrollSvc as enrollSvc : EnrollSvc
    participant enrollments as enrollments : EnrollmentRepository
    participant catalog as catalog : ContentCatalog
    participant objects as objects : ObjectStore
    participant clockSvc as clockSvc : ClockSvc
    participant jobs as jobs : JobScheduling

    Note over learner,jobs: ① Workspace gate · every route passes RequestGuard first (ref SEQ-08 ②)
    opt learner opens a workspace route before finishing onboarding
        learner->>+web: open workspace URL
        web->>+workspaceRouter: workspace(enrollmentId) · GET /api/enrollments/{id}/workspace [HTTPS]
        workspaceRouter->>+enrollSvc: access(claims.userId, enrollmentId)
        enrollSvc->>+enrollments: get(enrollmentId)
        enrollments-->>-enrollSvc: Enrollment
        enrollSvc-->>-workspaceRouter: EnrollmentAccess(status onboarding, workspaceUnlocked = false) | NotFound
        workspaceRouter-->>-web: 403 WorkspaceLocked | 404
        web-->>-learner: redirect to the onboarding stepper
    end

    Note over learner,jobs: ② Stepper
    learner->>+web: open onboarding
    web->>+enrollmentRouter: onboarding(enrollmentId) · GET /api/enrollments/{id}/onboarding [HTTPS]
    enrollmentRouter->>+enrollSvc: onboarding(claims.userId, enrollmentId)
    enrollSvc->>+enrollments: get(enrollmentId)
    enrollments-->>-enrollSvc: Enrollment · confirmations so far
    enrollSvc->>+catalog: version(enrollment.versionId)
    catalog-->>-enrollSvc: SimulationVersion · 6 Genesis artifacts of the pinned version
    enrollSvc-->>-enrollmentRouter: OnboardingView · stages, states, next stage to confirm
    enrollmentRouter-->>-web: 200
    web-->>-learner: stepper at the next unconfirmed stage

    Note over learner,jobs: ③ Six read-only stages in order · Vision, BPMN, SRS snippet, PM plan, PO backlog, SM Sprint 1
    loop stages 1 to 6
        learner->>+web: open stage n
        web->>+enrollmentRouter: genesisStage(enrollmentId, n) [HTTPS]
        enrollmentRouter->>+enrollSvc: genesisArtifact(claims.userId, enrollmentId, n)
        enrollSvc->>+objects: get(artifact.contentKey) · stage 2 also textAlternativeKey
        objects-->>-enrollSvc: bytes · stage 2 = BPMN SVG + text alternative
        enrollSvc-->>-enrollmentRouter: GenesisArtifactView
        enrollmentRouter-->>-web: 200 read-only content
        web-->>-learner: artifact · Confirm and Continue enabled after scrolling to the end
        learner->>+web: Confirm and Continue
        web->>+enrollmentRouter: confirmStage(enrollmentId, n) · POST + X-CSRF-Token [HTTPS]
        enrollmentRouter->>+enrollSvc: access(claims.userId, enrollmentId)
        enrollSvc-->>-enrollmentRouter: EnrollmentAccess | NotFound
        enrollmentRouter->>+enrollSvc: confirmGenesisStage(enrollmentId, n)
        create participant uow as uow : UnitOfWork
        enrollSvc--)uow: «create» open()
        enrollSvc->>+enrollments: getForUpdate(enrollmentId) · rank 40
        enrollments-->>-enrollSvc: Enrollment
        enrollSvc->>enrollSvc: enrollment.confirmGenesisStage(n, now)
        alt StageOutOfOrder · n is not the next unconfirmed stage
            enrollSvc->>+uow: rollback()
            uow-->>-enrollSvc: rolled back
        else next stage
            enrollSvc->>+enrollments: save(enrollment) · inserts the GenesisConfirmation
            enrollments-->>-enrollSvc: ok
            enrollSvc->>+uow: commit()
            uow-->>-enrollSvc: committed
        end
        destroy uow
        enrollSvc-xuow: «destroy» close()
        enrollSvc-->>-enrollmentRouter: OnboardingView | StageOutOfOrder
        enrollmentRouter-->>-web: 200 next stage unlocked | 409
        web-->>-learner: next stage | stepper unchanged
    end

    Note over learner,jobs: ④ Shift window and activation · one transaction
    learner->>+web: final step · timezone, shift start, workweek
    web->>+enrollmentRouter: completeOnboarding(enrollmentId, body) · POST /api/enrollments/{id}/onboarding/complete [HTTPS]
    enrollmentRouter->>enrollmentRouter: ShiftWindow(timezone, shiftStart, workdays) · IANA zone exists, 8-hour window, at least 4 workdays
    alt InvalidShiftWindow
        enrollmentRouter-->>web: 422 + field errors
    else valid value object
        enrollmentRouter->>+enrollSvc: access(claims.userId, enrollmentId)
        enrollSvc-->>-enrollmentRouter: EnrollmentAccess | NotFound
        enrollmentRouter->>+enrollSvc: completeOnboarding(enrollmentId, window)
        create participant uow2 as uow : UnitOfWork
        enrollSvc--)uow2: «create» open()
        enrollSvc->>+uow2: lock(LockSet.of([User(learnerId), Enrollment(enrollmentId)])) · ranks 20 → 40
        uow2-->>-enrollSvc: locked
        enrollSvc->>+enrollments: getForUpdate(enrollmentId)
        enrollments-->>-enrollSvc: Enrollment
        enrollSvc->>enrollSvc: enrollment.isGenesisComplete()
        alt fewer than 6 stages confirmed
            enrollSvc->>+uow2: rollback()
            uow2-->>-enrollSvc: rolled back
        else all 6 confirmed
            enrollSvc->>+clockSvc: changeShiftWindow(learnerId, window)
            clockSvc-->>-enrollSvc: ShiftWindowVersion · first version, effective immediately
            enrollSvc->>enrollSvc: enrollment.activate(now) · status active, clockOrigin = now
            enrollSvc->>+enrollments: save(enrollment)
            enrollments-->>-enrollSvc: ok
            enrollSvc->>+clockSvc: shiftState(enrollmentId)
            clockSvc-->>-enrollSvc: ShiftState · on shift now or not
            enrollSvc->>+clockSvc: nextShiftStart(enrollmentId)
            clockSvc-->>-enrollSvc: WallInstant
            enrollSvc->>+clockSvc: dueAfter(enrollmentId, 24 business h)
            clockSvc-->>-enrollSvc: DueTime(businessDue, dueAt)
            enrollSvc->>+jobs: add(Job.schedule(sprint_planning, now if on shift else next shift start)) (ref SEQ-18)
            jobs-->>-enrollSvc: ok
            enrollSvc->>+jobs: add(Job.schedule(inactivity_check, business_offset, DueTime)) · 3 × 8-hour shift (ref SEQ-37)
            jobs-->>-enrollSvc: ok
            opt daily standups enabled «S»
                enrollSvc->>+jobs: add(Job.schedule(standup_prompt, shift_anchored next shift start))
                jobs-->>-enrollSvc: ok
            end
            enrollSvc->>+uow2: commit()
            uow2-->>-enrollSvc: committed · EnrollmentActivated has no handler
        end
        destroy uow2
        enrollSvc-xuow2: «destroy» close()
        enrollSvc-->>-enrollmentRouter: EnrollmentView(active) | OnboardingIncomplete
        enrollmentRouter-->>web: 200 workspace unlocked | 409
    end
    deactivate enrollmentRouter
    web-->>-learner: open workspace · connect WebSocket (ref SEQ-05) | errors inline
    Note over web,jobs: No event job here · events never fire in Sprint 1 (FR-72). Genesis artifacts stay readable in Project Docs (FR-18).
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Learner` (actor) | Learner (human actor, SDD_02) | — | — |
| `web : WebApp` | *external*: Next.js web application (SDD_01) | — | `frontend/` |
| `workspaceRouter : WorkspaceRouter` | `WorkspaceRouter` «boundary» | CD-28b | `app/api/routers/workspace.py` |
| `enrollmentRouter : EnrollmentRouter` | `EnrollmentRouter` «boundary» | CD-28a | `app/api/routers/enrollment.py` |
| `enrollSvc : EnrollSvc` | `EnrollSvc` «service» (L2) | CD-26c | `app/services/enroll.py` |
| `enrollments : EnrollmentRepository` | `EnrollmentRepository` «interface» (`EnrollUnitOfWork.enrollments`) | CD-12a | `app/repositories/` |
| `catalog : ContentCatalog` | `ContentCatalog` «interface», read port | CD-11a | `app/repositories/` |
| `objects : ObjectStore` | `ObjectStore` «interface» (realized by `S3ObjectStore`); EnrollSvc dependency added by I-58 | CD-25a | `app/services/ports/object_store.py` |
| `clockSvc : ClockSvc` | `ClockSvc` «service» (L0) | CD-26b | `app/services/clock.py` |
| `jobs : JobScheduling` | `JobScheduling` «interface» (`EnrollUnitOfWork.jobs`) | CD-18a | `app/repositories/` |
| `uow : UnitOfWork` (two instances: stage confirmation, activation) | `UnitOfWork` «interface», seen as `EnrollUnitOfWork`; ClockSvc joins it (I-55) | CD-25c, CD-26c | `app/repositories/uow.py` |

Operations used: `WorkspaceRouter.workspace`; `EnrollmentRouter.onboarding` / `genesisStage` / `confirmStage` / `completeOnboarding`; `EnrollSvc.access` / `onboarding` / `genesisArtifact` (I-58) / `confirmGenesisStage` / `completeOnboarding`; `EnrollmentRepository.get` / `getForUpdate` / `save`; `ContentCatalog.version`; `ObjectStore.get`; `UnitOfWork.lock` / `rollback` / `commit`; `LockSet.of`; `ClockSvc.changeShiftWindow` / `shiftState` / `nextShiftStart` / `dueAfter`; `JobScheduling.add`. Domain operations drawn as self-calls or in labels: `Enrollment.confirmGenesisStage` / `isGenesisComplete` / `activate`, `ShiftWindow` construction, `Job.schedule`. Not SDD_04 operations: `open()` / `close()`, HTTP status codes and the client's redirect.

**Walkthrough**

- **Steps 1–8 (gate, ①):** any workspace route on an enrollment that is still Onboarding gets 403 `WorkspaceLocked` and the client redirects to the stepper (FR-17). Another learner's enrollment gets 404 (CD-28 R-3).
- **Steps 9–18 (stepper, ②):** the six stages come from the pinned version with the learner's confirmations so far, so onboarding resumes where it stopped.
- **Steps 19–26 (stage content):** each artifact is read from object storage and served read-only; stage 2 is the pre-rendered BPMN SVG with its text alternative (FR-16, UI-20, NFR-21, ADR-015). The client enables "Confirm & Continue" only after the learner scrolls to the end (UI-19).
- **Steps 27–45 (confirmation):** after the ownership check, the enrollment is locked (rank 40) and `confirmGenesisStage` accepts only the next unconfirmed stage, so a stage cannot be skipped with a crafted request (409 `StageOutOfOrder`). The confirmation is saved with its timestamp.
- **Steps 46–49 (shift window, ④):** the router builds the `ShiftWindow` value object from the IANA timezone, the shift start and the workweek; an unknown zone or fewer than 4 workdays is a 422 with inline errors before any service runs (FR-19, UI-15).
- **Steps 50–60 (activation start):** the user row and the enrollment are locked in rank order (20 → 40, F-8), and all six stages are re-checked; if one is missing the transaction rolls back (409 `OnboardingIncomplete`).
- **Steps 61–65 (window and status):** ClockSvc stores the first shift-window version, effective immediately (I-28; the first setting is not a change). `activate` sets the enrollment Active and the business-clock origin (FR-64).
- **Steps 66–79 (first jobs):** with ClockSvc's answers EnrollSvc inserts Sprint 1 planning (now if the learner is on shift, else at the next shift start, because the Scrum Master is shift-bound; ref SEQ-18), the inactivity check after 3 × 8 business hours (FR-69, ref SEQ-37) and, when standups are enabled, the first daily standup prompt «S» (FR-31, I-59). One commit; `EnrollmentActivated` has no handler.
- **Steps 80–83:** the Unit of Work is closed, the workspace unlocks and the client opens its WebSocket session (SEQ-05). Genesis artifacts stay available in "Project Docs" (FR-18, UI-21).

**Design notes**

- The first shift-window setting takes effect immediately (team decision 2026-11-15). FR-19's "next business day" and "one change per 7 days" rules apply to later changes from Settings (SEQ-11, deferred).
- No operational-event jobs are inserted, because events never fire in Sprint 1 (FR-72); they are scheduled when a later sprint starts.
- `shiftState`, `nextShiftStart` and `dueAfter` are called after `save(enrollment)` inside the same Unit of Work, so ClockSvc reads the new clock origin.
- Lock order (CD-26 §2.7 row 9): user 20 → enrollment 40 → job inserts; stage confirmation locks the enrollment only (40).

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| Workspace lock until onboarding is complete | FR-17 | CD-28 R-3, I-58 |
| Six sequential read-only stages, BPMN SVG + text | FR-16, UI-19, UI-20, NFR-21 | ADR-015 |
| Shift-window confirmation and validation | FR-19, UI-15 | ADR-004, ADR-030, I-28 |
| Enrollment Onboarding → Active | §2.1.3 state diagram | CD-12a `EnrollmentLifecycle` |
| Clock start and first jobs | FR-29, FR-31 [S], FR-64, FR-68, FR-69 | ADR-012, ADR-021, ADR-023, ADR-028, I-59 |
| No events in Sprint 1 | FR-72 | ADR-013 |
| Reference access after onboarding | FR-18 [S], UI-21 | — |
| Classes, Unit of Work, lock order | — | ADR-031, ADR-032, ADR-033 (CD-11a, CD-12a, CD-18a, CD-25a/c, CD-26b/c, CD-28a/b; F-8) |

---

## Validation (Phase 1–2, rev. 2)

| Check | SEQ-08 | SEQ-13 | SEQ-14 |
|---|---|---|---|
| mermaid-cli 11.16.0 render | OK | OK | OK |
| Messages (`autonumber` steps) | 112 | 46 | 83 |
| D-10: activation bars at nesting level 0 in the rendered SVG | all | all | all |
| D-11: ephemeral objects with «create» and «destroy» X | 3 × `uow` | 1 × `uow` | 2 × `uow` |
| D-9: every lifeline an SDD_04 / CD-28 class or marked external | 18 + 3 | 11 + 1 | 10 + 2 |
| Every operation in a message exists in SDD_04, CD-28 or I-57 – I-60 | yes | yes | yes |
