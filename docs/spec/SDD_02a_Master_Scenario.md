# WorkSim — SDD §2a: Master Scenario (Narrative)
 
> **Milestone:** Week 7 — Preliminary Design · companion to Deliverable 2 (`SDD_02_Master_Use_Case.md`, rev. 5) · **Status:** Draft for team review
> **Baseline:** `WorkSim_SRS_v1.1.md` (rev. f) · `ARCHITECTURE.md` (ADR-001 – ADR-029) · `SDD_02_Master_Use_Case.md` (55 use cases)
> **Conventions:** Use case IDs appear in parentheses the first time the story exercises them. The simulation, ticket IDs and people are illustrative; all behaviour follows the baseline documents. §3 maps every use case to the section that exercises it.
 
## 1. Cast
 
| Character | Role in the scenario | Actor in SDD_02 |
|---|---|---|
| Learner | Recent CS graduate in Cairo, Backend track | Learner |
| Administrator | WorkSim platform operator | Administrator |
| Recruiter | Technical recruiter at a software company | Recruiter (public, no account) |
| Center Proctor | Proctor at an authorized testing center in Heliopolis | Center Proctor (Could Have) |
| The simulation clock and job table | Starts every timed and system-triggered action | «timer» Scheduler |
| PM, PO, Scrum Master, Senior Tech Lead, Frontend Peer Developer, QA Automation, Technical Mentor | The AI squad, each labelled "AI" | «system» secondary actors |
| Email Service, Google Identity | External services | External secondary actors |
 
## 2. The Master Scenario
 
### 2.1 Before the Learner Arrives
 
The story begins before any learner joins. The Administrator signs in to the Admin Console (UC-02) to prepare a new release of the *QuickBite Orders* simulation, a three-sprint project about a restaurant ordering service. The Administrator edits the draft content: the tickets and their business-time durations, the starter code, the visible and hidden test suites, the reference solutions, the six Project Genesis artifacts, the sprint quiz banks, the operational-event scripts, and the persona prompts of every agent. When the Administrator clicks Publish, a confirmation dialog shows how many enrollments are still pinned to the previous version and warns that publishing cannot be undone. The Administrator confirms, and WorkSim stores version 3 as an immutable release (UC-51). Learners who started on version 2 are not affected and keep the content they began with. The publication is written to the append-only audit log together with the Administrator's identity, the time, and the IP address of the request.
 
### 2.2 Joining the Platform
 
The Learner graduated in computer science a few months ago. Every junior job the Learner applies for asks for experience the Learner does not have yet. The Learner opens WorkSim and registers with a full name, an email address and a password (UC-01). While the password is being typed, a live checklist ticks off each rule of the policy: at least eight characters, one uppercase letter, one digit, and one special character. The server stores only an Argon2id hash of the password, and the Email Service sends a single-use verification link that is valid for 24 hours.
 
The Learner logs in before opening the verification email. Sign-in works, but a persistent banner states that the email address is unverified and that enrollment stays locked until it is confirmed. The Learner presses "Resend link"; the button is then disabled behind a 60-second countdown. The Learner opens the newest email and clicks the link, and the banner disappears. The session is kept in HTTP-only cookies, so it survives page reloads and new tabs until the Learner logs out or the refresh token expires.
 
A week later the Learner tries "Continue with Google" (UC-03). WorkSim runs the OAuth 2.0 authorization-code flow with PKCE, and Google returns a verified identity whose email matches the existing account. WorkSim will not link the two silently and asks for the WorkSim password first. The Learner has forgotten it and chooses "Forgot password" (UC-04). The confirmation on the screen is deliberately neutral; it would read the same if the email were unknown. The reset link in the inbox works once and expires after 15 minutes. When the new password is set, WorkSim revokes all of the Learner's existing sessions. The Learner completes the Google link with the new password, and from then on either sign-in method works.
 
Before starting, the Learner fills in the profile (UC-05): a short bio, skill tags for Python and SQL, an avatar, a GitHub link, and the timezone Africa/Cairo. The bell icon in the top bar shows the first in-app notification, a welcome message (UC-08). In the settings, the Learner leaves the optional daily email digest switched on.
 
### 2.3 Enrollment and Project Genesis
 
The Learner opens the Simulation Catalog (UC-09) and filters it by the Backend track and Intermediate difficulty. The results update without a page reload. The *QuickBite Orders* card shows the food-delivery domain, both tracks, three estimated sprints, the expected baseline competencies, and the track languages. When the Learner clicks Enroll (UC-10), a dialog summarizes the choice: Python 3.11 and FastAPI, tested with pytest and httpx against an in-memory SQLite database, linted with ruff. It also states that the track cannot be changed later and that a learner may hold at most one active enrollment per simulation and two in total. The Learner confirms.
 
In one step, WorkSim creates the enrollment pinned to version 3. It initializes the enrollment repository's protected `main` revision from the starter code, seeds the Sprint 1 backlog, and creates the channels #general, #dev-team, #qa-testing and the Learner's private #mentor channel. It also assembles the squad: the Project Manager, Product Owner, Scrum Master, Senior Tech Lead, QA Automation and Technical Mentor agents, plus a Frontend Peer Developer, because a Backend learner always works next to a peer from the complementary track. The enrollment starts in the Onboarding state. Any attempt to open the workspace now redirects the Learner to the onboarding stepper.
 
Project Genesis (UC-11) tells the story of how the project came about, in six read-only stages. In the first, the stakeholder describes why the restaurant chain needs online ordering. In the second, a business analyst's BPMN 2.0 diagram shows the order-to-delivery process. It is a pre-rendered SVG that the Learner can zoom, pan and open full-screen, and a "View as text" toggle shows the same process as prose. The third stage is an excerpt of the project's SRS. The fourth shows the Project Manager's tasks, milestones and time and cost estimates. The fifth is the Product Owner's Product Backlog Flat File with user stories, acceptance criteria and calculation rules such as how the delivery fee is computed. The sixth is the Scrum Master's Sprint 1 backlog. Each "Confirm & Continue" button becomes active only after the Learner has scrolled to the end of the stage, and the server accepts confirmations strictly in order, so no stage can be skipped.
 
The last step asks the Learner to set the shift window (UC-06). The Learner keeps Africa/Cairo and sets the shift start to 10:00, and the picker previews the eight-hour window as 10:00–18:00. The Learner keeps the default Sunday-to-Thursday workweek; the toggles would not allow fewer than four days. Because this is the first setting and not a change, it takes effect immediately. In one transaction WorkSim saves the shift window, sets the enrollment to Active, starts its simulation clock, and adds the first rows to the durable job table: Sprint 1 planning (due now, because it is Sunday at 14:20 and the Learner is on shift), an inactivity check three business days ahead, and the next daily standup prompt. The workspace unlocks and the browser opens its secure WebSocket connection. The Genesis artifacts stay available read-only from a "Project Docs" panel (UC-12) for the rest of the enrollment, and the Learner returns to the backlog file there several times.
 
### 2.4 Sprint 1: First Day on the Squad
 
The Sprint 1 planning job runs within seconds (UC-19). The Scrum Master moves the sprint's planned tickets from Backlog to To Do and posts the sprint goal in #general: "Customers can place a valid order and see its total." The board (UC-14) now shows six columns: Backlog, To Do, In Progress, Code Review, In QA and Done. The Learner's tickets carry the Learner's avatar. The peer's tickets carry the Frontend Peer Developer's avatar with an "AI" badge and are read-only. They cannot be dragged, and their detail view only reports progress. At the bottom of the workspace a status bar shows Sprint 1 and its goal, the simulation clock in Cairo time, the shift state "On Shift", the save state, and the connection state.
 
The Learner opens ORD-101, "Create order endpoint" (5 story points, soft deadline Tuesday). The ticket detail shows the description, the acceptance-criteria checklist, linked API documentation, and a Decision Log tab that is still empty. The Learner drags the card to In Progress (UC-15). The move appears on the screen at once, and the server then confirms it: the ticket is assigned to the Learner, it is not Blocked, and the Learner is below the limit of two tickets in progress. At the same moment WorkSim creates a working copy for ORD-101 from the current `main` revision. The working copy lives in PostgreSQL, and only the files the Learner changes are stored as rows.
 
While the Learner reads the starter code, the Scheduler advances the peer's checkout-page ticket from To Do to In Progress after its authored business-time duration (UC-20). The Frontend Peer Developer posts in #dev-team that it has started the checkout page and will build against the order API contract in Project Docs. Operational events never fire in Sprint 1, so this first sprint is a calm introduction to how the squad works.
 
### 2.5 Sprint 1: From Code to Pull Request
 
The Learner writes the endpoint in the Monaco editor (UC-25), using the file tree and tabs. Two seconds after typing stops, and whenever the editor loses focus, the status bar changes from "Unsaved" to "Saving" to "Saved". When the page is reloaded by mistake, the work is restored exactly. Unsure which status code to return for an unknown restaurant, the Learner asks in #dev-team (UC-36). The message carries no `@mention`, so it goes to the channel's default owner, the Senior Tech Lead. Before the turn, the orchestrator gives the agent the active ticket and its acceptance criteria, the last 15 messages of the channel, and the enrollment's Decision Log. "Senior Tech Lead is typing…" appears, and the answer streams in token by token: return 404 with an error body that follows the API conventions in the docs. The Learner then asks the Tech Lead whether the delivery fee should include tax. That is a business rule, so the agent calls its `redirect` tool and points the Learner, in character, to the Product Owner, with a clickable link. The Learner mentions `@PO` in #general and gets the calculation rule straight from the backlog file.
 
The Learner presses Ctrl+Enter to run the visible tests (UC-26). The request becomes a row in the job table, and the button shows "Queued — position 2" and then "Running" with a timer. The worker starts an ephemeral container from the `be-python` image with no network, a read-only root filesystem, a non-root user, and limits of 15 seconds CPU, 256 MB of memory and 64 processes. It runs the suite and destroys the container. The console lists nine tests, each with an icon and a text label: seven pass and two fail, with collapsible stack traces. The control also shows how many of the 20 runs allowed per ten minutes are left.
 
One failure is a validation error the Learner does not understand. Late in the afternoon the Learner opens #mentor (UC-37). The Technical Mentor is available at any hour and does not hand out solutions. It asks what the model's schema says about the field and links the Pydantic documentation page on validators. Before delivery, WorkSim's validator checked that the reply contains no code block longer than three lines and does not overlap the reference solution. Because of this check, Mentor replies arrive complete after the typing indicator rather than streamed. A small counter visible only to the Learner reads "Mentor hints this sprint: 1", with the note that it does not affect any score. The Learner finds the bug and runs the tests again, and all nine pass.
 
### 2.6 Sprint 1: Review, QA and the First Merge
 
"Submit PR" is enabled only because the latest run on the current state passed. A confirmation shows the diff summary: three files changed, 142 lines added, 6 removed. The Learner submits (UC-29). WorkSim freezes revision 1 as an immutable snapshot in object storage, computes a unified diff against the `main` revision it was based on, and moves the card to Code Review. Submission always runs the deterministic review gate (UC-30), which re-runs the visible tests and the ruff linter on the snapshot. The tests pass, but ruff reports an unused import, so the gate fails and the card returns to In Progress with the lint result attached. A gate failure is not a review round. It is recorded only for the Gate Pass Rate metric. The Learner removes the import, runs the tests and submits revision 2, and the gate passes.
 
The Tech Lead does not answer instantly, just as a real colleague would not. The Scheduler sets a review job at a randomized delay between 15 and 90 business-minutes inside the Learner's shift, here 40 minutes. The PR view's timeline shows Gate ✓ → Tech Lead Review (scheduled 15:10) → QA → Merged, with "Round 1 of 3". At 15:10 the job runs (UC-31). In round one the Tech Lead reads the full diff and posts line-anchored comments through a validated tool call: two are Blocking (the item quantity is not checked to be at least one, and the endpoint returns 200 instead of 201 Created), and one Non-blocking comment suggests a clearer function name. The verdict is Request Changes, the card returns to In Progress, and the notification bell shows the result.
 
The Learner replies to each comment, fixes the code, and marks each comment resolved (UC-32). A Blocking comment counts as addressed by this rule: a reply plus "resolved". No LLM judgement is involved. The Learner submits revision 3, which is linked to revision 2. The gate passes, and round two follows after its own delay. This time the Tech Lead receives only the changes since revision 2 together with its earlier comments, and confirms that both Blocking issues are fixed. It also tries to raise a new Blocking comment on a line the Learner did not touch in this revision. The scope rule applies: the state machine automatically downgrades that comment to Non-blocking and records the downgrade. No Blocking comment is open, so the Tech Lead's Approve stands, and the card moves to In QA.
 
QA does not wait for the shift. The QA Automation agent works around the clock (UC-33). An immediate job runs the hidden test suite against exactly what would be merged: the current `main` plus the PR's modified files. One hidden test fails: *test_create_order_rejects_duplicate_line_items*, category *input validation*. The card returns to In Progress, and WorkSim creates a linked Bug ticket in To Do, assigned to the Learner (UC-34). The Bug ticket is built from the structured test result, so it lists only the test name and category, never the hidden source or the expected values. The QA agent posts the link in #qa-testing, and the first-QA-run result is recorded for the First-Pass QA Rate.
 
The fix takes longer than the Learner planned. When Tuesday's shift ends, ORD-101 is still not Done and its soft deadline has passed. The Scheduler marks it Overdue (UC-21), and early on Wednesday the Project Manager posts a polite nudge asking about the Learner's plan. The miss is recorded for the On-Time Delivery metric. Nothing is blocked; the overdue label only affects that score.
 
The Learner handles duplicate line items in the working copy and submits revision 4. The gate passes, and round three, the final LLM round, begins. Because the gate passed and every Blocking comment is addressed, the state machine records Approve whatever verdict the model proposes. The Tech Lead's remaining remarks are posted as Non-blocking. In QA the hidden suite passes. In one transaction WorkSim merges the candidate into `main`, which becomes a new revision, moves ORD-101 to Done, records the delivery against its deadline, closes the linked Bug ticket, writes the merge to the Decision Log, and queues three follow-up jobs: re-validation of other open PRs, a sprint-gate check, and a metric recomputation. The QA agent posts its sign-off.
 
While waiting for reviews, the Learner had pulled a second ticket, ORD-102 "Order total calculation". There is no open PR to re-validate (UC-35), but the ORD-102 working copy is now based on an outdated `main`. A banner in the editor offers "Update from main" (UC-27). Files that only `main` changed are brought in automatically. One file, `models/order.py`, was changed both in the working copy and in the new `main`, so WorkSim shows it side by side with three choices: Keep Mine, Take main, or Edit Manually (UC-28). The Learner chooses Edit Manually, combines the two versions, and continues.
 
### 2.7 Sprint 1: Evenings, Deadlines and the Knowledge Check
 
On Wednesday evening at 21:30 the Learner remembers a question about rounding the order total and writes to `@PO` in #general. The PO's presence shows Offline, and the composer warns that the message will be queued and answered on Thursday at 10:00 Cairo time. The message carries a "Queued" marker. Twenty minutes later the Learner adds a second question. At 22:00 the Learner asks the Mentor in #mentor about testing decimal values, and the Mentor answers immediately, because it is not bound to the shift. On Thursday at 10:00 the Scheduler releases the queue (UC-38). The Product Owner posts one consolidated reply in #general that answers both evening questions, and the Scrum Master posts the daily standup prompt. The Learner answers with what was done yesterday, what is planned for today, and that there are no blockers (UC-18). The answer counts toward the Participation metric. Later the Learner's Wi-Fi drops for a minute. The chat shows "Reconnecting…" and disables sending, and on reconnect the server replays every missed message, with no duplicates.
 
ORD-102 goes through the gate, one review round, and QA without problems. Once every required story of Sprint 1 is Done, WorkSim offers the sprint knowledge check (UC-22): six multiple-choice questions, one per screen, with "Question 3 of 6" and no timer anywhere. After each answer a panel states whether it was correct and why. The one wrong answer, on idempotent HTTP methods, links back to ORD-101, where the concept applied. When the last question is answered, the first attempt is submitted and becomes the score of record, 83%. Submitting the first attempt is the condition that closes the sprint (UC-23): all required stories are Done, there are no incidents, and the check is submitted, so the enrollment advances to Sprint 2. Optional items the Learner did not finish carry over. The Scrum Master posts a sprint summary with completed points and review rounds, and invites an optional retrospective note (UC-24). Later the Learner retakes the check for practice and scores 100%. The retake appears in the attempt history, but the score of record stays 83%.
 
### 2.8 Sprint 2: The Payment Gateway Outage
 
The Sprint 2 planning job runs at the start of the next shift. The Scrum Master moves the payment tickets to To Do, and the scheduler also places the sprint's authored event within its time window. The Learner completes ORD-201, "Charge an order through the payment provider", against the mock payment gateway. Like every external service in WorkSim, this mock is a stub inside the network-less sandbox image. The next PR, ORD-202 "Refund endpoint", has passed the gate and is waiting for its first review.
 
On Monday at 13:05 the Scheduler fires the External Service Outage event (UC-42). The rules allow it: this is Sprint 2, the enrollment is Active, the Learner is on shift, no other event is unresolved, and the sprint's required stories are not all Done yet. In one atomic step WorkSim applies the authored effects. It patches `main` so that the payment stub intermittently returns 503 and 504 responses, raises the hidden-test version for payment calls, writes the event to the Decision Log, and inserts INC-1, "Payment provider timeouts", into To Do, pinned to the top with an "Incident" label. The Project Manager posts a highlighted incident card in #general with a link to the ticket. Event application always re-validates open PRs (UC-35). The patch changed `payments/client.py`, which ORD-202 also changes, so the PR no longer applies cleanly. It is flagged "Needs Update" and returned to In Progress. From this moment the system also records the inputs of the Agile Adaptability metric.
 
The Learner reacts well. Within twelve business-minutes the Learner opens INC-1 and replies in the incident thread that the issue is being investigated. That counts as the acknowledgement and as incident communication. The Learner then pulls INC-1, which is the authored expected action for an outage, and the two tickets in progress now match the WIP limit. After asking the Mentor how retries with backoff are usually structured, the Learner adds a timeout and a bounded retry with exponential backoff to the payment client, runs the visible tests (which now include the failing stub), and takes INC-1 through the gate, one review round, and QA. The incident reaches Done within its authored target time. The Learner then updates ORD-202 from `main`, resolves `payments/client.py` per file, and resubmits it. That PR completes the pipeline the next day. Sprint 2 cannot close until INC-1 is Done, and once it is, the second knowledge check closes the sprint.
 
### 2.9 Sprint 2 Interlude: Away from the Desk
 
Between Sprint 2's last merge and its knowledge check, university exams begin, and the Learner does not open WorkSim for a week. The Learner does not use the optional Planned Leave feature (UC-41), which would have paused the enrollment immediately for up to five business days. Instead, after three consecutive business days with no meaningful action (no save, test run, ticket move, chat message or quiz answer), the Scheduler's inactivity job pauses the enrollment (UC-39). The simulation clock stops. Pending timed jobs (peer progression, review delays, soft deadlines and event windows) are suspended. No agent sends nudges during the absence.
 
The following Monday the Learner logs in (UC-02), and because the enrollment is Paused, the login also resumes it (UC-40). The clock restarts, and every job's due time is recalculated from its unchanged business-time value, so the remaining durations are exactly what they were at the moment of the pause. The Sprint 2 knowledge check is waiting where it was left. The pause banner disappears and the status bar shows "On Shift" again.
 
### 2.10 Sprint 3: A Delayed Dependency and Completion
 
Sprint 3 is the final sprint. The Learner's main story, ORD-302 "Order-status webhook", depends on the peer's FE-304, which finalizes the shared order-status contract. Mid-sprint the Scheduler fires an Upstream Dependency Delay event: FE-304 is held up, the Project Manager announces it in #general, and incident INC-2 is inserted. The expected response is to flag the dependent ticket, and the Learner does so (UC-16), marking ORD-302 Blocked with the reason "Waiting for the final order-status contract from FE-304" (the dialog requires at least ten characters) and linking FE-304 as the blocker. The card stays in its column with a "Blocked" badge, and the Scrum Master acknowledges the blocker. The Learner's only other open ticket is waiting on the same contract, so it is flagged too. Now every ticket available to the Learner is Blocked, and within the next business hour the Scrum Master assigns a Buffer task from Backlog, "Add structured logging to the order service" (UC-17). The Learner completes it while waiting.
 
When the Scheduler moves FE-304 to Done after its delayed duration, both Blocked flags clear automatically. The Learner finishes ORD-302 and the INC-2 work through the normal pipeline. With every required story and both incidents Done, the final knowledge check appears. Submitting its first attempt closes the last sprint, and the enrollment becomes Completed. On the Learner's dashboard, *QuickBite Orders — Backend* now shows the status Completed.
 
### 2.11 The Portfolio and the Recruiter
 
Throughout the simulation, every recorded event that feeds a metric has also queued a single recomputation job. A burst of inputs therefore leads to one run, which computes MT-1 to MT-7 with the published formulas and refreshes the portfolio's read model. Public pages never trigger a calculation. By default the portfolio is Private, and the settings page says so in plain words: "Your portfolio is private; visitors see 'Not found'." The Learner replaces the random slug with `backend-learner`, a change allowed once every 30 days, and switches the portfolio to Public (UC-43). Individual artifacts cannot be hidden: the whole record is shown, including the Overdue ticket and the four-revision first PR.
 
The Recruiter finds the link on the Learner's CV and opens `/portfolio/backend-learner` on a phone, without an account (UC-44). The page adapts to the small screen. The header shows the Learner's name, avatar, bio, skills and GitHub link. The Overview tab shows one completed Backend enrollment. In Code Deliverables the Recruiter reads the syntax-highlighted diffs and the revision history of each merged PR. In Collaboration Logs the Recruiter follows the review threads, the Blocking comments and the Learner's replies, and the incident thread from the payment outage. Competency Metrics shows each score as a chart with its value, a text equivalent, and an expandable "How this is calculated" description. Every artifact carries its system timestamp and a "System-recorded" marker, because it comes from append-only records that neither the Learner nor anyone else can edit. If the Learner had kept the portfolio Private, the Recruiter would have seen a 404 page.
 
### 2.12 Certification at an Authorized Center (Could Have)
 
The Learner wants a credential beyond the portfolio. Because the enrollment is Completed, the Learner can book one exam slot for it (UC-45), chooses a center in Heliopolis and a Thursday slot, and receives the single-use code `TEST-7K2M-Q9XD`, bound to the Learner, this enrollment, the center and the slot. The booking can be cancelled or rescheduled until 24 hours before the slot. If the Learner did not show up, the code would expire at the end of the slot and the booking would be marked No-Show.
 
On exam day the Center Proctor logs in to the Proctor Portal (UC-02) and starts the exam (UC-46), which always begins with validation (UC-47). The Center Proctor enters the Learner's code, a rate-limited check confirms it, and the screen shows the Learner's name and photo. The Center Proctor checks the Learner's national ID card and confirms the identity check, and only then does "Start Exam" become available. The exam runs full-screen with copy and paste disabled, and a notice says that focus loss and tab switches are logged. The Learner answers auto-graded questions from the *QuickBite Orders* exam bank, then explains the retry logic from the Learner's own merged code to the Center Proctor, who enters the score for that part. The total is 81%, above the 70% pass mark, so WorkSim issues a certificate whose canonical payload is signed with Ed25519 (UC-48). Had the Learner failed, a retake would have been possible after 14 days, up to three attempts. The Recruiter later opens `/verify/[certId]` (UC-49) and sees the certificate fields, a valid signature, and the status Valid. If the Administrator ever revoked the certificate with a recorded reason (UC-55), the same page would show "Revoked".
 
### 2.13 Behind the Scenes: Platform Operations
 
The Administrator supervises the platform the whole time. Months earlier the Administrator created the Heliopolis center and the Center Proctor's account (UC-54). On the operational dashboard (UC-53) the Administrator watches active enrollments by status, sandbox queue depth, LLM latency and error rates. During one busy afternoon the primary model provider returns rate-limit errors. The adapter retries with backoff and then fails over to the secondary provider, and learners notice only a slightly slower reply. In the quota view (UC-52) the Administrator sees that another learner has used the whole daily token budget. That learner's shift-bound agents answered with an in-character "out of office" message while the reserved Mentor allowance stayed available, and the Administrator raises the budget. The Administrator also suspends an account that was abusing the chat (UC-50). That user can no longer log in, and the user's portfolio returns 404. Each of these actions is recorded in the audit log, which the Administrator can search and filter.
 
The Learner stays in control of personal data. Before a job interview, the Learner downloads a JSON export of personal data and work records (UC-07). The Learner could also delete the account after re-authenticating, which would purge the data from active storage within 48 hours, or could have withdrawn from the enrollment at any point (UC-13), archiving it outside the portfolio and starting again. The Learner does neither. The portfolio link and the certificate now show employers what a CV alone could not: how the Learner wrote, tested, reviewed, fixed and delivered code within a team.
 
## 3. Use Case Coverage
 
| UC | Use case | Exercised in | Key FRs |
|---|---|---|---|
| UC-01 | Register & Verify Account | §2.2 | FR-01, FR-02 |
| UC-02 | Log In / Log Out | §2.1, §2.2, §2.9, §2.12 | FR-03 – FR-05, FR-09 |
| UC-03 | Sign In with Identity Provider | §2.2 | FR-07 |
| UC-04 | Reset Password | §2.2 | FR-06 |
| UC-05 | Manage Profile | §2.2 | FR-10 |
| UC-06 | Configure Shift Window | §2.3 | FR-19, FR-64 |
| UC-07 | Export or Delete Personal Data | §2.13 | FR-11, NFR-18 |
| UC-08 | View Notifications | §2.2, §2.6 | FR-105, FR-106 |
| UC-09 | Browse Simulation Catalog | §2.3 | FR-12 |
| UC-10 | Enroll in Simulation Track | §2.3 | FR-13, FR-14 |
| UC-11 | Complete Project Genesis Onboarding | §2.3 | FR-16, FR-17 |
| UC-12 | View Project Docs | §2.3 | FR-18 |
| UC-13 | Withdraw from Enrollment | §2.13 (alternative) | FR-15 |
| UC-14 | View Board & Sprint Progress | §2.4 | FR-20, FR-21, FR-27 |
| UC-15 | Pull or Return Ticket | §2.4 | FR-22, FR-23, FR-36 |
| UC-16 | Flag Ticket as Blocked | §2.10 | FR-24 |
| UC-17 | Assign Alternative Work | §2.10 | FR-25 |
| UC-18 | Submit Daily Standup | §2.7 | FR-31 |
| UC-19 | Plan Sprint | §2.4, §2.8 | FR-29 |
| UC-20 | Progress Peer Tickets | §2.4, §2.10 | FR-26, FR-61 |
| UC-21 | Enforce Soft Deadlines | §2.6 | FR-28 |
| UC-22 | Take Sprint Knowledge Check | §2.7, §2.10 | FR-78 – FR-81 |
| UC-23 | Close Sprint | §2.7, §2.8, §2.10 | FR-30, FR-76 |
| UC-24 | Post Sprint Summary | §2.7 | FR-33 |
| UC-25 | Edit Code | §2.5 | FR-34, FR-35, FR-37 |
| UC-26 | Run Visible Tests | §2.5 | FR-39 – FR-41 |
| UC-27 | Update Working Copy from main | §2.6, §2.8 | FR-42 |
| UC-28 | Resolve File Conflicts | §2.6, §2.8 | FR-42 |
| UC-29 | Submit Pull Request | §2.6 | FR-43, FR-50 |
| UC-30 | Run Deterministic Review Gate | §2.6 | FR-44 |
| UC-31 | Review Pull Request | §2.6 | FR-45, FR-47 |
| UC-32 | Address Review Comments | §2.6 | FR-46, FR-47(d) |
| UC-33 | Verify in QA & Merge to main | §2.6 | FR-48 |
| UC-34 | File Bug Ticket | §2.6 | FR-48, NFR-22 |
| UC-35 | Re-validate Open PRs | §2.6, §2.8 | FR-49 |
| UC-36 | Chat with AI Squad | §2.5, §2.7 | FR-51 – FR-59, FR-62, FR-63 |
| UC-37 | Ask Mentor for a Hint | §2.5, §2.7, §2.8 | FR-60, FR-65 |
| UC-38 | Release Queued Messages | §2.7 | FR-65, FR-66 |
| UC-39 | Auto-Pause Inactive Enrollment | §2.9 | FR-69 |
| UC-40 | Resume Paused Enrollment | §2.9 | FR-69 |
| UC-41 | Declare Planned Leave | §2.9 (alternative) | FR-70 |
| UC-42 | Inject Operational Event | §2.8, §2.10 | FR-71 – FR-75, FR-77 |
| UC-43 | Manage Portfolio Visibility | §2.11 | FR-84, FR-85 |
| UC-44 | View Public Portfolio | §2.11 | FR-82, FR-83, FR-86, FR-87 |
| UC-45 | Book Center Exam | §2.12 | FR-89 – FR-91, FR-98 |
| UC-46 | Conduct Proctored Exam | §2.12 | FR-93 – FR-95 |
| UC-47 | Validate Exam Code & Identity | §2.12 | FR-92 |
| UC-48 | Issue Signed Certificate | §2.12 | FR-96 |
| UC-49 | Verify Certificate | §2.12 | FR-96, FR-97 |
| UC-50 | Manage User Accounts | §2.13 | FR-100, FR-103 |
| UC-51 | Publish Simulation Content Version | §2.1 | FR-101, FR-103 |
| UC-52 | Manage LLM Quotas | §2.13 | FR-104, NFR-20 |
| UC-53 | Monitor Platform & Audit Log | §2.13 | FR-99, FR-103 |
| UC-54 | Manage Centers & Proctors | §2.13 | FR-102 |
| UC-55 | Revoke Certificate | §2.12 (alternative) | FR-97 |
 
All 55 use cases appear; UC-13, UC-41 and UC-55 appear as alternatives the characters could have taken.
 
## 4. SRS Impact
 
None. The scenario introduces no requirement changes and no new ADRs; no Document Diff is required.
 