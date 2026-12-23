# WorkSim — SDD §2c: Detailed Use Case Specifications — Part 1 (Packages A – D · UC-01 – UC-28)

> **Milestone:** Weeks 11–12 — Detailed Design · **Part 1 of 3** · **Status:** approved and **locked** 2026-11-22 (DN-1 – DN-12 confirmed; Q-1 option (b) applied as SRS rev. h; DN-6 realised as I-83 – I-85). **Traceability sync 2026-12-21:** the design-element rows of UC-01, UC-03, UC-13, UC-14 and UC-22 name the CD-28 Batch A operations (I-86 – I-93, confirmed); one wording change follows Q-A3: UC-13 step 8 (a Withdrawn enrollment leaves the dashboard list instead of being listed as Withdrawn). No other flow, pre-condition or post-condition changed.
> **Baseline:** `WorkSim_SRS_v1.1.md` (rev. h) · `ARCHITECTURE.md` (ADR-001 – ADR-033) · `SDD_02_Master_Use_Case.md` (rev. 5, locked; use case IDs, names, priorities, actors and «include» / «extend» relationships are taken from it unchanged) · `SDD_02a_Master_Scenario.md` · `SDD_03_Sequence_Diagrams.md` + part files (28 Core diagrams, UML 2.5, locked 2026-11-21) · `SDD_04_Class_Diagram.md` + CD-28 (442 classes; amendments I-57 – I-85 confirmed)
> **Parts:** Part 1 (this file): Packages A, B, C, D · UC-01 – UC-28 · Part 2 `claude/SDD_02c_Detailed_Use_Cases_Part2.md`: Packages E, F, G · UC-29 – UC-42 (pending) · Part 3 `claude/SDD_02c_Detailed_Use_Cases_Part3.md`: Packages H, I, J · UC-43 – UC-55 (pending)

---

## 1. Purpose and Scope

This document turns each use case of the locked master use case model (SDD_02) into a fully dressed specification for detailed design, implementation and acceptance testing. Part 1 covers all 28 use cases of Packages A – D:

| Package | Use cases | Must | Should | Could |
|---|---|---|---|---|
| A · Account & Access | UC-01 – UC-08 | 7 | 1 (UC-03) | — |
| B · Enrollment & Onboarding | UC-09 – UC-13 | 3 | 2 (UC-12, UC-13) | — |
| C · Sprint & Kanban | UC-14 – UC-24 | 9 | 1 (UC-18) | 1 (UC-24) |
| D · Code Workspace | UC-25 – UC-28 | 4 | — | — |
| **Total** | **28** | **23** | **4** | **1** |

No requirement, ADR, schema or class is changed by this part. Points that the SRS and the locked design leave open are listed in §8 for team confirmation; none of them is applied.

## 2. Specification Conventions (DU-1 – DU-10)

| # | Convention |
|---|---|
| DU-1 | **Template.** Every use case has the nine fields requested by the team: (1) ID & Name, (2) Package & Priority, (3) Primary Actor, (4) Secondary Actors, (5) Pre-conditions, (6) Post-conditions, (7) Main Success Scenario, (8) Alternative Flows & Exceptions, (9) Requirements & Design Traceability. Two informative rows are added to the header table: **Trigger** and **Relationships** (SDD_02 §4). |
| DU-2 | **Actors** follow SDD_02 M-2 – M-7. The Scheduler «timer» initiates every time-triggered use case. AI agents are «system» secondary actors; they never initiate a use case and act only through their tool allow-lists (FR-58). An extension or included use case inherits the primary actor of its base (M-7). "The system" means the WorkSim platform. |
| DU-3 | **Steps** state observable behaviour first. Where it helps implementation, the realizing design element is given in brackets, e.g. `[EnrollSvc.enroll]`, using the locked class names (SDD_04, CD-28). The bracket is traceability, not an extra step. |
| DU-4 | **Post-conditions** are the success guarantee. The **minimal guarantee** of every use case is the same and is not repeated: a command that fails changes nothing, because each command runs in one Unit of Work and rolls back on any failure (ADR-031, ADR-033); every refusal is shown with an error-catalog message (NFR-22, UI-58). |
| DU-5 | **Alternative flows and exceptions** are labelled **A1, A2, …** per use case, each with the step where it branches, the condition, the system's behaviour and where the flow continues ("resume at step n" or "use case ends"). *[Alt]* marks a valid alternative path; *[Exc]* marks an error or refusal. |
| DU-6 | **Status codes** are those of the CD-28 `ErrorMapper` (CD-28 §5): 401, 403, 404, 409, 413, 422, 423, 429, 500. |
| DU-7 | **Time** is business time on the enrollment's simulation clock unless wall-clock time is stated (ADR-028). "On shift" means inside the learner's shift window on a workweek day while the enrollment is not Paused (FR-64, FR-65). |
| DU-8 | **Jobs.** A step performed by the Scheduler is one durable job row: leased, idempotent, retried with backoff and replayed after a restart (FR-68, NFR-08, ADR-012, ADR-021, ADR-023). Whether a job kind is suspended while the enrollment is Paused follows the handler catalogue (CD-18b). |
| DU-9 | **Sequence traceability** names the locked Core diagram (e.g. "SEQ-16 (Core)"), an Extended diagram whose ID the SDD_03 index reserves for Detailed Design (e.g. "SEQ-07 (Extended, deferred)"), or "none". |
| DU-10 | **Common exceptions CX-1 – CX-7** (§3) apply to every step that sends a request to the server. They are referenced, not repeated. |

## 3. Common Exceptions (CX-1 – CX-7)

Every protected route passes `RequestGuard` (`authenticate`, `requireCsrf`, `authorize`, `throttle`) before its own work (CD-28 R-2, SEQ-08 ②).

| # | Condition | System behaviour | Outcome |
|---|---|---|---|
| CX-1 | Access token expired | 401 `TokenExpired`; the client calls refresh once and retries the request (SEQ-08 ③). If the refresh fails (expired, revoked or reused token) the cookies are cleared and the sign-in page opens. | Request completes, or use case ends with no change. |
| CX-2 | CSRF token missing or wrong on a state-changing request | 403 `CsrfMismatch`. | Use case ends with no change. |
| CX-3 | Role not permitted for the route | 403 `Forbidden`; a security event is recorded (FR-09). | Use case ends with no change. |
| CX-4 | More than 100 requests per minute from the user | 429 with `Retry-After` (NFR-17). | The client may retry after the delay. |
| CX-5 | The id names another learner's resource, or no resource | 404 `NotFound`; the same answer in both cases, so ids cannot be probed (CD-28 R-3). | Use case ends with no change. |
| CX-6 | Unexpected server error | 500 with a correlation id only; the error is logged (NFR-26); the transaction rolls back. | Use case ends with no change; the user may retry. |
| CX-7 | WebSocket connection lost | "Reconnecting…" banner, sending disabled; after reconnection missed events are replayed without duplicates (FR-63, UI-44, SEQ-05). | Live views resume. |

---

## 4. Package A — Account & Access

### UC-01: Register & Verify Account

| Field | Value |
|---|---|
| **ID & Name** | UC-01: Register & Verify Account |
| **Package & Priority** | Package A · Account & Access · Must Have [M] |
| **Primary Actor** | Learner (unregistered visitor) |
| **Secondary Actors** | Email Service (SMTP) |
| **Trigger** | The visitor selects "Create account" on the sign-in screen (SCR-01). |
| **Relationships** | None. Federated registration is UC-03 (A7). |

**Pre-conditions**
1. The visitor is not signed in and uses a supported desktop browser (A-2).
2. The email address is not registered to any WorkSim account.
3. The transactional email provider is configured (SI-07). If it is unavailable, delivery is retried (A6).

**Post-conditions**
1. A user account exists with role Learner, status active and `email_verified = false`.
2. The password is stored only as an Argon2id hash; no password or token is logged (NFR-12).
3. A single-use verification token valid for 24 hours exists, stored only as its hash, and a verification email has been sent through a `send_email` job.
4. After verification: `email_verified = true`, the token is consumed and cannot be reused, the unverified banner is gone and the learner may enroll (FR-02).

**Main Success Scenario**
1. The visitor opens the registration form on SCR-01.
2. The system shows fields for full name, email and password, with the password policy as a live checklist (UI-12).
3. The visitor fills in the form. The system validates each field as the visitor types: email format, and the FR-01 password rules (at least 8 characters, one uppercase letter, one digit, one special character), marking each rule satisfied or not.
4. The visitor submits the form.
5. The system validates the request again on the server and converts the email into an `Email` value object `[AuthRouter.register → IdentitySvc.register]`.
6. The system confirms that no account uses this email.
7. The system hashes the password with Argon2id and creates the account with role Learner and an unverified email.
8. The system generates a cryptographically random verification token valid for 24 hours and stores only its hash.
9. In the same transaction the system inserts a `send_email` job with the verification link (Transactional Outbox, CD-18b), then commits.
10. The system confirms the registration and tells the visitor to check their inbox. The learner can sign in at once (UC-02); until verification, a persistent banner shows the status, a "Resend link" action and an explanation that enrollment is locked (UI-13).
11. The worker runs the `send_email` job; the Email Service delivers the message with the link.
12. The learner opens the link.
13. The system checks that the token exists, is unused and is not expired `[AuthRouter.verifyEmail → IdentitySvc.verifyEmail]`.
14. The system marks the email verified, consumes the token and invalidates any other unused verification token of the account.
15. The system shows "Email verified". The banner disappears and the Enroll action is available (UC-10).

**Alternative Flows & Exceptions**
- **A1 — Field invalid** *[Exc]* (steps 3, 5): a field breaks its rule. The client marks the field and keeps Submit disabled; a request that bypasses the client gets 422 with field errors. Resume at step 3.
- **A2 — Email already registered** *[Exc]* (step 6): the system refuses the registration with an error-catalog message that offers "Sign in" and "Forgot password" (UC-04). Nothing is created. Use case ends. *(Status code and catalog entry: §8.1 DN-1.)*
- **A3 — Resend link** *[Alt]* (after step 10, signed in, unverified): the learner selects "Resend link". If the previous link was requested less than 60 seconds ago, the button is disabled with a countdown and a request that bypasses it gets 429 with `Retry-After`. Otherwise the system issues a new 24-hour token, invalidates the earlier unused tokens (§8.1 DN-3) and inserts a new `send_email` job. Resume at step 11.
- **A4 — Link expired** *[Exc]* (step 13): the token is older than 24 hours. The system explains that the link expired and offers "Resend link" (A3). No change.
- **A5 — Link already used or unknown** *[Exc]* (step 13): if the account is already verified, the system says so and offers sign-in; otherwise it shows an invalid-link message with "Resend link". No change.
- **A6 — Email not delivered** *[Exc]* (step 11): the `send_email` job is retried with backoff (10 s × 2^(attempt − 1), up to the configured maximum, ADR-023). After the last attempt the job is `failed`, logged and counted on the admin dashboard (FR-99). The learner can use A3.
- **A7 — Register with Google or LinkedIn** *[Alt]* (step 1): the visitor chooses a federated provider; UC-03 creates the account with the provider's verified email, so no verification email is needed.
- **A8 — Visitor abandons the form** *[Alt]* (before step 4): nothing is stored. Use case ends.
- **A9 — Unverified learner tries to enroll** *[Exc]*: refused with 403 "verify your email to enroll" (UC-10 A2).
- **A10 — Registration throttled** *[Exc]* (step 5): the route's rate limit is exceeded (NFR-17): 429 with `Retry-After`. No change.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-01, FR-02, FR-106 [S] (account email), FR-99 (failed jobs) |
| Non-functional / constraints | NFR-12, NFR-15, NFR-17, NFR-22, SI-07, CI-04 |
| User interface | UI-12, UI-13, UI-57, UI-58 · Screen SCR-01 |
| Sequence diagrams | SEQ-07 Register & Verify (Extended, deferred) · SEQ-01 (job execution, Core) |
| Design elements | `AuthRouter.register` / `verifyEmail` (CD-28a) · A3: `AuthRouter.resendVerification` → `IdentitySvc.resendVerification`, rate rule `verify_resend` (I-86) · `IdentitySvc.register` / `verifyEmail` (CD-26b) · `User`, one-time tokens (CD-10a/b) · `PasswordHasher` (CD-25b) · `SendEmailHandler` → `NotifySvc` → `Mailer` (CD-18b, CD-22) · ADR-023 |

---

### UC-02: Log In / Log Out

| Field | Value |
|---|---|
| **ID & Name** | UC-02: Log In / Log Out |
| **Package & Priority** | Package A · Account & Access · Must Have [M] |
| **Primary Actor** | Learner, Administrator, Center Proctor [C] |
| **Secondary Actors** | Email Service (lockout notice) |
| **Trigger** | The user submits the sign-in form, or selects "Log out" in the user menu. |
| **Relationships** | Extension points: **EP-1 Credentials** (UC-03 Sign In with Identity Provider), **EP-2 Forgot password** (UC-04 Reset Password), **EP-3 After authentication** (UC-40 Resume Paused Enrollment, condition: an enrollment of the user is Paused). |

**Pre-conditions**
1. The user has an account that has not been deleted.
2. Login: the user is not authenticated in this browser. Logout: the user is authenticated.

**Post-conditions**
1. Login: a new refresh-token family (valid 7 days, stored as a SHA-256 hash) and a 15-minute access JWT carrying user, role and family exist; both are set as `HttpOnly; Secure; SameSite=Lax` cookies, and a CSRF token is issued (NFR-13).
2. Login: the account's failed-login counter is reset.
3. Login: `UserLoggedIn` has been handled in the same transaction; a Paused enrollment of the user is Active again (EP-3, UC-40).
4. Login: the user sees the home of their role (UI-07).
5. Logout: the refresh-token family is revoked, both cookies are expired, and every open WebSocket of the user is closed.

**Main Success Scenario**

*Log in*
1. The user enters email and password on SCR-01 and submits `[POST /api/auth/login → AuthRouter.login → IdentitySvc.login]`.
2. The system checks the per-IP limit (at most 20 login attempts per minute, NFR-17).
3. The system checks that the account is not locked.
4. The system reads the account by email and verifies the password with Argon2id. For an unknown email it verifies a dummy hash, so the response time does not reveal which emails exist.
5. The system checks that the account is not suspended (FR-100).
6. The system resets the failed-login counter, starts a new refresh-token family and issues an access token.
7. **[EP-3]** In the same transaction the system dispatches `UserLoggedIn`; if an enrollment of the user is Paused, UC-40 resumes it.
8. The system returns 200 with the session cookies and the CSRF token.
9. The client opens the role home: Learner dashboard (SCR-02), Admin console (SCR-14) or Proctor portal (SCR-16) [C]. The navigation shows only the destinations the role permits (UI-07).
10. While the user works, the session persists across page reloads and tabs (FR-04). Every request passes `RequestGuard`; when the access token expires the client refreshes once, which rotates the refresh token inside the same family (SEQ-08 ③).

*Log out*
11. The user selects "Log out" in the user menu.
12. The system checks the CSRF token and revokes the whole refresh-token family `[AuthRouter.logout → IdentitySvc.logout]`.
13. After commit the system publishes `session.revoked`; the WebSocket gateway closes every socket of the user (code 4401).
14. The system answers 204 and expires both cookies; the client shows the sign-in page.

**Alternative Flows & Exceptions**
- **A1 — Too many attempts from one IP** *[Exc]* (step 2): 429 with `Retry-After`. The account counters do not change. Use case ends.
- **A2 — Account locked** *[Exc]* (step 3): 423 with the remaining lockout time, shown on the sign-in screen (UI-14). The password is not checked. Use case ends.
- **A3 — Wrong password or unknown email** *[Exc]* (step 4): the failure is counted for the account; 401 "Email or password is incorrect" in both cases. Resume at step 1.
- **A4 — Fifth failure within 15 minutes** *[Exc]* (A3): the account is locked for 15 minutes and a `send_email` job sends the lockout notice to the account email (FR-05, I-57). This attempt still answers 401; later attempts follow A2.
- **A5 — Account suspended** *[Exc]* (step 5): 403 with the error-catalog message. The check follows the password check, so it reveals nothing to someone without the password. Use case ends.
- **A6 — Sign in with a provider** *[Alt]* (step 1, **EP-1**): the user chooses Google [S] or LinkedIn [C] → UC-03.
- **A7 — Forgot password** *[Alt]* (step 1, **EP-2**): → UC-04.
- **A8 — Unverified email** *[Alt]* (step 9): login succeeds; the unverified banner is shown and enrollment stays locked (FR-02, UI-13).
- **A9 — Refresh token reused** *[Exc]* (step 10): a refresh token that was already used means it was copied. The system revokes the whole family, publishes `session.revoked` (all sockets close) and answers 401; the client clears the cookies and opens the sign-in page.
- **A10 — Refresh token expired or revoked** *[Exc]* (step 10): 401 `SessionExpired`, cookies cleared, sign-in page.
- **A11 — Logout with no valid refresh cookie** *[Alt]* (step 12): the system still answers 204 and expires both cookies (§8.1 DN-2).
- **A12 — Access token after logout** *[Alt]* (after step 14): the stateless access JWT stays valid for at most 15 minutes, but its cookie is already expired and every socket is closed, which is within NFR-13.
- **A13 — Route not permitted for the role** *[Exc]* (step 10): CX-3.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-03, FR-04, FR-05, FR-09, FR-69 (resume, EP-3), FR-100 (suspended accounts) |
| Non-functional / constraints | NFR-12, NFR-13, NFR-17, NFR-22, CI-01, CI-02, CI-05 |
| User interface | UI-07, UI-14, UI-44 · Screens SCR-01, SCR-02, SCR-14, SCR-16 [C] |
| Sequence diagrams | **SEQ-08 Login, Session Refresh & Logout (Core)** · SEQ-38 (resume on login, Core) · SEQ-05 (socket closure, Core) |
| Design elements | `AuthRouter.login` / `refresh` / `logout`, `RequestGuard` (CD-28a) · `IdentitySvc` (CD-26b) · `RefreshTokenFamily` (CD-10b) · `RateLimiter` rules `login_per_ip`, `login_failures`, `account_lock`, `api_per_user` (CD-25a, I-57) · `TokenIssuer`, `PasswordHasher` (CD-25b) · ADR-020, ADR-022 |

---

### UC-03: Sign In with Identity Provider

| Field | Value |
|---|---|
| **ID & Name** | UC-03: Sign In with Identity Provider |
| **Package & Priority** | Package A · Account & Access · Should Have [S] (Google, FR-07 [S]; LinkedIn, FR-08 [C]) |
| **Primary Actor** | Inherited from UC-02 (M-7): Learner, Administrator, Center Proctor [C]. Registration through a provider creates Learner accounts only. |
| **Secondary Actors** | Identity Provider (Google OIDC [S]; LinkedIn OIDC [C]) |
| **Trigger** | At extension point **EP-1 Credentials** of UC-02, the user selects "Continue with Google" (or LinkedIn). |
| **Relationships** | «extend» → UC-02 (R-01). |

**Pre-conditions**
1. The sign-in screen of UC-02 is shown and the provider is enabled (the LinkedIn button appears only when FR-08 is enabled).
2. The user has an account at the provider with a verified email address.

**Post-conditions**
1. The user holds a WorkSim session exactly as in UC-02 post-conditions 1 – 4.
2. A federated identity link (provider, provider subject) is stored for the WorkSim account.
3. An account created by this flow has role Learner and a verified email taken from the provider's verified claim.

**Main Success Scenario**
1. The user selects the provider.
2. The system creates a `state` value, a `nonce` and a PKCE code verifier, keeps them for this browser for a short time, and redirects to the provider's authorization endpoint with the S256 code challenge (RFC 6749, OIDC).
3. The user signs in at the provider and grants consent.
4. The provider redirects back to WorkSim with an authorization code and the `state`.
5. The system checks the `state` and exchanges the code and the code verifier at the provider's token endpoint `[IdentityProvider port]`.
6. The system validates the ID token (signature, issuer, audience, `nonce`, expiry) and reads the subject and the verified email.
7. The system finds the stored link for (provider, subject) and loads the linked account.
8. The flow continues at UC-02 step 5: suspended check, session, `UserLoggedIn` (EP-3) and role home.

**Alternative Flows & Exceptions**
- **A1 — First sign-in, new email** *[Alt]* (step 7): no link and no account with this email. The system creates a Learner account (name and verified email from the provider), stores the link and continues at step 8 (FR-07, registration).
- **A2 — Email matches an existing account** *[Alt]* (step 7): the system asks for the existing account's password before linking (FR-07). Correct password → the link is stored and the flow continues at step 8. Wrong password → 401, the failure counts toward the lockout (UC-02 A3, A4) and no link is created. Cancel → no link; back to the sign-in screen.
- **A3 — Provider email not verified** *[Exc]* (step 6): the system refuses and suggests email registration (UC-01). Nothing is stored.
- **A4 — Consent denied or provider error** *[Exc]* (step 4): back to the sign-in screen with a neutral message. Nothing is stored.
- **A5 — Invalid or replayed callback** *[Exc]* (step 5): `state` mismatch, expired flow or a code already used. The system refuses ("This sign-in attempt expired. Please try again."), records a security event and stores nothing.
- **A6 — Provider unreachable** *[Exc]* (step 5): error-catalog message offering email and password sign-in.
- **A7 — Linked account suspended or locked** *[Exc]* (step 8): as UC-02 A5 and A2.
- **A8 — LinkedIn disabled** *[Alt]* (step 1): the button is not shown.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-07 [S], FR-08 [C], FR-05, FR-09 |
| Non-functional / constraints | NFR-13, NFR-15, SI-08, DEP-6; RFC 6749, OpenID Connect Core 1.0 (§1.6) |
| User interface | UI-14, UI-58 · Screen SCR-01 |
| Sequence diagrams | SEQ-09 Federated Sign-In (Extended, deferred) · continues into SEQ-08 (Core) |
| Design elements | `IdentityProvider` «S» port (CD-25b) · federation entities (CD-10a/b) · `IdentitySvc` (CD-26b) · steps 1 – 2: `AuthRouter.federatedStart` → `IdentitySvc.beginFederated`, signed flow cookie `ws_oidc` (`TokenIssuer.issueFlow`, `FlowClaims`, I-87) · steps 4 – 8: `AuthRouter.federatedCallback` → `IdentitySvc.loginFederated(…, flow, client) FederatedOutcome` (I-87) · A2: `AuthRouter.pendingLink` / `linkFederated` → `IdentitySvc.pendingLink` / `linkFederated` (I-88) · A5: `FederatedFlowInvalid`, security event recorded by `AuthRouter`; A6: `IdpUnavailable` (I-93) |

---

### UC-04: Reset Password

| Field | Value |
|---|---|
| **ID & Name** | UC-04: Reset Password |
| **Package & Priority** | Package A · Account & Access · Must Have [M] |
| **Primary Actor** | Inherited from UC-02 (M-7): Learner, Administrator, Center Proctor [C] |
| **Secondary Actors** | Email Service (SMTP) |
| **Trigger** | At extension point **EP-2 Forgot password** of UC-02, the user selects "Forgot password". |
| **Relationships** | «extend» → UC-02 (R-02). |

**Pre-conditions**
1. The user is not authenticated in this browser.
2. The user can read the mailbox of the registered email.

**Post-conditions**
1. The password is replaced by a new Argon2id hash that satisfies the FR-01 policy.
2. The reset token is consumed and cannot be reused; earlier unused reset tokens of the account are invalid.
3. Every refresh-token family of the user is revoked and every open socket is closed (FR-06).

**Main Success Scenario**
1. The user selects "Forgot password".
2. The system shows an email field; the user submits an email `[AuthRouter.requestPasswordReset → IdentitySvc.requestPasswordReset]`.
3. The system answers with the same neutral confirmation whether or not an account exists ("If an account exists for this email, we sent a reset link.") (FR-06, UI-14).
4. For an existing account the system generates a cryptographically random reset token valid for 15 minutes, stores only its hash and inserts a `send_email` job with the reset link.
5. The Email Service delivers the reset link.
6. The user opens the link; the system shows the new-password form with the live policy checklist (UI-12).
7. The user enters and confirms the new password, and submits `[AuthRouter.resetPassword → IdentitySvc.resetPassword]`.
8. The system checks that the token exists, is unused and is not expired, and that the password satisfies the policy.
9. The system stores the new hash, consumes the token and revokes every refresh-token family of the user.
10. After commit the system publishes `session.revoked`; every open socket of the user is closed.
11. The system confirms the reset and shows the sign-in screen; the user signs in through UC-02.

**Alternative Flows & Exceptions**
- **A1 — No such account** *[Alt]* (step 4): no token and no email; the response is still the step 3 confirmation. Use case ends.
- **A2 — Token expired or used** *[Exc]* (step 8): the link is older than 15 minutes or already used. The system explains this and offers a new request (resume at step 2). No change.
- **A3 — Password breaks the policy** *[Exc]* (step 8): 422 with field errors. The token stays valid until it expires. Resume at step 7.
- **A4 — Repeated requests** *[Alt]* (step 2): each new request invalidates the account's earlier unused reset tokens (§8.1 DN-3). The route is rate-limited (NFR-17; CX-4).
- **A5 — Email not delivered** *[Exc]* (step 5): job retry and failure handling as in UC-01 A6; the user may request again.
- **A6 — Suspended account** *[Alt]* (step 4): handled like an unknown account (no email, neutral response), because a suspended account cannot sign in anyway (FR-100).
- **A7 — User abandons** *[Alt]* (any step): an unused token expires after 15 minutes. No change.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-06, FR-01 (policy), FR-100, FR-106 [S] |
| Non-functional / constraints | NFR-12, NFR-13, NFR-17, NFR-22, SI-07 |
| User interface | UI-12, UI-14, UI-58 · Screen SCR-01 |
| Sequence diagrams | SEQ-10 Password Reset (Extended, deferred) · SEQ-05 (socket closure, Core) |
| Design elements | `AuthRouter.requestPasswordReset` / `resetPassword` (CD-28a) · `IdentitySvc` (CD-26b) · one-time tokens, `RefreshTokenFamily.revokeAll` (CD-10b) · `send_email` job (CD-18b) |

---

### UC-05: Manage Profile

| Field | Value |
|---|---|
| **ID & Name** | UC-05: Manage Profile |
| **Package & Priority** | Package A · Account & Access · Must Have [M] |
| **Primary Actor** | Learner, Administrator, Center Proctor [C] |
| **Secondary Actors** | — |
| **Trigger** | The user opens "Profile & Work Settings" from the user menu. |
| **Relationships** | None. The shift window on the same screen is UC-06. |

**Pre-conditions**
1. The user is authenticated and the account is active.

**Post-conditions**
1. Name, bio, skill tags and external profile links (GitHub, LinkedIn) hold the saved values.
2. If an avatar was uploaded, a PNG, JPG or WebP image of at most 2 MB is stored in object storage and referenced by the profile.
3. For a learner, the header of the public portfolio shows the new values on its next view (FR-83, UI-52).

**Main Success Scenario**
1. The user opens Profile & Work Settings (SCR-11).
2. The system loads the current profile `[GET /api/auth/me → AuthRouter.me → IdentitySvc.profile]`.
3. The user edits name, bio, skill tags and external links, and optionally chooses a new avatar image.
4. The client validates each field as it is edited (length limits, URL format, image type and size).
5. The user selects Save.
6. The request passes `RequestGuard`; the system validates the request body `[PATCH /api/auth/me → AuthRouter.updateProfile → IdentitySvc.updateProfile]`.
7. If an avatar is included, the system checks its type from the file content and its size (≤ 2 MB) and stores it in object storage.
8. The system saves the profile in one transaction.
9. The system returns the updated profile; a success toast confirms the save and dismisses itself after 5 seconds (UI-57).

**Alternative Flows & Exceptions**
- **A1 — Invalid field** *[Exc]* (steps 4, 6): the error is shown next to the field; a request that bypasses the client gets 422. Nothing is saved. Resume at step 3.
- **A2 — Avatar rejected** *[Exc]* (step 7): wrong type or larger than 2 MB: 422 with the allowed types and size. Nothing is saved. Resume at step 3.
- **A3 — Timezone or shift window** *[Alt]* (step 3): the timezone that governs business time belongs to the shift window and is changed under the UC-06 rules (next business day, at most once per 7 days).
- **A4 — Theme change** *[Alt]* (any time): the user switches light or dark theme from the user menu; the choice is saved per account and the editor theme follows (UI-03).
- **A5 — Edited in two tabs** *[Alt]* (step 8): the last save wins (§8.1 DN-12).
- **A6 — Object storage unavailable** *[Exc]* (step 7): error-catalog message with retry; the profile is not changed.
- **A7 — Load fails** *[Exc]* (step 2): error state with a retry action (UI-59).

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-10, FR-09, FR-83 (portfolio header) |
| Non-functional / constraints | NFR-15, NFR-22, SI-06 |
| User interface | UI-03, UI-52, UI-57, UI-58, UI-59 · Screen SCR-11 |
| Sequence diagrams | SEQ-08 ② (authenticated request, example `updateProfile`, Core) |
| Design elements | `AuthRouter.me` / `updateProfile` (CD-28a) · `IdentitySvc.profile` (I-58) / `updateProfile` (CD-26b) · `ObjectStore` (CD-25a) |

---

### UC-06: Configure Shift Window

| Field | Value |
|---|---|
| **ID & Name** | UC-06: Configure Shift Window |
| **Package & Priority** | Package A · Account & Access · Must Have [M] |
| **Primary Actor** | Learner |
| **Secondary Actors** | — |
| **Trigger** | (a) The final step of Genesis onboarding (UC-11 includes this use case), or (b) the learner edits the shift window in Work Settings. |
| **Relationships** | «include» from UC-11 (R-04); also used on its own from Settings. |

**Pre-conditions**
1. The learner is authenticated.
2. (a) An enrollment is in status Onboarding with all six Genesis stages confirmed; or (b) the learner already has a shift window.

**Post-conditions**
1. A new shift-window version (IANA timezone, 8-hour shift start, workweek of at least 4 days) is stored; earlier versions are kept as history (ADR-030).
2. (a) The first setting takes effect immediately. (b) A change takes effect from the learner's next business day.
3. From the effective time, business time, agent availability, after-hours queuing and every new due time are computed from the new window (FR-64 – FR-66).
4. The next change is allowed 7 calendar days after this one.

**Main Success Scenario** *(standalone change, trigger b)*
1. The learner opens Work Settings (SCR-11).
2. The system shows the current window, the date it took effect and the earliest date a change is allowed (UI-15).
3. The learner chooses a timezone from the searchable IANA list, a shift start time (the screen previews the resulting 8-hour window) and the workweek days.
4. The client enforces at least 4 workdays and shows the date the change would take effect.
5. The learner saves.
6. The system builds the `ShiftWindow` value object: the IANA zone exists, the window is 8 hours, at least 4 workdays (CD-28 R-4).
7. The system checks that the last change was at least 7 calendar days ago.
8. The system stores the new version, effective from the learner's next business day `[ClockSvc.changeShiftWindow]`.
9. The system confirms the effective date and the next date a change is allowed.
10. From the effective date, agent presence (UI-39), the status bar shift state (UI-09) and queued-reply release times follow the new window.

*Included variant (trigger a, from UC-11):* steps 3 – 6 run as the final onboarding step; step 7 is skipped and step 8 makes the first version effective immediately (team decision 2026-11-15); the flow returns to UC-11.

**Alternative Flows & Exceptions**
- **A1 — Invalid window** *[Exc]* (step 6): unknown zone or fewer than 4 workdays: 422 with field errors. Resume at step 3.
- **A2 — Change too soon** *[Exc]* (step 7): fewer than 7 days since the last change: 409 with the next allowed date. No change.
- **A3 — No actual change** *[Alt]* (step 6): the values equal the current window; the system stores nothing and says so.
- **A4 — Daylight-saving transition** *[Alt]* (any time): business time follows the IANA rules automatically (FR-64); no learner action.
- **A5 — Jobs already scheduled under the old window** *[Alt]* (step 8): shift-derived jobs (review start, queued-reply release, nudges) re-check the shift when they run and move to the next shift start if they fall off shift (SEQ-27, SEQ-34). Recomputing them at the moment of the change is open gap G-2 (SDD_03 index §3).

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-19, FR-10, FR-64, FR-65, FR-66 |
| Non-functional / constraints | SF-05, SF-07 |
| User interface | UI-05, UI-09, UI-15, UI-39 · Screens SCR-04 (final step), SCR-11 |
| Sequence diagrams | SEQ-14 ④ (first setting, Core) · SEQ-11 Change Shift Window (Extended, deferred; G-2) |
| Design elements | `ShiftWindow` value object, `ShiftSchedule` (CD-10a) · `ClockSvc.changeShiftWindow` (CD-26b, I-28) · ADR-004, ADR-028, ADR-030 |

---

### UC-07: Export or Delete Personal Data

| Field | Value |
|---|---|
| **ID & Name** | UC-07: Export or Delete Personal Data |
| **Package & Priority** | Package A · Account & Access · Must Have [M] |
| **Primary Actor** | Learner |
| **Secondary Actors** | — |
| **Trigger** | The learner selects "Download my data" or "Delete account" in Settings. |
| **Relationships** | None. Deletion of other users by an administrator is UC-50. |

**Pre-conditions**
1. The learner is authenticated.
2. For deletion, the learner can re-authenticate (current password, or the provider for a federated-only account, §8.1 DN-5).

**Post-conditions**
1. Export: a machine-readable JSON export of the learner's personal data and work records is stored in object storage and offered for download; the learner is notified.
2. Deletion: the account can no longer sign in, every session is revoked, every socket is closed and the public portfolio returns 404 at once.
3. Deletion: an `account_erasure` job purges PII, code snapshots, chat logs and portfolio data from active storage within 48 hours; backups rotate them out within 30 days (NFR-18).
4. Deletion: an audit entry records the deletion (FR-103).
5. Deletion with Tier-2 data: issued certificates keep only the certificate ID and the status "Revoked – holder record removed" (NFR-18).

**Main Success Scenario**

*M-A Export*
1. The learner opens Settings → Privacy (SCR-11) and selects "Download my data".
2. The system records the request and inserts a `data_export` job `[POST /api/auth/me/export → IdentitySvc.requestDataExport]`; the screen shows "Preparing your export".
3. The worker builds the JSON export (profile, enrollments, tickets, working copies and PR revisions, review threads, chat transcripts, knowledge-check attempts, metrics) and stores it in object storage `[DataExportHandler → IdentitySvc → ObjectStore]`.
4. The system notifies the learner that the export is ready (UC-08).
5. The learner downloads the file through a time-limited link (§8.1 DN-4).

*M-B Delete account*
6. The learner selects "Delete account".
7. The system asks the learner to re-authenticate (UI-16).
8. The system shows a confirmation dialog listing exactly what will be erased and when; the confirm button stays disabled until the learner types DELETE (UI-16, UI-60).
9. The learner types DELETE and confirms `[POST /api/auth/me/deletion → IdentitySvc.requestDeletion]`.
10. In one transaction the system marks the account for erasure (sign-in refused), revokes every refresh-token family, hides the portfolio (404), writes the audit entry and inserts the `account_erasure` job. After commit `session.revoked` closes every socket.
11. The client signs the learner out and shows the sign-in page.
12. The worker runs the erasure sequence (SDD_04a §17) within 48 hours.

**Alternative Flows & Exceptions**
- **A1 — Re-authentication fails** *[Exc]* (step 7): 401; the failure counts toward the lockout (UC-02 A3, A4). No change.
- **A2 — Learner cancels** *[Alt]* (step 8): the dialog closes. No change.
- **A3 — Export already being prepared** *[Alt]* (step 2): the system returns the pending request; no second job (§8.1 DN-4).
- **A4 — Export fails** *[Exc]* (step 3): the job is retried with backoff (ADR-023); after the last attempt the learner is notified with an error-catalog message and may request again.
- **A5 — Erasure step fails** *[Exc]* (step 12): the job is retried; a final failure is logged and shown on the admin dashboard (FR-99), and the account stays unable to sign in until erasure completes.
- **A6 — Export and deletion together** *[Alt]*: a learner may export before deleting; once step 10 commits, export downloads are no longer served.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-11, FR-85 (portfolio 404), FR-103, FR-105, FR-99 |
| Non-functional / constraints | NFR-18, NFR-19, CI-03; Egyptian PDPL 151/2020 and GDPR principles (§1.6) |
| User interface | UI-16, UI-60, UI-58 · Screen SCR-11 |
| Sequence diagrams | none (no Core or reserved Extended diagram) |
| Design elements | `AuthRouter.requestDataExport` / `requestDeletion` (CD-28a) · `IdentitySvc` (CD-26b) · data requests (CD-10b) · `DataExportHandler`, `AccountErasureHandler` (CD-18b) · erasure sequence (SDD_04a §17) · `ObjectStore` (CD-25a) |

---

### UC-08: View Notifications

| Field | Value |
|---|---|
| **ID & Name** | UC-08: View Notifications |
| **Package & Priority** | Package A · Account & Access · Must Have [M] (in-app FR-105 [M]; email digest FR-106 [S]) |
| **Primary Actor** | Learner |
| **Secondary Actors** | Email Service (daily digest [S]) |
| **Trigger** | A notification arrives (bell count increases), or the learner opens the notification panel. |
| **Relationships** | None. Notifications are produced by many other use cases. |

**Pre-conditions**
1. The learner is authenticated.
2. For the digest: the learner has not opted out (FR-106).

**Post-conditions**
1. Every notification the learner opened, or all of them after "Mark all as read", is marked read; the unread count is updated in every open tab.
2. Digest: the learner's digest preference is stored; on each digest day with unread notifications one digest email has been sent.

**Main Success Scenario**
1. A use case raises a notification in its own transaction `[NotifySvc.notify]`. The types are: review verdict, QA result, gate result, `@mention`, incident, overdue nudge, queued replies released, sprint transition, knowledge check ready, update from `main`, dependency done, simulation resumed and account events (FR-105).
2. After commit, the system pushes `notification.created` over the WebSocket; the bell's unread count increases (UI-56).
3. The learner opens the bell panel.
4. The system lists the notifications newest first, grouped by day, each with a link to its source item (UI-56).
5. The learner selects a notification.
6. The system marks it read and opens the exact source item: ticket, PR, chat message or knowledge check (deep link, UI-11).
7. Optionally the learner selects "Mark all as read"; the system marks every notification read and the count becomes 0.

**Alternative Flows & Exceptions**
- **A1 — Nothing to show** *[Alt]* (step 4): empty state with a short explanation (UI-59).
- **A2 — Learner offline when it was created** *[Alt]* (step 2): the notification is stored; the count is correct on the next page load or after reconnection (CX-7).
- **A3 — Source item no longer available** *[Exc]* (step 6): e.g. the enrollment was withdrawn. The system explains this; the notification is still marked read.
- **A4 — Change digest preference** *[Alt]* (SCR-11): the learner opts in or out of the daily digest; the preference is stored (FR-106).
- **A5 — Daily digest** *[Alt]* (Scheduler): the `email_digest` job runs once a day; if the learner is opted in and has unread notifications, the Email Service sends one email listing them; with none unread, nothing is sent. Delivery failures are retried (ADR-023).
- **A6 — Several open tabs** *[Alt]* (steps 6, 7): read state is pushed to the other tabs after commit.
- **A7 — Load fails** *[Exc]* (step 4): error state with retry (UI-59).

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-105, FR-106 [S] |
| Non-functional / constraints | NFR-02, SI-07 |
| User interface | UI-11, UI-56, UI-57, UI-59 · Screens SCR-13, SCR-11 (digest preference) |
| Sequence diagrams | SEQ-05 (live push and resync, Core); producers in SEQ-17, SEQ-19, SEQ-30, SEQ-34, SEQ-38, SEQ-40, SEQ-42, SEQ-43 (Core) |
| Design elements | `NotifySvc`, `Notification`, `NotificationTemplates`, `InAppChannel`, `EmailDigestChannel` «S», `NotificationInbox` (CD-22) · `email_digest` job (CD-18b) · enum `notification_type` (SDD_04a) · `NotificationRouter` (CD-28a, I-83) |

---

## 5. Package B — Enrollment & Onboarding

### UC-09: Browse Simulation Catalog

| Field | Value |
|---|---|
| **ID & Name** | UC-09: Browse Simulation Catalog |
| **Package & Priority** | Package B · Enrollment & Onboarding · Must Have [M] |
| **Primary Actor** | Learner |
| **Secondary Actors** | — |
| **Trigger** | The learner opens "Catalog" in the navigation rail. |
| **Relationships** | None. Usually followed by UC-10. |

**Pre-conditions**
1. The learner is authenticated (a verified email is not needed to browse).

**Post-conditions**
1. No system state changes (read-only use case).
2. The chosen filters and search text are reflected in the page URL, so the view can be shared or reopened (UI-11).

**Main Success Scenario**
1. The learner opens the Catalog (SCR-03).
2. The system returns the latest published version of each simulation as cards showing title, business domain, available tracks, difficulty, estimated sprint count and track languages (UI-17) `[GET /api/simulations → EnrollSvc.catalog → ContentCatalog.catalog]`. Drafts are never shown (ADR-018).
3. The learner sets filters (track, difficulty, domain) and/or types a search text.
4. The system updates the results without a full page reload.
5. The learner opens a simulation's detail view, which adds the required baseline competencies and, per track, the languages and test tools (FR-12, FR-35).
6. The learner either starts enrollment (UC-10) or leaves.

**Alternative Flows & Exceptions**
- **A1 — No match** *[Alt]* (step 4): empty state with a "Clear filters" action (UI-59).
- **A2 — No published simulation** *[Alt]* (step 2): empty state explaining that no simulation is available yet.
- **A3 — Unverified learner** *[Alt]* (step 6): the catalog is visible, but the Enroll action points to the verification requirement (UI-13; UC-10 A2).
- **A4 — Already enrolled** *[Alt]* (step 5): for a simulation with an active enrollment of the learner, the detail view links to that enrollment instead of offering a second one (FR-14).
- **A5 — Load fails** *[Exc]* (step 2): error state with retry (UI-59).

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-12, FR-35, FR-101 (published versions only), FR-14 |
| Non-functional / constraints | NFR-01, NFR-21 |
| User interface | UI-11, UI-13, UI-17, UI-59 · Screen SCR-03 |
| Sequence diagrams | **SEQ-13 ① (Core)** |
| Design elements | `EnrollmentRouter.catalog` (CD-28a) · `EnrollSvc.catalog` (I-58) · `ContentCatalog` (CD-11a) · ADR-018 |

---

### UC-10: Enroll in Simulation Track

| Field | Value |
|---|---|
| **ID & Name** | UC-10: Enroll in Simulation Track |
| **Package & Priority** | Package B · Enrollment & Onboarding · Must Have [M] |
| **Primary Actor** | Learner |
| **Secondary Actors** | — |
| **Trigger** | The learner selects "Enroll" for a simulation and a track (Frontend or Backend). |
| **Relationships** | None. Onboarding (UC-11) is a separate learner goal (SDD_02 §4). |

**Pre-conditions**
1. The learner is authenticated and the email is verified (FR-02).
2. The simulation has a published version that offers the chosen track.
3. The learner has no enrollment in status Onboarding, Active or Paused for this simulation, and fewer than two such enrollments in total (FR-14).

**Post-conditions**
1. An enrollment exists in status Onboarding, pinned to the simulation's current published version, with a track that can never change (FR-13, FR-14, FR-101).
2. The enrollment's repository exists; `main` revision r0 references the version's immutable starter code (FR-36, ADR-005).
3. The sprints exist and the Sprint 1 learner, peer and Buffer tickets are in Backlog (FR-25).
4. The channels #general, #dev-team, #qa-testing and #mentor exist, plus the DM threads when FR-52 is enabled.
5. The squad roster holds the PM, PO, Scrum Master, Senior Tech Lead, QA Automation and Technical Mentor agents and at least one Peer Developer on the complementary track (a second peer is [S]) (FR-53).
6. No job exists yet: the simulation clock starts when onboarding completes (UC-11).

**Main Success Scenario**
1. From the catalog (UC-09) the learner chooses a simulation and a track.
2. The system shows a confirmation dialog with the track's languages and test tools, the enrollment rules and a statement that the track cannot be changed later (UI-18).
3. The learner confirms `[POST /api/enrollments → EnrollmentRouter.enroll → EnrollSvc.enroll]`.
4. The system locks the learner's user row, so two enrollment requests of the same learner run one after the other (ADR-033, rank 20).
5. The system reads the learner's status, the learner's active enrollments and the simulation's current published version.
6. The system applies the eligibility rules: verified email, at most one active enrollment per simulation, at most two in total, track offered by the version `[EnrollmentFactory.create · EnrollmentEligibility]`.
7. The system creates the enrollment with its squad of agents `[SquadComposition]`.
8. In the same transaction the system creates the repository with `main` r0, the sprints with the Sprint 1 backlog, and the channels (`EnrollmentCreated` handlers of SnapshotSvc, KanbanSvc and ChatSvc).
9. The system commits and answers 201 Created.
10. The client opens the Genesis onboarding stepper (UC-11).

**Alternative Flows & Exceptions**
- **A1 — Learner cancels** *[Alt]* (step 3): the dialog closes. No change.
- **A2 — Email not verified** *[Exc]* (step 6): 403 "Verify your email to enroll", with the resend action (UC-01 A3). Nothing is written.
- **A3 — Enrollment limit reached** *[Exc]* (step 6): 409 naming the rule (already active in this simulation, or two active enrollments). Nothing is written.
- **A4 — Simulation or track not available** *[Exc]* (steps 5 – 6): the simulation has no published version or does not offer the track: 404. Nothing is written.
- **A5 — Two requests at once** *[Exc]* (step 4): the second request waits for the lock, then sees the new enrollment and gets A3.
- **A6 — Re-enrollment after withdrawal** *[Alt]* (step 6): a Withdrawn enrollment does not count toward the limits, so the learner may enroll in the same simulation again (FR-15, UC-13).
- **A7 — Initialization fails** *[Exc]* (step 8): the whole transaction rolls back; no enrollment, repository, backlog or channel remains (CX-6).

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-13, FR-14, FR-02, FR-15, FR-25, FR-36, FR-51, FR-52 [S], FR-53, FR-101 |
| Non-functional / constraints | NFR-22 |
| User interface | UI-13, UI-18, UI-60 · Screens SCR-03, SCR-04 |
| Sequence diagrams | **SEQ-13 ② Enroll & Initialize Workspace (Core)** |
| Design elements | `EnrollmentRouter.enroll` (CD-28a) · `EnrollSvc.enroll` (CD-26c) · `Enrollment`, `EnrollmentFactory`, `EnrollmentEligibility`, `SquadComposition` (CD-12a/b, I-60) · `IdentitySvc.learnerStatus` (I-55) · `EnrollmentCreated` handlers (I-27) · ADR-005, ADR-017, ADR-018, ADR-033 |

---

### UC-11: Complete Project Genesis Onboarding

| Field | Value |
|---|---|
| **ID & Name** | UC-11: Complete Project Genesis Onboarding |
| **Package & Priority** | Package B · Enrollment & Onboarding · Must Have [M] |
| **Primary Actor** | Learner |
| **Secondary Actors** | — |
| **Trigger** | The learner opens an enrollment that is still in status Onboarding (directly after UC-10 or from the dashboard). |
| **Relationships** | «include» → UC-06 Configure Shift Window (R-04). |

**Pre-conditions**
1. The learner is authenticated and owns an enrollment in status Onboarding.
2. The pinned version contains the six Genesis artifacts.

**Post-conditions**
1. Six Genesis confirmations are stored, each with its timestamp.
2. The learner's first shift-window version is stored and effective immediately (UC-06).
3. The enrollment is Active and the origin of its simulation clock is set (FR-64).
4. The first jobs exist: `sprint_planning` (now if the learner is on shift, else at the next shift start), `inactivity_check` (after 24 business hours) and, when standups are enabled, `standup_prompt` [S] (I-59).
5. The workspace (Kanban, editor, chat) is unlocked (FR-17).
6. No operational-event job exists: events never fire in Sprint 1 (FR-72).

**Main Success Scenario**
1. The learner opens the enrollment.
2. The system shows the stepper with all six stages and their state, positioned at the first unconfirmed stage (UI-19) `[EnrollmentRouter.onboarding → EnrollSvc.onboarding]`.
3. The learner opens stage *n*. The system serves the artifact of the pinned version read-only `[EnrollSvc.genesisArtifact]`: (1) Stakeholder Vision, (2) Business Analyst BPMN 2.0 diagram as a pre-rendered SVG with zoom, pan, fit-to-screen, full screen and "View as text" (UI-20), (3) Requirements Engineer SRS snippet, (4) Project Manager tasks, milestones and time/cost estimates, (5) Product Owner Product Backlog Flat File, (6) Scrum Master Sprint 1 backlog (FR-16).
4. The learner scrolls to the end of the stage; "Confirm & Continue" becomes enabled (UI-19).
5. The learner confirms. The system checks ownership, locks the enrollment and accepts the confirmation only for the next unconfirmed stage, then stores it with a timestamp `[EnrollSvc.confirmGenesisStage]`.
6. Steps 3 – 5 repeat until stage 6 is confirmed.
7. The system shows the final step: shift-window confirmation (**«include» UC-06**, included variant).
8. The learner confirms timezone, shift start and workweek `[POST /api/enrollments/{id}/onboarding/complete → EnrollSvc.completeOnboarding]`.
9. The system builds the `ShiftWindow` value object, locks the learner's user row and then the enrollment (ranks 20 → 40) and re-checks that all six stages are confirmed.
10. The system stores the first shift-window version (effective immediately) and activates the enrollment, which sets the clock origin.
11. The system schedules the first jobs: Sprint 1 planning (UC-19), the inactivity check (UC-39) and, if enabled, the first standup prompt (UC-18).
12. The system commits; the workspace unlocks and the client opens it and its WebSocket session (SEQ-05).

**Alternative Flows & Exceptions**
- **A1 — Workspace opened too early** *[Exc]* (any time before step 12): a workspace route gets 403 `WorkspaceLocked` and the client redirects to the stepper (FR-17).
- **A2 — Stage out of order** *[Exc]* (step 5): a request for any stage other than the next unconfirmed one gets 409 `StageOutOfOrder`; the stepper is unchanged.
- **A3 — Learner leaves part-way** *[Alt]* (steps 3 – 8): confirmations already stored are kept; the next visit resumes at step 2. The clock has not started, so nothing times out.
- **A4 — Invalid shift window** *[Exc]* (step 9): 422 with field errors (UC-06 A1). Resume at step 8.
- **A5 — Stages missing at completion** *[Exc]* (step 9): 409 `OnboardingIncomplete`. No change.
- **A6 — Learner is off shift at activation** *[Alt]* (step 11): `sprint_planning` is due at the next shift start; the workspace still unlocks, and the shift-bound agents show Offline (UI-39).
- **A7 — Artifact cannot be loaded** *[Exc]* (step 3): error state with retry (UI-59).
- **A8 — Text alternative** *[Alt]* (step 3, stage 2): "View as text" shows the textual process description (NFR-21).
- **A9 — Withdraw during onboarding** *[Alt]*: the learner withdraws instead of finishing the stepper; see UC-13 A3 (SRS rev. h).

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-16, FR-17, FR-19, FR-29, FR-31 [S], FR-64, FR-68, FR-69, FR-72, FR-18 |
| Non-functional / constraints | NFR-21, NFR-23 |
| User interface | UI-15, UI-19, UI-20, UI-59 · Screen SCR-04 |
| Sequence diagrams | **SEQ-14 Genesis Onboarding & Workspace Unlock (Core)** · SEQ-05 (WebSocket session, Core) |
| Design elements | `EnrollmentRouter.onboarding` / `genesisStage` / `confirmStage` / `completeOnboarding`, `WorkspaceRouter.workspace` (CD-28) · `EnrollSvc` (CD-26c, I-58, I-59) · `Enrollment.confirmGenesisStage` / `isGenesisComplete` / `activate` (CD-12a) · `ClockSvc` (CD-26b, I-28) · ADR-015, ADR-028, ADR-030, ADR-033 (F-8) |

---

### UC-12: View Project Docs

| Field | Value |
|---|---|
| **ID & Name** | UC-12: View Project Docs |
| **Package & Priority** | Package B · Enrollment & Onboarding · Should Have [S] |
| **Primary Actor** | Learner |
| **Secondary Actors** | — |
| **Trigger** | The learner selects "Project Docs" in the workspace. |
| **Relationships** | None. |

**Pre-conditions**
1. The learner is authenticated and owns the enrollment.
2. Onboarding is complete (status Active, Paused or Completed).

**Post-conditions**
1. No system state changes. Reading documents is not a meaningful action and does not count as activity for auto-pause (FR-69).

**Main Success Scenario**
1. The learner selects "Project Docs" in the workspace (UI-21).
2. The system opens a side panel listing the six Genesis artifacts of the pinned version.
3. The learner selects an artifact.
4. The system serves it read-only `[EnrollSvc.genesisArtifact]`; the BPMN diagram opens in the viewer with its text alternative (UI-20).
5. The learner reads it beside the board, editor or chat, without leaving the workspace, and closes the panel when done.

**Alternative Flows & Exceptions**
- **A1 — Artifact cannot be loaded** *[Exc]* (step 4): error state with retry (UI-59).
- **A2 — Enrollment Withdrawn** *[Alt]* (step 1): a withdrawn enrollment is archived and its workspace is not offered, so Project Docs is not available.
- **A3 — Another learner's enrollment** *[Exc]*: CX-5.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-18 [S], FR-16 |
| Non-functional / constraints | NFR-21 |
| User interface | UI-20, UI-21, UI-59 · Screens SCR-05, SCR-06, SCR-07 (side panel) |
| Sequence diagrams | SEQ-14 ③ (artifact read, Core) |
| Design elements | `EnrollmentRouter.genesisStage` (CD-28a) · `EnrollSvc.genesisArtifact` (I-58) · `ObjectStore` (CD-25a) · ADR-015 |

---

### UC-13: Withdraw from Enrollment

| Field | Value |
|---|---|
| **ID & Name** | UC-13: Withdraw from Enrollment |
| **Package & Priority** | Package B · Enrollment & Onboarding · Should Have [S] |
| **Primary Actor** | Learner |
| **Secondary Actors** | — |
| **Trigger** | The learner selects "Withdraw" for an enrollment on the dashboard. |
| **Relationships** | None. |

**Pre-conditions**
1. The learner is authenticated and owns the enrollment.
2. The enrollment is Onboarding, Active or Paused (§2.1.3 state diagram, SRS rev. h).

**Post-conditions**
1. The enrollment is Withdrawn: archived, terminal and read-only.
2. Every pending timed job of the enrollment is cancelled; no agent, peer, event or review activity continues.
3. The enrollment is excluded from the public portfolio: the recompute job removes its portfolio projection (FR-15, I-80).
4. The enrollment no longer counts toward the FR-14 limits; the learner may enroll in the same simulation again.

**Main Success Scenario**
1. On the dashboard (SCR-02) the learner opens the enrollment's menu and selects "Withdraw".
2. The system shows a confirmation dialog stating the consequences: the enrollment is archived and removed from the portfolio, this cannot be undone, and a new enrollment may be started (UI-60).
3. The learner confirms `[POST /api/enrollments/{id}/withdraw → EnrollmentRouter.withdraw → EnrollSvc.withdraw]`.
4. The system checks ownership, locks the enrollment and checks that the lifecycle allows the transition `[EnrollmentLifecycle]`.
5. The system sets the status to Withdrawn, records the status change and cancels the enrollment's pending timed jobs.
6. In the same transaction MetricsSvc ensures a `metric_recompute` job, which removes the enrollment's portfolio projection (I-80).
7. The system commits and publishes the status change; open workspace tabs of this enrollment show the archived state.
8. The enrollment leaves the dashboard's enrollment list (Withdrawn enrollments are not listed, I-89, Q-A3 of 2026-12-21), and the catalog again offers enrollment in this simulation.

**Alternative Flows & Exceptions**
- **A1 — Learner cancels** *[Alt]* (step 3): no change.
- **A2 — Enrollment Completed** *[Exc]* (step 4): Completed is terminal and stays in the portfolio: 409. No change.
- **A3 — Enrollment still Onboarding** *[Alt]* (step 5): the transition Onboarding → Withdrawn is allowed (SRS rev. h). No timed job exists yet, so the cancellation in step 5 finds nothing, and no portfolio projection exists, so the recompute in step 6 changes nothing. The slot counted by FR-14 is freed. Continue at step 7.
- **A4 — Already Withdrawn** *[Alt]* (step 4): e.g. a double click; no change and the current status is returned.
- **A5 — A job runs during withdrawal** *[Alt]* (step 5): a job already claimed re-checks the enrollment status when it writes and changes nothing for a Withdrawn enrollment (ADR-023).

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-15 [S], FR-14, FR-83, FR-68 |
| Non-functional / constraints | NFR-19 |
| User interface | UI-60 · Screen SCR-02 |
| Sequence diagrams | none (no Core or reserved Extended diagram); recompute in SEQ-44 ② (Core) |
| Design elements | `EnrollmentRouter.withdraw` «S» (CD-28a) · step 1 and step 8 dashboard list: `EnrollmentRouter.myEnrollments` → `EnrollSvc.enrollments` (I-89; Withdrawn enrollments are left out of the live list) · `EnrollSvc.withdraw` (CD-26c) · `EnrollmentLifecycle` (CD-12a) · `JobScheduling.cancelPending` (CD-18a, I-69) · `MetricsSvc.onEnrollmentStatus` (I-80) · ADR-029 · SRS §2.1.3 |

---

## 6. Package C — Sprint & Kanban

### UC-14: View Board & Sprint Progress

| Field | Value |
|---|---|
| **ID & Name** | UC-14: View Board & Sprint Progress |
| **Package & Priority** | Package C · Sprint & Kanban · Must Have [M] (burndown and velocity FR-32 [S]) |
| **Primary Actor** | Learner |
| **Secondary Actors** | — |
| **Trigger** | The learner opens the Kanban panel of the workspace. |
| **Relationships** | None. |

**Pre-conditions**
1. The learner is authenticated and owns the enrollment.
2. Onboarding is complete (workspace unlocked).

**Post-conditions**
1. No system state changes (read-only).
2. The board is subscribed to the enrollment's live events, so later card moves appear without a reload.

**Main Success Scenario**
1. The learner opens Workspace → Kanban (SCR-05).
2. The system returns the board `[GET /api/enrollments/{id}/board → KanbanSvc.board → BoardQuery]`: six columns (Backlog, To Do, In Progress, Code Review, In QA, Done) with item counts and story-point totals; each card shows ID, type icon, title, story points, assignee avatar (with the "AI" badge for peers) and due date (FR-20, UI-22).
3. Learner tickets and peer tickets are distinguishable without relying on colour; Blocked tickets show the blocker badge, Overdue tickets the "Overdue" label with the missed date, and Incident tickets the "Incident" label pinned to the top of their column (UI-22, UI-25, UI-26).
4. The board header shows the sprint goal and the progress of Done versus required story points; the status bar shows sprint, simulation clock, shift state, autosave state and connection state (UI-09, UI-29).
5. The client subscribes to the enrollment's channel; peer moves, system moves and other tabs' moves appear live (`card.moved`, SEQ-05).
6. The learner selects a card.
7. The system opens the ticket detail dialog: description, acceptance-criteria checklist, linked documentation, pull requests (revisions and verdicts), test history and activity including the ticket's Decision Log entries, with only the actions valid in the ticket's current state (FR-21, FR-27, UI-28).
8. Optionally the learner expands the burndown chart (remaining story points per business day) and the per-sprint velocity [S] (FR-32, UI-29).

**Alternative Flows & Exceptions**
- **A1 — Peer card** *[Alt]* (step 7): the dialog opens read-only with the peer's progress status; the card cannot be dragged (UI-27).
- **A2 — Viewport below 1280 × 720** *[Exc]* (step 1): the workspace shows the desktop-requirement notice instead of a broken layout (UI-10).
- **A3 — Workspace locked** *[Exc]* (step 1): UC-11 A1.
- **A4 — Enrollment Paused** *[Alt]* (step 4): a banner explains the pause and that activity resumes the timers (UI-59); the board is still readable.
- **A5 — Empty column** *[Alt]* (step 2): empty state.
- **A6 — Deep link** *[Alt]* (step 6): a ticket URL opens the dialog directly (UI-11).
- **A7 — Connection lost** *[Exc]* (step 5): CX-7.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-20, FR-21, FR-27, FR-32 [S], FR-54 |
| Non-functional / constraints | NFR-01, NFR-02, NFR-21 |
| User interface | UI-08, UI-09, UI-10, UI-11, UI-22, UI-25 – UI-29, UI-59 · Screens SCR-05, SCR-08 |
| Sequence diagrams | SEQ-05 (subscription and live push, Core) · SEQ-16 (board state, Core) |
| Design elements | `KanbanRouter.board` (CD-28b) · `KanbanSvc.board` (I-58) · `BoardQuery`, `Ticket`, `BlockedFlag`, `SoftDeadline` (CD-13a) · `Sprint` (CD-13c) · step 4 shift state: `EnrollmentRouter.shift` → `EnrollSvc.shiftStatus` (I-92) · A4 paused banner "Resume": `EnrollmentRouter.resume` → `EnrollSvc.resumeByLearner` (I-91) · sprint list: `KanbanRouter.sprints` → `KanbanSvc.sprints` (I-90) |

---

### UC-15: Pull or Return Ticket

| Field | Value |
|---|---|
| **ID & Name** | UC-15: Pull or Return Ticket |
| **Package & Priority** | Package C · Sprint & Kanban · Must Have [M] (WIP limit FR-23 [S]) |
| **Primary Actor** | Learner |
| **Secondary Actors** | — |
| **Trigger** | The learner drags an own card between To Do and In Progress, or uses the keyboard "Move to…" menu. |
| **Relationships** | None. |

**Pre-conditions**
1. The learner is authenticated, owns the enrollment and the ticket, and the workspace is unlocked.
2. The enrollment is Active.
3. Pull: the ticket is in To Do. Return: the ticket is in In Progress.

**Post-conditions**
1. Pull (T2): the ticket is In Progress; a `TicketActivity` records the transition; the ticket's working copy exists, created on the current `main` head at the first pull or resumed unchanged (FR-36, ADR-024).
2. Return (T3): the ticket is in To Do; its working copy is kept for the next pull.
3. The move counts as learner activity (FR-69); other open tabs show the move (`card.moved`).
4. If an operational event is open, the related MT-5 signal is recorded (FR-77).

**Main Success Scenario**

*M-P Pull ticket (T2)*
1. The learner drags the card from To Do to In Progress, or chooses "Move to… In Progress" (UI-24).
2. While dragging, the client highlights only the columns Appendix A allows and renders the drop at once, within one frame (SF-09, UI-23).
3. The system checks ownership and locks the enrollment, then the ticket (ranks 40 → 60) `[POST /api/tickets/{id}/move → KanbanSvc.moveTicket]`.
4. The system evaluates rule T2: learner-owned ticket, in To Do, not Blocked, In Progress count below the WIP limit (default 2), enrollment Active `[KanbanStateMachine.decide]`.
5. The system moves the ticket, appends the activity and records learner activity.
6. In the same transaction the system opens the ticket's working copy: it creates one on the current `main` head at the first pull, or resumes the existing one (`TicketMoved` handler, I-61).
7. The system commits, publishes `card.moved` and answers 200.
8. The card stays in In Progress; the editor can open the working copy (UC-25).

*M-R Return ticket (T3)*
9. The learner drags the card from In Progress back to To Do.
10. The client renders the drop at once; the system checks ownership and locks as in step 3.
11. The system evaluates rule T3: learner-owned ticket with no open pull request (a revision neither merged nor withdrawn).
12. The system moves the ticket, records the activity and learner activity, keeps the working copy, commits and publishes `card.moved`.

**Alternative Flows & Exceptions**
- **A1 — Ticket Blocked** *[Exc]* (step 4): 409 naming the rule; the client returns the card to its origin column and shows a toast stating the rule (UI-23). No change.
- **A2 — WIP limit reached** *[Exc]* (step 4): 409 "In Progress limit reached" (FR-23 [S]); as A1.
- **A3 — Open pull request** *[Exc]* (step 11): 409 "This ticket has an open pull request"; as A1.
- **A4 — Peer ticket** *[Exc]* (step 1): peer cards are not draggable (UI-27); a crafted request gets 409 (FR-22).
- **A5 — Target column not allowed** *[Exc]* (step 2): Code Review, In QA and Done are never valid learner targets (FR-22); the client shows them disabled and the server rejects a crafted request with 409.
- **A6 — Card moved meanwhile** *[Exc]* (step 4): another tab moved the card; the second request waits for the lock, re-checks and gets 409; the board refreshes.
- **A7 — Enrollment not Active** *[Exc]* (step 4): 409 naming the rule.
- **A8 — Another learner's ticket** *[Exc]* (step 3): CX-5.
- **A9 — Keyboard only** *[Alt]* (steps 1, 9): the "Move to…" menu lists only valid columns and sends the same request (UI-24, NFR-21).

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-22, FR-23 [S], FR-36, FR-69, FR-77; Appendix A T2, T3 |
| Non-functional / constraints | SF-09, NFR-21, NFR-22 |
| User interface | UI-23, UI-24, UI-27 · Screens SCR-05, SCR-08 |
| Sequence diagrams | **SEQ-16 Pull / Return Ticket (Core)** |
| Design elements | `KanbanRouter.moveTicket` (CD-28b) · `KanbanSvc.moveTicket` (CD-26c, I-63) · `KanbanStateMachine`, `TransitionRule`, `WipLimitGuard`, `NotBlockedGuard`, `NoOpenPrGuard` (CD-13b) · `WorkingCopy.open` (CD-14b, I-61) · ADR-002, ADR-024, ADR-032, ADR-033 |

---

### UC-16: Flag Ticket as Blocked

| Field | Value |
|---|---|
| **ID & Name** | UC-16: Flag Ticket as Blocked |
| **Package & Priority** | Package C · Sprint & Kanban · Must Have [M] |
| **Primary Actor** | Learner |
| **Secondary Actors** | Scrum Master (AI agent) |
| **Trigger** | The learner selects "Flag as Blocked" (or "Clear the Blocked flag") on a card or in the ticket dialog. |
| **Relationships** | Extension point **EP-AW All work blocked** → UC-17 Assign Alternative Work (R-05), condition: after flagging, every ticket available to the learner is Blocked. |

**Pre-conditions**
1. The learner is authenticated, owns the enrollment and the ticket, and the workspace is unlocked.
2. The enrollment is Active.
3. Set: the ticket is in To Do or In Progress. Clear: the ticket carries the flag.

**Post-conditions**
1. Set (F1): the ticket carries the Blocked flag with a reason of at least 10 characters and, optionally, a link to the blocking ticket of the same enrollment; it keeps its column and shows the blocker badge (ADR-002); a `flag_set` activity is recorded.
2. Set: an `sm_acknowledge_blocker` job exists (due now if on shift, else at the next shift start); when it runs, the Scrum Master acknowledges the blocker in #general.
3. Set, condition EP-AW: exactly one pending `assign_alternative_work` job exists for the enrollment (UC-17).
4. Clear (F2): the flag is removed and a `flag_cleared` activity recorded.
5. The action counts as learner activity (FR-69); other tabs receive `ticket.flagged` or `ticket.unblocked`; an open event records its MT-5 signal (FR-77).

**Main Success Scenario**

*Set the flag*
1. The learner selects "Flag as Blocked".
2. The system shows a dialog with a reason field and live character count (minimum 10) and an optional blocking-ticket selector (UI-25).
3. The learner enters the reason, optionally selects the blocking ticket, and confirms `[POST /api/tickets/{id}/flag → KanbanSvc.flagBlocked]`.
4. The system builds the `BlockedReason` value object, checks ownership and locks the enrollment and the ticket (ranks 40 → 60).
5. The system checks the F1 invariants: own ticket, column To Do or In Progress, blocking ticket (if given) in the same enrollment and not the ticket itself `[Ticket.flag]`.
6. The system sets the flag, records the activity and records learner activity.
7. The system schedules the Scrum Master's acknowledgement: due now if the learner is on shift, otherwise at the next shift start (FR-65).
8. **[EP-AW]** If every learner ticket in To Do and In Progress is now Blocked, the system ensures one pending `assign_alternative_work` job with the same due time → UC-17.
9. The system commits, publishes `ticket.flagged` and answers 200; the card shows the "Blocked" badge with the reason on hover or focus (UI-25).
10. When the acknowledgement job runs, the Scrum Master's turn calls `acknowledge_blocker` and posts an in-character reply in #general, marked with the "AI" badge (FR-24, FR-54).

*Clear the flag*
11. The learner selects "Clear the Blocked flag" `[DELETE /api/tickets/{id}/flag → KanbanSvc.clearFlag]`.
12. The system checks ownership, locks, clears the flag (F2), records the activity and learner activity, commits and publishes `ticket.unblocked`; the badge disappears.

**Alternative Flows & Exceptions**
- **A1 — Reason too short** *[Exc]* (step 4): fewer than 10 characters: 422 before any service runs; the dialog keeps the text. Resume at step 3.
- **A2 — Ticket in another column** *[Exc]* (step 5): 409 naming the rule (F1). No change.
- **A3 — Invalid blocking ticket** *[Exc]* (step 5): from another enrollment, or the ticket itself: 409. No change.
- **A4 — Learner off shift** *[Alt]* (step 7): the Scrum Master shows Offline; the acknowledgement is posted at the next shift start.
- **A5 — Acknowledgement turn fails** *[Exc]* (step 10): an invalid LLM output is repaired once, then replaced by a safe in-character fallback message (FR-59); the flag is not affected.
- **A6 — Automatic clearing** *[Alt]* (after step 9): when the linked blocking ticket reaches Done, the system clears the flag (F2) and notifies the learner ("dependency done"): for a peer ticket in UC-20, for a learner ticket when its PR merges (UC-33).
- **A7 — Flag set by an event** *[Alt]*: an operational event may set the flag on the learner's behalf (FR-24, UC-42).
- **A8 — Enrollment Paused** *[Alt]* (step 10): the acknowledgement job is suspended until the enrollment resumes.
- **A9 — Another learner's ticket** *[Exc]* (steps 4, 12): CX-5.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-24, FR-25 (EP-AW), FR-54, FR-58, FR-59, FR-65, FR-69, FR-77; Appendix A F1, F2 |
| Non-functional / constraints | NFR-21, NFR-22 |
| User interface | UI-25, UI-06 · Screens SCR-05, SCR-08, SCR-07 |
| Sequence diagrams | **SEQ-17 ①, ②, ④ (Core)** · SEQ-19, SEQ-30 (automatic clearing, Core) |
| Design elements | `KanbanRouter.flagBlocked` / `clearFlag` (CD-28b) · `KanbanSvc.flagBlocked` / `clearFlag` (CD-26c, I-63) · `Ticket.flag` / `clearFlag`, `BlockedFlag`, `BlockedReason` (CD-13a) · `SmAcknowledgeBlockerHandler` (CD-18b) · tool `acknowledge_blocker` (CD-17c) · ADR-002, ADR-017 |

---

### UC-17: Assign Alternative Work

| Field | Value |
|---|---|
| **ID & Name** | UC-17: Assign Alternative Work |
| **Package & Priority** | Package C · Sprint & Kanban · Must Have [M] |
| **Primary Actor** | Inherited from UC-16 (M-7): Learner. The work is carried out by the Scheduler «timer» through the `assign_alternative_work` job. |
| **Secondary Actors** | Scrum Master (AI agent) |
| **Trigger** | At extension point **EP-AW** of UC-16: after a flag is set, every ticket available to the learner is Blocked. |
| **Relationships** | «extend» → UC-16 (R-05). |

**Pre-conditions**
1. UC-16 committed with every learner ticket in To Do and In Progress Blocked.
2. One pending `assign_alternative_work` job exists for the enrollment, due now (on shift) or at the next shift start.
3. The current sprint contains at least one Buffer task (guaranteed by content publication, FR-25).

**Post-conditions**
1. Within the next business hour, an unblocked ticket (a Buffer task of the current sprint first, otherwise an unblocked Backlog item) has moved from Backlog to To Do for the learner (T1, Appendix A rev. e).
2. The Scrum Master's message (or a deterministic fallback card) in #general names the new work.
3. The job is complete; `card.moved` and `message.created` are pushed to the learner's tabs.

**Main Success Scenario**
1. The Scheduler claims the `assign_alternative_work` job when it is due (SEQ-01).
2. The system re-checks that every learner ticket in To Do and In Progress is still Blocked and builds the candidate list deterministically: Buffer tasks of the current sprint first, then unblocked Backlog items `[KanbanSvc.alternativeWorkCandidates]`.
3. The system runs a Scrum Master turn with the candidate list (context injection FR-56).
4. The Scrum Master proposes `assign_buffer_task(ticketId)`; the Tool Permission Enforcer accepts only an id from the candidate list (FR-58).
5. The tool moves the ticket from Backlog to To Do with the Scrum Master as actor `[KanbanSvc.moveTicket(Actor.agent(scrum_master), …, to_do)]`.
6. The Scrum Master's message explaining the new work is posted in #general.
7. The system runs the deterministic guarantee; the turn already assigned work, so nothing more is moved `[KanbanSvc.assignAlternativeWork]`.
8. The job completes and commits; `card.moved` and `message.created` are published.
9. The learner sees the new card in To Do and may pull it (UC-15).

**Alternative Flows & Exceptions**
- **A1 — No longer all blocked** *[Alt]* (step 2): a flag was cleared meanwhile (by the learner or automatically). The candidate list is empty and the job is cancelled. Use case ends with no change.
- **A2 — LLM fails or proposes an invalid ticket** *[Exc]* (steps 3 – 5): the output is invalid after one repair, the turn falls back, or the proposed id is not a candidate (the call is rejected and logged, no state change). At step 7 the system moves the first candidate itself by T1 and posts the Scrum Master fallback card in #general naming the ticket. FR-25 never depends on the LLM.
- **A3 — Off shift at the trigger** *[Alt]* (step 1): the job is due at the next shift start, which is within the next business hour because business time stops outside the shift.
- **A4 — Enrollment Paused** *[Alt]* (step 1): the job is suspended and resumes with its remaining business time (ADR-028).
- **A5 — Several flags in a row** *[Alt]*: `ensurePending` keeps exactly one pending job per enrollment.
- **A6 — Worker crash or lost lease** *[Exc]* (step 8): the transaction rolls back and the job is retried; the re-check in step 2 makes the retry safe (ADR-023).

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-25, FR-56, FR-58, FR-59, FR-65, FR-68; Appendix A T1 (rev. e) |
| Non-functional / constraints | SF-10, NFR-08 |
| User interface | UI-06, UI-43 · Screens SCR-05, SCR-07 |
| Sequence diagrams | **SEQ-17 ③ (Core)** · SEQ-03 (agent turn, Core) · SEQ-01 (job, Core) |
| Design elements | `AssignAlternativeWorkHandler` (CD-18b) · `KanbanSvc.alternativeWorkCandidates` / `assignAlternativeWork` (I-64) · `AssignBufferTaskTool`, `ToolPermissionPolicy` (CD-17c) · `ChatSvc.postSystemCard` · `SprintPlanGuard` (CD-13b) · ADR-010, ADR-023, P-6 |

---

### UC-18: Submit Daily Standup

| Field | Value |
|---|---|
| **ID & Name** | UC-18: Submit Daily Standup |
| **Package & Priority** | Package C · Sprint & Kanban · Should Have [S] |
| **Primary Actor** | Learner |
| **Secondary Actors** | Scrum Master (AI agent) |
| **Trigger** | The Scrum Master's start-of-day standup prompt appears at the beginning of a business day. |
| **Relationships** | None. |

**Pre-conditions**
1. Daily standups are enabled for the simulation (FR-31 [S]).
2. The enrollment is Active and a business day has started (the learner's shift start on a workweek day).
3. The learner is authenticated and owns the enrollment.

**Post-conditions**
1. The prompt is recorded as issued (`standup_prompted` metric input, the MT-7 denominator).
2. If answered: the answer (yesterday, today, blockers) is stored once, a `standup_answered` metric input is appended, the action counts as learner activity, and a `metric_recompute` job is ensured (ADR-029).
3. The next `standup_prompt` job is scheduled for the next shift start.

**Main Success Scenario**
1. At shift start the Scheduler claims the `standup_prompt` job `[StandupPromptHandler]`.
2. The system records the prompt and runs a Scrum Master turn whose `prompt_standup` tool posts the start-of-day prompt, with a link to the standup form.
3. In the same job the system schedules the next prompt for the next shift start.
4. The learner opens the prompt and fills in yesterday, today and blockers.
5. The learner submits `[POST /api/standups/{id}/answer → KanbanSvc.answerStandup]`.
6. The system checks ownership, stores the answer, records learner activity and appends the `standup_answered` input; MetricsSvc ensures a recompute.
7. The system confirms; the answer appears with the prompt, and the Participation metric (MT-7) includes it after the recompute.

**Alternative Flows & Exceptions**
- **A1 — Learner does not answer** *[Alt]* (step 4): no penalty beyond MT-7; the prompt stays answerable until the next prompt (§8.1 DN-8).
- **A2 — Answered twice** *[Exc]* (step 6): one answer per prompt; a second submission gets 409 (§8.1 DN-8).
- **A3 — Blocker mentioned** *[Alt]* (step 4): writing a blocker does not flag any ticket; chat and standup text never change ticket state (FR-58). The learner uses UC-16.
- **A4 — LLM fails** *[Exc]* (step 2): the prompt is posted as a deterministic fallback message (FR-59); it is still recorded.
- **A5 — Enrollment Paused or non-workday** *[Alt]* (step 1): the job is suspended while Paused and is due only at shift starts on workweek days, so no prompt is issued or counted.
- **A6 — Standups disabled** *[Alt]*: no prompt jobs exist and MT-7 is not shown.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-31 [S], FR-58, FR-59, FR-65, FR-69, FR-82; Appendix B MT-7 [S] |
| Non-functional / constraints | NFR-19 |
| User interface | UI-06, UI-53 · Screens SCR-07, SCR-05 |
| Sequence diagrams | none (no Core or reserved Extended diagram); first job in SEQ-14 ④ (Core) |
| Design elements | `KanbanRouter.answerStandup` «S» (CD-28b) · `KanbanSvc.answerStandup` · standups «S» (CD-13c) · `StandupPromptHandler` (CD-18b, I-59) · tool `prompt_standup` (CD-17c) · metric inputs `standup_prompted`, `standup_answered` (CD-21a) |

---

### UC-19: Plan Sprint

| Field | Value |
|---|---|
| **ID & Name** | UC-19: Plan Sprint |
| **Package & Priority** | Package C · Sprint & Kanban · Must Have [M] |
| **Primary Actor** | Scheduler «timer» |
| **Secondary Actors** | Scrum Master (AI agent) |
| **Trigger** | The `sprint_planning` job becomes due: for Sprint 1 at onboarding completion (UC-11), for Sprint N + 1 when Sprint N closes (UC-23); now if the learner is on shift, otherwise at the next shift start. |
| **Relationships** | None. |

**Pre-conditions**
1. The enrollment is Active and the sprint has been started.
2. The sprint's planned items are in Backlog.
3. The learner is on shift (the Scrum Master is shift-bound, FR-65).

**Post-conditions**
1. Every planned item of the sprint (learner and peer tickets) has moved from Backlog to To Do by T1.
2. The Decision Log has a `sprint_planned` entry with the sprint goal and planned items, available to every agent's context (FR-56).
3. The Scrum Master's sprint goal and backlog summary are posted in #general.
4. The sprint's timed work is scheduled: the first `peer_progress` job of each peer ticket and the `deadline_check` job of each learner ticket (§8.1 DN-7).
5. `card.moved` and `message.created` are pushed to the learner's tabs.

**Main Success Scenario**
1. The Scheduler claims the `sprint_planning` job `[SprintPlanningHandler]`.
2. The system confirms that the enrollment is Active and the learner is on shift.
3. The system moves the sprint's planned items from Backlog to To Do under `SprintPlanGuard` (T1). The move is deterministic and does not wait for the LLM `[KanbanSvc]`.
4. The system appends the `sprint_planned` Decision Log entry.
5. The system schedules the sprint's peer progression and soft-deadline checks (DN-7).
6. The system runs a Scrum Master turn whose `plan_sprint` tool posts the sprint goal and backlog summary in #general.
7. The job completes and commits; the moves and the message are pushed.
8. The learner sees the populated To Do column (UC-14).

**Alternative Flows & Exceptions**
- **A1 — Off shift at the due time** *[Alt]* (step 2): the job is moved to the next shift start (`Job.suspend` → `resume`).
- **A2 — Enrollment Paused** *[Alt]* (step 2): the job is suspended until the enrollment resumes (UC-40).
- **A3 — LLM fails** *[Exc]* (step 6): after one repair the Scrum Master's message is replaced by a deterministic summary card built from the planned items (FR-59). The moves of step 3 are not affected.
- **A4 — Job runs twice** *[Alt]* (step 3): items already in To Do are left as they are (idempotent, ADR-023).
- **A5 — Item already moved** *[Alt]* (step 3): an item assigned earlier as alternative work (UC-17) is skipped.
- **A6 — Agent proposes an unplanned item** *[Exc]* (step 6): the call is rejected by the Tool Permission Enforcer and logged; no state change (FR-58).

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-29, FR-26, FR-28, FR-56, FR-58, FR-59, FR-65, FR-68; Appendix A T1 |
| Non-functional / constraints | SF-10, NFR-08 |
| User interface | UI-29, UI-43 · Screens SCR-05, SCR-07 |
| Sequence diagrams | SEQ-18 Sprint Planning (Extended, deferred) · job inserted in SEQ-14 ④ and SEQ-43 ① (Core) |
| Design elements | `SprintPlanningHandler` (CD-18b) · `KanbanSvc`, `SprintPlanGuard` (CD-13b/c) · `DecisionLog` (CD-12a) · tool `plan_sprint` (CD-17c) · ADR-011, ADR-017, ADR-023 |

---

### UC-20: Progress Peer Tickets

| Field | Value |
|---|---|
| **ID & Name** | UC-20: Progress Peer Tickets |
| **Package & Priority** | Package C · Sprint & Kanban · Must Have [M] (peer status posts FR-61 [S]) |
| **Primary Actor** | Scheduler «timer» |
| **Secondary Actors** | Peer Developer (AI agent) |
| **Trigger** | A `peer_progress(ticket, from)` job becomes due after the authored business-time duration of the peer ticket's current stage. |
| **Relationships** | None. |

**Pre-conditions**
1. The enrollment is Active (a Paused enrollment suspends the job before it runs).
2. The peer ticket has an authored path through the board with a business-time duration per stage (e.g. 4 business hours, 1 business day).
3. The job's due time falls inside the learner's shift, because it was computed in business time.

**Post-conditions**
1. The peer ticket has advanced exactly one authored column (P1), with an activity record; card movement never comes from LLM output (FR-26).
2. If the new column is not Done, the next `peer_progress` job is scheduled after the next stage's authored duration.
3. If the stage has an authored milestone, a `peer_status_post` job exists and the Peer Developer posts its status in #dev-team [S] (FR-61).
4. If the ticket reached Done: every learner ticket Blocked by it has its flag cleared by the system (F2) and the learner is notified ("dependency done"); a `sprint_gate_check` job is ensured.
5. The `peer_progress` job is complete, or suspended while an event holds the ticket.

**Main Success Scenario**
1. The Scheduler claims the `peer_progress` job `[PeerProgressHandler → KanbanSvc.progressPeer]`.
2. The system locks the peer ticket and the learner tickets Blocked by it, in ascending id order (rank 60).
3. The system re-reads the peer ticket and confirms that it is still in the column the job expects and is not held by an event.
4. The system moves the peer card one authored column under `PeerScheduleGuard` (P1) and records the activity.
5. The new column is not Done, so the system converts the next stage's authored duration into a due time that skips off-shift hours, non-workdays and paused periods, and schedules the next `peer_progress` job `[ClockSvc.dueAfter]`.
6. The stage has an authored milestone, so the system inserts a `peer_status_post` job [S].
7. The job completes and commits; `card.moved` is pushed and the learner sees the peer card advance (UC-14).
8. The Scheduler claims the `peer_status_post` job; the Peer Developer's turn uses `post_status` to post the milestone message in #dev-team (e.g. sharing a mock endpoint, asking for feedback, confirming completion). The tool can post text only.

**Alternative Flows & Exceptions**
- **A1 — Step already applied** *[Alt]* (step 3): the ticket is no longer in the expected column (a retried job). No change; the job completes (idempotent, ADR-023).
- **A2 — Held by an event** *[Alt]* (step 3): an Upstream Dependency Delay holds the ticket. No change; the job is suspended until the event releases the ticket (UC-42).
- **A3 — Ticket reaches Done** *[Alt]* (step 4): no next job is scheduled. At commit the `TicketDone` handler clears the Blocked flag of every learner ticket linked to this ticket (F2, activity "dependency done"), notifies the learner and ensures the `sprint_gate_check` job (UC-23). A pending `assign_alternative_work` job that is no longer needed cancels itself (UC-17 A1).
- **A4 — No milestone at this stage** *[Alt]* (step 6): no status post. Resume at step 7.
- **A5 — Enrollment Paused** *[Alt]* (step 1): the job is suspended before it runs and resumes with its remaining business time; displayed dates shift by the paused business days (ADR-028).
- **A6 — Status post fails** *[Exc]* (step 8): an invalid output is repaired once, then replaced by a safe fallback message or nothing is posted (FR-59); the card move of step 4 stands.
- **A7 — Lost lease** *[Exc]* (step 7): the whole step rolls back and the job is retried.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-26, FR-61 [S], FR-24, FR-64, FR-68, FR-69, FR-105; Appendix A P1, F2 |
| Non-functional / constraints | NFR-08, SF-10 |
| User interface | UI-22, UI-27, UI-56 · Screens SCR-05, SCR-07 |
| Sequence diagrams | **SEQ-19 Peer Ticket Progression (Core)** · SEQ-01, SEQ-03 (Core) |
| Design elements | `PeerProgressHandler`, `PeerStatusPostHandler` (CD-18b) · `KanbanSvc.progressPeer` → `PeerStepResult` (I-64), `lockScope` (I-56) · `PeerScheduleGuard` (CD-13b) · `ClockSvc.dueAfter` (CD-26b) · tool `post_status` (CD-17c) · ADR-012, ADR-023, ADR-028 |

---

### UC-21: Enforce Soft Deadlines

| Field | Value |
|---|---|
| **ID & Name** | UC-21: Enforce Soft Deadlines |
| **Package & Priority** | Package C · Sprint & Kanban · Must Have [M] |
| **Primary Actor** | Scheduler «timer» |
| **Secondary Actors** | Project Manager (AI agent) |
| **Trigger** | A learner ticket's `deadline_check` job becomes due at the ticket's soft deadline (a business date). |
| **Relationships** | None. |

**Pre-conditions**
1. The enrollment is Active.
2. The learner ticket has a soft deadline and a `deadline_check` job due at that deadline.

**Post-conditions**
1. If the ticket was not Done at the deadline: it is marked Overdue with an `overdue` activity, and the board shows the "Overdue" label with the missed date (UI-26).
2. An `overdue_nudge` job exists, due within the next business hour; when it runs, the Project Manager posts a nudge and the learner gets an "overdue nudge" notification.
3. The miss counts in the On-Time Delivery metric (MT-4) when the ticket later reaches Done.
4. Nothing is blocked: every action stays available and the sprint gate never uses time (ADR-003).

**Main Success Scenario**
1. The Scheduler claims the `deadline_check` job at the soft deadline `[DeadlineCheckHandler → KanbanSvc]`.
2. The system re-reads the ticket and finds it not Done.
3. The system marks the ticket Overdue and appends the `overdue` activity.
4. The system inserts an `overdue_nudge` job, due now if the learner is on shift, otherwise at the next shift start (within the next business hour).
5. The job commits; the board shows the "Overdue" label with the missed date.
6. The Scheduler claims the `overdue_nudge` job; the Project Manager's turn uses `nudge_overdue` to post a polite nudge asking about the learner's plan, and the learner is notified (FR-105) `[OverdueNudgeHandler]`.
7. When the ticket later reaches Done (UC-33), its delivery is recorded after the deadline, which lowers MT-4.

**Alternative Flows & Exceptions**
- **A1 — Ticket already Done** *[Alt]* (step 2): no change; the job completes. The ticket counts as on time for MT-4.
- **A2 — Enrollment Paused** *[Alt]* (step 1): the job is suspended; because the deadline is stored as a business instant, the displayed deadline moves by the paused business days and the job runs at the shifted time (FR-69, ADR-028).
- **A3 — Learner off shift** *[Alt]* (step 4): the nudge is posted at the next shift start.
- **A4 — LLM fails** *[Exc]* (step 6): after one repair the nudge is replaced by a safe in-character fallback message (FR-59); the Overdue mark of step 3 stands.
- **A5 — Job runs twice** *[Alt]* (step 2): a ticket that is already Overdue is not marked again and no second nudge is scheduled (§8.1 DN-10).
- **A6 — Learner keeps working** *[Alt]* (after step 5): Overdue never blocks a pull, an edit, a test run, a PR or the sprint gate (FR-28, ADR-003).

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-28, FR-59, FR-65, FR-68, FR-69, FR-105; Appendix B MT-4 |
| Non-functional / constraints | NFR-08 |
| User interface | UI-26, UI-56 · Screens SCR-05, SCR-07, SCR-13 |
| Sequence diagrams | none (no Core or reserved Extended diagram); narrative in SDD_02a |
| Design elements | `DeadlineCheckHandler`, `OverdueNudgeHandler` (CD-18b) · `SoftDeadline`, `ActivityKind.overdue` (CD-13a, CD-03a) · tool `nudge_overdue` (CD-17c) · metric input `ticket_done` (CD-21a) · ADR-003, ADR-028 |

---

### UC-22: Take Sprint Knowledge Check

| Field | Value |
|---|---|
| **ID & Name** | UC-22: Take Sprint Knowledge Check |
| **Package & Priority** | Package C · Sprint & Kanban · Must Have [M] |
| **Primary Actor** | Learner |
| **Secondary Actors** | — |
| **Trigger** | The learner opens the sprint's knowledge check after the "knowledge check ready" notification. |
| **Relationships** | Extension point **EP-FA First attempt submitted** → UC-23 Close Sprint (R-06). |

**Pre-conditions**
1. Every required story and every incident of the sprint is Done, so the system has unlocked and created the sprint's knowledge check and notified the learner (FR-78; SEQ-42 ①).
2. The learner is authenticated and owns the enrollment.

**Post-conditions**
1. Every answer is stored once and can never be changed; each answer received immediate feedback.
2. When the last drawn question of attempt 1 is answered, the attempt is submitted and frozen; its percentage is the score of record (FR-81).
3. On submission of attempt 1, a `sprint_gate_check` job exists (EP-FA → UC-23).
4. Practice retakes are stored as further attempts and shown in the attempt history; they never change the score of record or block progress.
5. Each answer counts as learner activity (FR-69).

**Main Success Scenario**
1. The learner opens the knowledge check (SCR-10) `[GET /api/knowledge-checks/{id}/attempts/current → QuizRouter.currentAttempt → QuizSvc.currentAttempt]`.
2. The system checks ownership and locks the check.
3. No attempt exists yet, so the system draws attempt 1 from the sprint's question bank of the pinned version: the authored number of questions (5 – 8), spread across the sprint's tickets, with a seed derived from the enrollment and sprint, so the same questions appear whenever the attempt starts (I-14).
4. The system shows one question at a time with "Question k of n" and no timer of any kind; the answer key never leaves the server (FR-79, UI-49).
5. The learner chooses an option `[POST /api/attempts/{id}/answers → QuizSvc.answer]`.
6. The system checks ownership, locks the enrollment then the check (40 → 89), grades the answer against the authored key, stores it and records learner activity.
7. The system shows the feedback panel: correct or incorrect with an icon and text, and the authored explanation — reinforcing context when correct, the concept and a link to the sprint ticket where it applied when incorrect (FR-80, UI-50).
8. Steps 5 – 7 repeat for every drawn question.
9. **[EP-FA]** The last answer submits attempt 1: the system computes the percentage (correct ÷ drawn × 100), freezes the attempt and inserts the `sprint_gate_check` job → UC-23.
10. The client re-reads the current attempt; the system shows the results screen: the score of record, clearly labelled as such, the attempt history and "Retake for practice" (UI-51).

**Alternative Flows & Exceptions**
- **A1 — Learner leaves part-way** *[Alt]* (steps 4 – 8): the attempt stays in progress; the next visit resumes at the next unanswered question with the same questions (UI-49).
- **A2 — Question already answered** *[Exc]* (step 6): answers are final once their feedback is shown; a second answer to the same question, or an answer to a question not drawn for the attempt, is rejected with no change.
- **A3 — Retake for practice** *[Alt]* (step 10): allowed only when attempt 1 is submitted and no attempt is open. The system starts attempt k + 1 with a fresh random seed and a new draw from the same bank; the learner answers it through steps 4 – 8. The score of record does not change and no gate job is created (FR-81).
- **A4 — Retake while an attempt is open** *[Exc]* (A3): rejected; the open attempt is resumed instead.
- **A5 — Off shift** *[Alt]* (step 1): no agent is involved, so the check is available at any hour.
- **A6 — Enrollment Paused** *[Alt]* (step 6): an answer is a meaningful action; the enrollment resumes first (UC-40) and the answer is stored.
- **A7 — Wrong answers** *[Alt]* (step 7): never block progress; they only affect the score of record (FR-81).
- **A8 — Another learner's check or attempt** *[Exc]* (steps 2, 6): CX-5.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-78, FR-79, FR-80, FR-81, FR-30 (c), FR-69, FR-105; Appendix B MT-6 |
| Non-functional / constraints | NFR-19, NFR-21 |
| User interface | UI-49, UI-50, UI-51 · Screen SCR-10 |
| Sequence diagrams | **SEQ-42 Sprint Knowledge Check (Core)** |
| Design elements | `QuizRouter` (CD-28b, I-75) · trigger (which check is ready): `KanbanRouter.sprints` with `KnowledgeCheckStatus.checkId` (I-90) · `QuizSvc.currentAttempt` / `answer` / `startRetake` (CD-26c) · `KnowledgeCheck`, `QuizAttempt`, `QuizSeed`, `QuestionDrawer`, `AnswerFeedback` (CD-20, I-76) · ADR-014, I-14, I-15, I-46 |

---

### UC-23: Close Sprint

| Field | Value |
|---|---|
| **ID & Name** | UC-23: Close Sprint |
| **Package & Priority** | Package C · Sprint & Kanban · Must Have [M] |
| **Primary Actor** | Inherited from UC-22 (M-7): Learner. The gate is evaluated by the Scheduler «timer» through the `sprint_gate_check` job. |
| **Secondary Actors** | — |
| **Trigger** | At extension point **EP-FA** of UC-22: attempt 1 of the sprint's knowledge check is submitted. |
| **Relationships** | «extend» → UC-22 (R-06). Extension point **EP-SUM Sprint closed** → UC-24 Post Sprint Summary (R-07). |

**Pre-conditions**
1. A `sprint_gate_check(enrollment, sprint N)` job is due.
2. Every required story and every incident of Sprint N is Done (the check is only delivered then, FR-78, and no event fires after that point, FR-72).
3. Attempt 1 of Sprint N's knowledge check is submitted.

**Post-conditions**
1. Sprint N is closed with its close time (wall-clock and business), completed points (velocity input, FR-32) and a `sprint_closed` Decision Log entry.
2. **Next sprint exists:** unfinished non-required items (Buffer tasks, Bug tickets) are carried over to Sprint N + 1 in their current column (I-13); the enrollment's current sprint is N + 1; Sprint N + 1 is started; a `sprint_planning` job exists (now if on shift, else next shift start); the operational events of Sprint N + 1 are scheduled (I-72).
3. **Final sprint:** the enrollment is Completed; its remaining timed jobs are cancelled; a `simulation_completed` Decision Log entry exists; its records become read-only (FR-30, §2.1.3).
4. A `sprint_closed` metric input with attempt 1's percentage exists and a `metric_recompute` job is ensured (MT-6; on the final sprint the recompute also sets the portfolio status to Completed, I-80).
5. The learner is notified of the sprint transition or the completed simulation (FR-105).
6. If FR-33 is enabled [C], a `sprint_summary` job exists (EP-SUM → UC-24).

**Main Success Scenario**
1. The Scheduler claims the `sprint_gate_check` job `[SprintGateCheckHandler → KanbanSvc.checkSprintGate]`.
2. The system reads Sprint N and Sprint N + 1 and locks the enrollment and both sprints (ranks 40 → 50).
3. The system re-reads Sprint N under the lock and confirms that it is still active.
4. The system evaluates the gate from the sprint's tickets and the knowledge-check status: required stories Done, incidents Done, attempt 1 submitted `[SprintGateSpec]`. Time is never an input; Overdue tickets never block (ADR-003).
5. The gate passes; the system closes Sprint N and appends the `sprint_closed` Decision Log entry.
6. Sprint N + 1 exists, so the system carries over the unfinished non-required items, advances the enrollment to Sprint N + 1 and starts it; its start time is the origin of its event windows.
7. The system schedules sprint planning for Sprint N + 1 (UC-19).
8. **[EP-SUM]** If the sprint summary is enabled [C], the system schedules the `sprint_summary` job → UC-24.
9. The system notifies the learner that Sprint N is complete.
10. The job commits. In the same transaction EventSvc schedules Sprint N + 1's operational events (at most 2, each at a random time inside its authored window) and MetricsSvc appends the `sprint_closed` input and ensures the recompute.
11. After commit, `sprint.closed`, `sprint.started` and the notification are pushed; the board shows the new sprint's goal once planning runs.

**Alternative Flows & Exceptions**
- **A1 — Final sprint** *[Alt]* (step 6): no Sprint N + 1 exists. The system marks the enrollment Completed, cancels its remaining timed jobs (inactivity check, deadline checks, nudges, peer progress, status posts, standup prompts) and appends `simulation_completed`; unfinished non-required items stay as they are in the record. Steps 7 and 10 (event scheduling) do not apply; the learner is notified that the simulation is completed, and the Completed enrollment becomes eligible for Tier-2 booking (UC-45).
- **A2 — Gate not passed** *[Alt]* (step 4): a condition is still unmet (e.g. attempt 1 not finished). No change; the result names the unmet conditions. The gate is checked again when the last condition is met.
- **A3 — Sprint already closed** *[Alt]* (step 3): an earlier gate job closed it. No change; the job completes (idempotent, ADR-023).
- **A4 — Enrollment Paused** *[Alt]* (step 1): the gate job is not suspended (CD-18b), so a sprint whose last condition was met can still close; every job it schedules is business- or shift-timed and suspends itself until the enrollment resumes.
- **A5 — Lost lease** *[Exc]* (step 10): everything rolls back and the job is retried.
- **A6 — Gate triggered by a ticket reaching Done** *[Alt]*: the same job kind is also inserted when a story or incident reaches Done (UC-20 A3, UC-33); since the knowledge check is only delivered after the last of them, the gate always closes on the attempt-1 submission.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-30, FR-76, FR-78, FR-28, FR-29, FR-32 [S], FR-33 [C], FR-71, FR-72, FR-81, FR-83, FR-105; Appendix B MT-6 |
| Non-functional / constraints | NFR-08, NFR-19 |
| User interface | UI-29, UI-56 · Screens SCR-02, SCR-05, SCR-13 |
| Sequence diagrams | **SEQ-43 ① Sprint Completion Gate & Transition (Core)** · SEQ-40 ① (event scheduling, Core) · SEQ-44 (recompute, Core) |
| Design elements | `SprintGateCheckHandler` (CD-18b) · `KanbanSvc.checkSprintGate`, `SprintGateSpec`, `CarryOverPolicy`, `Sprint.close` / `start` (CD-13c) · `EnrollSvc.complete` / `advanceSprint` (CD-26c, I-78) · `EventSvc.scheduleEvents` (I-72) · `MetricsSvc` handlers (I-45, I-80) · ADR-003, ADR-023, ADR-029, ADR-033 |

---

### UC-24: Post Sprint Summary

| Field | Value |
|---|---|
| **ID & Name** | UC-24: Post Sprint Summary |
| **Package & Priority** | Package C · Sprint & Kanban · Could Have [C] |
| **Primary Actor** | Inherited from UC-23 (M-7): Learner. The summary is posted by the Scheduler «timer» through the `sprint_summary` job. |
| **Secondary Actors** | Scrum Master (AI agent) |
| **Trigger** | At extension point **EP-SUM** of UC-23: a sprint closed and the sprint summary is enabled. |
| **Relationships** | «extend» → UC-23 (R-07). |

**Pre-conditions**
1. Sprint N is closed (UC-23) and FR-33 is enabled for the simulation.
2. A `sprint_summary(N)` job is due at the next business instant (on shift).

**Post-conditions**
1. A Scrum Master message in #general summarizes Sprint N with deterministic figures — completed story points, events handled, review rounds — and invites an optional retrospective note (FR-33).
2. If the learner writes a retrospective note, it is stored as the learner's reply in #general (§8.1 DN-9).

**Main Success Scenario**
1. The Scheduler claims the `sprint_summary` job `[SprintSummaryHandler]`.
2. The system runs a Scrum Master turn whose context contains Sprint N's deterministic figures: completed points, events handled and review rounds.
3. The Scrum Master writes the prose around those figures; the numbers come from the context, not from the model.
4. The system posts the message in #general with an invitation to add an optional retrospective note, marked with the "AI" badge.
5. The job commits; `message.created` is pushed.
6. Optionally the learner replies with a retrospective note (UC-36).

**Alternative Flows & Exceptions**
- **A1 — Off shift or Paused** *[Alt]* (step 1): the job is suspended and runs at the next shift start or after the enrollment resumes.
- **A2 — LLM fails** *[Exc]* (steps 2 – 3): after one repair the system posts a deterministic summary card with the same figures and the invitation (FR-59).
- **A3 — Learner does not reply** *[Alt]* (step 6): no effect on any metric or gate; the note is optional.
- **A4 — Final sprint** *[Alt]*: the summary is posted for the final sprint as well.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-33 [C], FR-54, FR-56, FR-59, FR-65 |
| Non-functional / constraints | SF-10 |
| User interface | UI-06, UI-43 · Screen SCR-07 |
| Sequence diagrams | **SEQ-43 ② (Core)** · SEQ-03 (agent turn, Core) |
| Design elements | `SprintSummaryHandler` «C» (CD-18b) · `AgentOrchestrator`, `ContextBuilder` (CD-17b) · ADR-010 |

---

## 7. Package D — Code Workspace

### UC-25: Edit Code

| Field | Value |
|---|---|
| **ID & Name** | UC-25: Edit Code |
| **Package & Priority** | Package D · Code Workspace · Must Have [M] (stale-save dialog FR-38 [S]; paste telemetry FR-88 [C]) |
| **Primary Actor** | Learner |
| **Secondary Actors** | — |
| **Trigger** | The learner opens a ticket in the editor, or reloads the editor page. |
| **Relationships** | None. |

**Pre-conditions**
1. The learner is authenticated, owns the enrollment and the workspace is unlocked.
2. The ticket has a working copy (it was pulled at least once, UC-15). A Bug ticket with a parent uses its parent's working copy.

**Post-conditions**
1. Every accepted save is stored in PostgreSQL as one row per modified file with a new file revision, and the working copy's `stateVersion` has increased (ADR-024).
2. A reload restores the last saved state (FR-37).
3. Any accepted save after a passing test run disables Submit PR until a new run on the current state passes (FR-43).
4. Each accepted save counts as learner activity (FR-69).
5. [C] Pastes longer than 200 characters are recorded per working copy (FR-88).

**Main Success Scenario**
1. The learner opens the ticket in the editor (SCR-06) `[GET /api/tickets/{id}/working-copy → WorkspaceRouter.openWorkingCopy → SnapshotSvc.workingCopyView]`.
2. The system checks ownership and the workspace gate, reads the base `main` revision's manifest, reads the unchanged files from object storage (immutable, cached per revision) and overlays the learner's changed files.
3. The system returns the file tree, contents, per-file revisions and read-only flags; the editor shows the files in tabs with syntax highlighting, line numbers and bracket matching, the header names the ticket and the base `main` revision, and read-only files carry a lock icon (FR-34, UI-30, UI-31).
4. The learner edits a file; the status bar shows "Unsaved" (UI-09).
5. Two seconds after the last change, or when the editor loses focus, the client saves the file with the file revision it was edited from; the indicator shows "Saving" `[PUT /api/working-copies/{id}/files → SnapshotSvc.saveFile]`.
6. The system checks ownership, locks the enrollment and the working copy (ranks 40 → 82), and checks that the path is not read-only and that the SF-08 limits hold (file ≤ 1 MB, ≤ 200 files, repository ≤ 10 MB).
7. The system checks that the stored file revision equals the one the client edited from `[StaleSaveCheck]`.
8. The system stores the content with revision + 1, increases `stateVersion`, records learner activity and commits (conditional `UPDATE … WHERE revision = expected`).
9. The system answers 200 with the new revision; the indicator shows "Saved".
10. Steps 4 – 9 repeat while the learner works. The learner may format a document on demand (Shift + Alt + F) or save at once with Ctrl / ⌘ + S (UI-69).

**Alternative Flows & Exceptions**
- **A1 — Newer save from another tab** *[Exc]* (step 7) [S]: 409 `StaleSave`. A dialog shows when and from which session the newer version was saved and offers "Reload latest" (the client reads the current file through `fileView`) or "Overwrite" (the client resends the content against the current revision) (FR-38, UI-33). Resume at step 4 or step 6.
- **A2 — Read-only file** *[Exc]* (step 6): 403 `ReadOnlyFile`; the editor never accepts edits to such files, so this happens only for crafted requests.
- **A3 — Size limit exceeded** *[Exc]* (step 6): 413 `RepoLimitExceeded` naming the limit; the indicator stays "Unsaved" and the error-catalog message explains the limit (SF-08, NFR-22).
- **A4 — Save fails on the network** *[Exc]* (step 5): the indicator stays "Unsaved" and the client retries the save; the last saved state on the server is unchanged.
- **A5 — Large paste** *[Alt]* (step 4) [C]: a paste of more than 200 characters is reported and appended to the paste log (insert only, no lock) `[POST /api/working-copies/{id}/pastes → SnapshotSvc.recordPaste]`; the count appears on the portfolio as an informational signal and is part of no score (FR-88).
- **A6 — First save of a file** *[Alt]* (step 7): a file never changed before has no row; its first save creates the row with revision 1.
- **A7 — `main` advanced** *[Alt]* (step 3): the editor header shows the "Update from main" banner → UC-27.
- **A8 — Workspace locked or another learner's copy** *[Exc]* (step 2): 403 `WorkspaceLocked` (UC-11 A1) or CX-5.
- **A9 — Viewport too small** *[Exc]* (step 1): UC-14 A2.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-34, FR-35, FR-36, FR-37, FR-38 [S], FR-43, FR-69, FR-88 [C], FR-17 |
| Non-functional / constraints | SF-08, NFR-01 (workspace LCP), NFR-22 |
| User interface | UI-08, UI-09, UI-30, UI-31, UI-33, UI-68, UI-69 · Screen SCR-06 |
| Sequence diagrams | **SEQ-22 Edit Code: Autosave, Restore & Stale-Save Detection (Core)** |
| Design elements | `WorkspaceRouter.openWorkingCopy` / `file` / `saveFile` / `recordPaste` (CD-28b, I-62) · `SnapshotSvc.workingCopyView` / `fileView` / `saveFile` / `recordPaste` (CD-26c, I-62, I-63) · `WorkingCopy`, `WorkingCopyFile`, `StaleSaveCheck`, `RepoLimits`, `PasteLog` (CD-14a/b) · ADR-024 |

---

### UC-26: Run Visible Tests

| Field | Value |
|---|---|
| **ID & Name** | UC-26: Run Visible Tests |
| **Package & Priority** | Package D · Code Workspace · Must Have [M] |
| **Primary Actor** | Learner |
| **Secondary Actors** | — (the sandbox runner is an internal component, SDD_02 M-5) |
| **Trigger** | The learner selects "Run Tests" or presses Ctrl / ⌘ + Enter. |
| **Relationships** | None. |

**Pre-conditions**
1. The learner is authenticated, owns the working copy and the workspace is unlocked.
2. The learner has fewer than 20 runs in the last 10 minutes (FR-40).

**Post-conditions**
1. A visible test run exists with the working copy's `stateVersion` at request time and a frozen copy of its changed files, so later edits do not change what is tested.
2. The run has a terminal result: per-test pass/fail, stack traces, duration and one terminal status (Passed, Failed, Time Limit Exceeded, Out of Memory, Process Limit, Output Truncated) (FR-41).
3. If the run passed **and** the code has not changed since the request, Submit PR is enabled (FR-43).
4. The request counts as learner activity (FR-69).

**Main Success Scenario**
1. The learner selects "Run Tests"; the client first flushes any pending autosave (UC-25 step 5).
2. The client sends the run request `[POST /api/working-copies/{id}/runs → WorkspaceRouter.runVisibleTests → SnapshotSvc.requestVisibleRun]`.
3. The system checks ownership and applies the rolling limit of 20 runs per learner per 10 minutes `[RateLimiter.hit(visible_runs)]`.
4. The system locks the enrollment and the working copy (40 → 82), creates the run as Queued with the current `stateVersion` and the frozen files, records learner activity and inserts a `visible_run` job in the unified job table (ADR-021).
5. The system computes the queue position from the same table and commits.
6. The system answers 202 Accepted with the run id, the queue position and the runs left in the window; the button shows "Queued #n" and the remaining runs (UI-34).
7. The client polls every 2 seconds; the button shows "Queued #n", then "Running" with the elapsed time once the worker has claimed the job `[WorkspaceRouter.runStatus → SnapshotSvc.runStatus]`.
8. When one of the 10 container slots is free, the worker starts an ephemeral, network-less container from the track image (`fe-node` or `be-python`), mounts the frozen files and the visible suite read-only, and runs the suite under the SF-01 – SF-04 limits; the container is destroyed afterwards (SEQ-02).
9. In the result transaction the system completes the run; it passed and its `stateVersion` equals the working copy's current one, so the system enables Submit PR `[SnapshotSvc.recordRun · WorkingCopy.recordPassingRun]`.
10. After commit the system pushes `test_run.completed` over the WebSocket.
11. The console shows each test with a pass or fail icon and a text label, collapsible failure details with stack traces, the total duration and the terminal status; Submit PR becomes enabled (UI-35, UI-36).

**Alternative Flows & Exceptions**
- **A1 — Rate limit reached** *[Exc]* (step 3): 429 with `Retry-After`; "Run Tests" is disabled with a countdown (UI-34). No run is created.
- **A2 — Tests fail** *[Alt]* (step 9): status Failed; failed assertions are shown in red with a text label; Submit PR stays disabled.
- **A3 — Limit status** *[Alt]* (steps 8 – 9): CPU time over 15 s or wall time over 20 s → Time Limit Exceeded; memory over 256 MB → Out of Memory; more than 64 processes → Process Limit. Submit PR stays disabled (SF-01).
- **A4 — Output over 64 KB** *[Alt]* (step 11): output is cut at 64 KB and the console shows the truncation notice (FR-41, SF-04).
- **A5 — Code changed after the request** *[Alt]* (step 9): the run passed but the working copy was saved since; Submit PR stays disabled with the reason "Run the tests again on the current code" (FR-43).
- **A6 — Sandbox infrastructure failure** *[Exc]* (step 8): the job is retried with backoff (at most 3 attempts for sandbox runs, ADR-023); after the last attempt the console shows "The test run could not be completed. Please run it again." (NFR-22).
- **A7 — Push missed** *[Alt]* (step 10): the 2-second poll reads the terminal state, or the reconnect resync delivers it (CX-7).
- **A8 — Faulty learner code** *[Alt]* (step 8): an infinite loop, fork bomb, memory bomb or output flood ends within its limit with the matching status; other learners' runs are not affected (NFR-09).
- **A9 — Another learner's working copy** *[Exc]* (step 3): CX-5.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-35, FR-39, FR-40, FR-41, FR-43, FR-68, FR-69 |
| Non-functional / constraints | SF-01, SF-02, SF-03, SF-04, NFR-04, NFR-05, NFR-09, NFR-14, NFR-22 |
| User interface | UI-34, UI-35, UI-36, UI-69 · Screen SCR-06 |
| Sequence diagrams | **SEQ-23 Run Visible Tests (Core)** · SEQ-02 Sandbox Run Execution (Core) · SEQ-01 (Core) |
| Design elements | `WorkspaceRouter.runVisibleTests` / `runStatus` (CD-28b) · `SnapshotSvc.requestVisibleRun` / `runStatus` / `recordRun` (CD-26c) · `VisibleTestRun`, `RunFile`, `RunOutcome`, `SandboxRunner` (CD-15a/b) · `SandboxRunHandler` (CD-18b) · `RateLimiter` rule `visible_runs` (CD-25a) · ADR-006, ADR-020, ADR-021, ADR-023 |

---

### UC-27: Update Working Copy from main

| Field | Value |
|---|---|
| **ID & Name** | UC-27: Update Working Copy from main |
| **Package & Priority** | Package D · Code Workspace · Must Have [M] |
| **Primary Actor** | Learner |
| **Secondary Actors** | — |
| **Trigger** | `main` advanced (a QA-passed merge, UC-33, or an authored event patch, UC-42); the learner is notified and selects "Update from main". |
| **Relationships** | Extension point **EP-CF Conflicting files** → UC-28 Resolve File Conflicts (R-08), condition: a file changed both in the working copy and in the new `main`. |

**Pre-conditions**
1. The learner is authenticated, owns the working copy and the workspace is unlocked.
2. The working copy's base revision is behind the current `main` head; the system marked it stale and notified the learner when `main` advanced (FR-42).

**Post-conditions**
1. The working copy's base is the current `main` head.
2. Files changed only on `main` now come from the new `main`; files changed only by the learner keep the learner's content.
3. Files changed on both sides are listed for resolution (EP-CF → UC-28).
4. The stale mark and the banner are cleared; `stateVersion` has increased, so Submit PR stays disabled until a new passing run (FR-43).

**Main Success Scenario**
1. When `main` advances, the system marks the learner's active working copies stale and notifies the learner ("update from main"); the editor header shows the "Update from main" banner (UI-31) `[MainAdvanced → WorkingCopy.markStale]`.
2. The learner selects "Update from main"; the client first flushes any pending autosave.
3. The system checks ownership and the workspace gate and locks the working copy `[POST /api/working-copies/{id}/update-from-main → SnapshotSvc.updateFromMain]`.
4. The system compares the files changed on `main` since the working copy's base with the files the learner changed.
5. Files changed only on `main` are taken from the new `main`; files changed only by the learner are kept.
6. No file changed on both sides: the system moves the base to the current head, clears the stale mark, increases `stateVersion` and commits.
7. The editor reloads the working copy, the banner disappears, and the learner runs the tests again (UC-26) before submitting.

**Alternative Flows & Exceptions**
- **A1 — Conflicting files** *[Alt]* (step 6, **EP-CF**): one or more files changed on both sides. The system rebases every other file, moves the base and returns the conflict set; → UC-28. Line-level automatic merge is out of scope (L-3).
- **A2 — `main` advanced again meanwhile** *[Alt]* (step 4): the lock serializes the update with the merge; the comparison uses the newest head.
- **A3 — Already up to date** *[Alt]* (step 3): the base equals the head; the system says so. No change.
- **A4 — Learner ignores the banner** *[Alt]* (step 2): allowed; the learner keeps working on the old base, but a PR can only be submitted on the current `main` (UC-29 refuses with 409 `BaseBehindMain`).
- **A5 — The ticket has an open PR** *[Alt]*: open PRs are re-validated automatically (UC-35); a PR that no longer applies returns as "Needs Update", and after this update the learner resubmits. A resubmission that only moves the base of an approved PR keeps its approval (FR-47(i)).
- **A6 — Workspace locked or another learner's copy** *[Exc]* (step 3): 403 `WorkspaceLocked` or CX-5.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-42, FR-43, FR-47(i), FR-49, FR-105 |
| Non-functional / constraints | L-3 (§2.3.3) |
| User interface | UI-31, UI-32, UI-56 · Screen SCR-06 |
| Sequence diagrams | SEQ-31 (re-validation and update from `main`, Core) · SEQ-30, SEQ-40 (`main` advances, Core) |
| Design elements | `WorkspaceRouter.updateFromMain` (CD-28b) · `SnapshotSvc.updateFromMain(learnerId, copyId)` (CD-26c, I-63) · `WorkingCopy.markStale` / `updateFromMain`, `MergeCandidate`, `ConflictSet` (CD-14a/b) · `MainAdvanced` handlers (I-34) · ADR-005, ADR-024 |

---

### UC-28: Resolve File Conflicts

| Field | Value |
|---|---|
| **ID & Name** | UC-28: Resolve File Conflicts |
| **Package & Priority** | Package D · Code Workspace · Must Have [M] |
| **Primary Actor** | Inherited from UC-27 (M-7): Learner |
| **Secondary Actors** | — |
| **Trigger** | At extension point **EP-CF** of UC-27: the update from `main` found files changed on both sides. |
| **Relationships** | «extend» → UC-27 (R-08). |

**Pre-conditions**
1. UC-27 moved the working copy onto the new `main` head and returned a non-empty conflict set.
2. The learner is authenticated and owns the working copy.

**Post-conditions**
1. Every conflicting file has a recorded resolution: **Keep Mine** (the learner's content stays as a modified file over the new base), **Take main** (the learner's change to the file is dropped and the file is the new `main` version) or **Edit Manually** (the learner's combined content is saved as a modified file).
2. `stateVersion` has increased with each resolution, so Submit PR stays disabled until a new passing run (FR-43).
3. When the last file is resolved, the resolution view closes.

**Main Success Scenario**
1. The system shows the resolution view: each conflicting file with a side-by-side comparison of the learner's version and the new `main` version, and three actions: Keep Mine, Take main, Edit Manually (UI-32).
2. The learner selects a file and an action.
3. For **Keep Mine** the system keeps the learner's content; for **Take main** it removes the learner's change so the file reads from the new base; for **Edit Manually** it opens the file in the editor with both versions visible, and the learner combines them and saves under the UC-25 rules `[WorkingCopy.resolve(path, keep_mine | take_main | edit_manually)]`.
4. The system records the resolution for the file, increases `stateVersion` and commits.
5. Steps 2 – 4 repeat until every conflicting file is resolved; the view closes.
6. The learner runs the visible tests on the result (UC-26) before submitting a PR.

**Alternative Flows & Exceptions**
- **A1 — Learner leaves with files unresolved** *[Alt]* (step 5): resolutions already made are kept; the view reopens at the next visit with the remaining files. While a file is unresolved the learner cannot submit a PR (§8.1 DN-11).
- **A2 — File deleted on one side** *[Alt]* (step 3): if `main` deleted a file the learner changed, Take main deletes it and Keep Mine keeps the learner's file; if the learner deleted a file `main` changed, Keep Mine keeps the deletion and Take main restores the `main` version.
- **A3 — Size limit** *[Exc]* (step 3): Keep Mine or a manual edit that would break SF-08 is refused with 413, as UC-25 A3.
- **A4 — Resolved in another tab** *[Exc]* (step 4): the stale-save rule of UC-25 A1 applies; the view refreshes.
- **A5 — No automatic line merge** *[Alt]* (step 3): the system never merges lines itself (L-3); combining changes is always the learner's manual edit.

**Requirements & Design Traceability**

| Type | References |
|---|---|
| Functional requirements | FR-42, FR-38 [S], FR-43 |
| Non-functional / constraints | L-3 (§2.3.3), SF-08 |
| User interface | UI-32, UI-33 · Screen SCR-06 |
| Sequence diagrams | SEQ-31 (Core; conflict set returned by `updateFromMain`) |
| Design elements | `WorkingCopy.resolve`, `ConflictSet`, `WorkingCopyFile.resolution` (CD-14b) · enum `FileResolution` (CD-03a) · `WorkspaceRouter.resolveConflict` (CD-28b, I-84) · `UnresolvedConflicts` 409 (I-85) |

---

## 8. Open Points for Team Confirmation

These are interpretations used above where the SRS and the locked design are silent, plus one proposed change. **Status: all confirmed by the team on 2026-11-22.** DN-1 – DN-12 stand as written; DN-1, DN-6, DN-8 and DN-11 are realised in SDD_04b9 as amendments I-83 – I-85; Q-1 option (b) is applied as SRS v1.1 rev. h.

### 8.1 Interpretations (no SRS change)

| # | Interpretation | Used in |
|---|---|---|
| DN-1 | Registering an email that already exists returns **409** with a new error-catalog entry `EmailTaken` that offers sign-in and password reset. (FR-06 requires a neutral answer only for password reset.) | UC-01 A2 |
| DN-2 | Logout is idempotent: with a missing, expired or revoked refresh cookie the system still answers 204 and expires both cookies. | UC-02 A11 |
| DN-3 | A new verification-link or reset request invalidates the account's earlier unused tokens of the same kind. | UC-01 A3, UC-04 A4 |
| DN-4 | One pending data-export request per learner; a second request returns the pending one. The download link is time-limited (default 24 hours, configurable). | UC-07 A3, step 5 |
| DN-5 | A federated-only account (no password) re-authenticates for deletion through its identity provider (UC-03). | UC-07 pre-condition 2 |
| DN-6 | **Design gap:** CD-28 has no routes yet for the notification centre (list, mark read, mark all read, digest preference) or for per-file conflict resolution. Proposed for Detailed Design: a `NotificationRouter` «boundary» (`list`, `markRead`, `markAllRead`, `setDigest`) and `WorkspaceRouter.resolveConflict(copyId, path, resolution, content [0..1])`, following CD-28 R-1 – R-5. **Realised:** I-83, I-84 (SDD_04b9). | UC-08, UC-28 |
| DN-7 | The `sprint_planning` job (SEQ-18, deferred) also schedules the first `peer_progress` job of each peer ticket and the `deadline_check` job of each learner ticket of the sprint. | UC-19 step 5, UC-20, UC-21 |
| DN-8 | One standup answer per prompt; a prompt stays answerable until the next prompt is issued. | UC-18 A1, A2 |
| DN-9 | The FR-33 retrospective note is the learner's reply in #general; no separate entity is stored. | UC-24 |
| DN-10 | A ticket is marked Overdue at most once and gets at most one PM nudge per missed deadline. | UC-21 A5 |
| DN-11 | Submit PR is unavailable while any conflicting file of the working copy is unresolved. | UC-28 A1 |
| DN-12 | Profile edits from two tabs: the last save wins (the profile carries no revision number). | UC-05 A5 |

### 8.2 Approved change (applied as SRS v1.1 rev. h)

**Q-1 — Withdraw during onboarding.** The §2.1.3 enrollment state diagram allows Withdrawn only from Active or Paused. An enrollment in Onboarding still counts toward the FR-14 limit of two active enrollments (SEQ-13 counts Onboarding, Active and Paused), so a learner with two unfinished onboardings cannot free a slot.

| Option | Effect |
|---|---|
| (a) Keep as is | UC-13 A3 stays a 409; an unwanted onboarding enrollment occupies a slot until it is completed. |
| (b) **Recommended:** add `Onboarding --> Withdrawn` | SRS §2.1.3 state diagram gains one transition (Document Diff below); `EnrollmentLifecycle` (CD-12a) gains the rule; UC-13 pre-condition 2 and A3 change. No job exists yet in Onboarding, so nothing needs cancelling. |

Document Diff for option (b), **approved and applied 2026-11-22 (SRS rev. h)**:
- **Location:** SRS §2.1.3, enrollment state diagram.
- **Old text:** `Active --> Withdrawn: Learner withdraws (Should Have)` · `Paused --> Withdrawn: Learner withdraws (Should Have)`
- **New text:** the same two lines plus `Onboarding --> Withdrawn: Learner withdraws (Should Have)`
- **Rationale:** FR-15 allows withdrawal from "an enrollment" and FR-14 counts onboarding enrollments, so without this transition a learner can be locked out of new enrollments.

## 9. Coverage

### 9.1 Use case → requirement coverage (Part 1)

| UC | Priority | Primary FRs | Core SEQ |
|---|---|---|---|
| UC-01 | M | FR-01, FR-02 | — (SEQ-07 deferred) |
| UC-02 | M | FR-03, FR-04, FR-05, FR-09 | SEQ-08 |
| UC-03 | S | FR-07 [S], FR-08 [C] | — (SEQ-09 deferred) |
| UC-04 | M | FR-06 | — (SEQ-10 deferred) |
| UC-05 | M | FR-10 | SEQ-08 ② |
| UC-06 | M | FR-19, FR-64 | SEQ-14 ④ (SEQ-11 deferred) |
| UC-07 | M | FR-11 | — |
| UC-08 | M | FR-105, FR-106 [S] | SEQ-05 |
| UC-09 | M | FR-12 | SEQ-13 ① |
| UC-10 | M | FR-13, FR-14 | SEQ-13 ② |
| UC-11 | M | FR-16, FR-17 | SEQ-14 |
| UC-12 | S | FR-18 [S] | SEQ-14 ③ |
| UC-13 | S | FR-15 [S] | — |
| UC-14 | M | FR-20, FR-21, FR-27, FR-32 [S] | SEQ-05, SEQ-16 |
| UC-15 | M | FR-22, FR-23 [S], FR-36 | SEQ-16 |
| UC-16 | M | FR-24 | SEQ-17 ①②④ |
| UC-17 | M | FR-25 | SEQ-17 ③ |
| UC-18 | S | FR-31 [S] | — |
| UC-19 | M | FR-29 | — (SEQ-18 deferred) |
| UC-20 | M | FR-26, FR-61 [S] | SEQ-19 |
| UC-21 | M | FR-28 | — |
| UC-22 | M | FR-78 – FR-81 | SEQ-42 |
| UC-23 | M | FR-30, FR-76 | SEQ-43 ① |
| UC-24 | C | FR-33 [C] | SEQ-43 ② |
| UC-25 | M | FR-34 – FR-38, FR-88 [C] | SEQ-22 |
| UC-26 | M | FR-39 – FR-41 | SEQ-23, SEQ-02 |
| UC-27 | M | FR-42 | SEQ-31 |
| UC-28 | M | FR-42 | SEQ-31 |

**Module check.** Every FR of Modules 1 – 4 (FR-01 – FR-42) is the primary requirement of at least one use case in this part, and FR-78 – FR-81, FR-105 and FR-106 are covered here as well, matching the SDD_02 §6 module table.

### 9.2 Validation record

| Check | Result |
|---|---|
| Use cases specified | 28 / 28 (UC-01 – UC-28), none summarized or skipped |
| The nine template fields present in every use case | 28 / 28 |
| ID, name, package, priority and actors match SDD_02 §5 | 28 / 28 |
| «include» / «extend» relationships and extension points match SDD_02 §4 (R-01 – R-08) | 8 / 8 |
| Every FR, NFR, UI, SCR, SF and SI id cited exists in SRS v1.1 rev. h | yes (scripted check) |
| Every Core SEQ cited exists in the SDD_03 catalogue; every deferred SEQ is one the index reserves | yes |
| Alternative flows labelled A1 … per use case, each with its branch step and outcome | yes |

## 10. SRS and Design Impact

| Item | Artifact | Change |
|---|---|---|
| Q-1 (b) | `WorkSim_SRS_v1.1.md` §2.1.3 | `Onboarding --> Withdrawn` added; Revision History rev. h (22 Nov 2026). Requirement counts unchanged. |
| DN-6 | `SDD_04b9` CD-28a / CD-28b | I-83 `NotificationRouter` (12th CD-28 class, 442 total); I-84 `WorkspaceRouter.resolveConflict` |
| DN-1, DN-8, DN-11 | `SDD_04b9` §5 | I-85 error codes `EmailTaken`, `AlreadyAnswered`, `UnresolvedConflicts` (409) |
| — | ADRs, schema, ERD, Data Dictionary | No change: `EnrollmentLifecycle` (CD-12a) already allows onboarding → withdrawn; the notification and resolution columns already exist. |

