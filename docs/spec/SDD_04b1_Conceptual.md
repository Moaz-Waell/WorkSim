# WorkSim — SDD §4, Step 4B: Class Diagrams — Batch 1: Conceptual Level (CD-01, CD-02)

> Part of `claude/SDD_04_Class_Diagram.md` (index: scope, conventions C-1 – C-13, CD-00, package catalogue, patterns, SOLID gate, UML standards). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-032 · SDD_03 (locked) · SDD_04a rev. 2 (locked). Every diagram is validated with mermaid-cli 11.
> **Status:** drafted 2026-11-18, under team review.

## 1. Reading the Conceptual Diagrams

- **What is shown.** Business classes, their key attributes, associations with multiplicities on both ends, generalizations and the constraints that the SRS and ERD fix. No operations (C-5), no ids or foreign keys, no SQL types (C-11).
- **Aggregates.** «aggregate root» marks the consistency and lock boundary that the specification level keeps. Compositions stay inside one aggregate (C-9). Every enrollment-scoped aggregate is still erased with its enrollment (NFR-18, SDD_04a §17), so that lifetime is stated here once instead of on every edge.
- **Stubs.** A grey dotted box «stub · CD-nn» is a class whose home is another panel.
- **Priority colours.** Could = grey dashed (C-4): the Proctor and all of CD-02d. No Should class is shown at this level; the Should parts (DM channels, the second peer developer, Google sign-in, standups) are covered by multiplicities or deferred to the specification level.
- **Panels (P-13, proposed).** CD-01 and CD-02 are split into lettered panels so each stays near 15 classes (C-1) and readable when rendered. Together they are one conceptual model with 77 classes.

## 2. CD-01 — Core Simulation Loop

### 2.1 CD-01a — Enrollment, sprint, ticket and operational events

```mermaid
classDiagram
    direction TB

    class Learner {
        <<stub · CD-02a>>
    }
    class SimulationVersion {
        <<stub · CD-02b>>
    }
    class KnowledgeCheck {
        <<stub · CD-02c>>
    }
    class Enrollment {
        <<aggregate root>>
        track : TrackType
        status : EnrollmentStatus
        clockOrigin : WallInstant
        lastActivity : BusinessInstant
    }
    class SquadMember {
        <<entity>>
        role : AgentRole
        displayName
        coveredTrack : TrackType [0..1]
    }
    class PauseInterval {
        <<entity>>
        reason : PauseReason
        startedAt
        endedAt [0..1]
    }
    class Sprint {
        <<aggregate root>>
        sprintNo
        goal
        status : SprintStatus
    }
    class Ticket {
        <<abstract · aggregate root>>
        displayKey
        title
        column : KanbanColumn
        owner : TicketOwner
        softDeadline : BusinessInstant [0..1]
    }
    class StoryTicket {
        <<entity>>
        storyPoints [0..1]
        required : Boolean
        acVersion
    }
    class BugTicket {
        <<entity>>
    }
    class IncidentTicket {
        <<entity>>
    }
    class BufferTask {
        <<entity>>
    }
    class BlockedFlag {
        <<value object>>
        reason : Text
        blockedAt
    }
    class TicketActivity {
        <<entity · append-only>>
        kind : ActivityKind
        transition : TransitionCode [0..1]
        actor : ActorKind
        occurredAt : BusinessInstant
    }
    class EventInstance {
        <<aggregate root · frozen>>
        status : EventStatus
        window : EventWindow
        firedAt : BusinessInstant [0..1]
        resolvedAt : BusinessInstant [0..1]
    }
    class EventSignal {
        <<entity · append-only>>
        kind : SignalKind
        occurredAt : BusinessInstant
    }

    Learner "1" -- "0..*" Enrollment : enrolls in {≤ 2 active · ≤ 1 active per simulation}
    Enrollment "0..*" -- "1" SimulationVersion : pinnedTo {frozen}
    Enrollment "1" *-- "7..8" SquadMember : staffs
    Enrollment "1" *-- "0..*" PauseInterval : pausedDuring {≤ 1 open}
    Enrollment "1" -- "1..*" Sprint : runs {ordered}
    Sprint "1" o-- "0..*" Ticket : contains {unfinished non-required items carry over}
    Ticket <|-- StoryTicket
    Ticket <|-- BugTicket
    Ticket <|-- IncidentTicket
    Ticket <|-- BufferTask
    Ticket "1" *-- "0..1" BlockedFlag : flagged {column ∈ To Do, In Progress}
    BlockedFlag "0..*" -- "0..1" Ticket : blockedBy
    Ticket "1" *-- "1..*" TicketActivity : history {ordered}
    Ticket "0..*" -- "0..1" SquadMember : assignee {peer tickets only}
    BugTicket "0..*" -- "0..1" Ticket : parent
    BugTicket "0..*" -- "0..1" EventInstance : originEvent {parent or originEvent required}
    IncidentTicket "0..1" -- "1" EventInstance : raisedBy {exactly 1 once fired}
    Sprint "1" -- "0..*" EventInstance : injects {≤ 2 fired · none in Sprint 1 · ≤ 1 unresolved}
    EventInstance "1" *-- "0..*" EventSignal : signals
    Sprint "1" -- "0..1" KnowledgeCheck : closesWith

    style Learner fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SimulationVersion fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style KnowledgeCheck fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Enrollment.** A learner holds at most 2 active enrollments and at most 1 active per simulation (FR-14). Each enrollment is pinned to one immutable simulation version (ADR-018). It is staffed by 7..8 squad members: the 6 single roles plus 1..2 peer developers, the second one «S» (FR-13, FR-53). Pause intervals record when the business clock stopped, with at most one open interval (ADR-028).
- **Sprint ◇ Ticket.** The only aggregation in the model. Sprint and Ticket are separate aggregates, and unfinished non-required tickets move to the next sprint when a sprint closes (I-13), so the part outlives its first whole.
- **Ticket hierarchy.** Story, Bug, Incident and Buffer differ in their links and invariants:
  - only Stories carry points and the `required` flag;
  - a Bug needs a parent ticket (QA failure) or an origin event, or both (I-20, `ck_tk_bug_origin`);
  - an Incident is raised by exactly one fired event (FR-75).
  Movement rules are not on `Ticket`; they live in `KanbanStateMachine` (CD-13), so no subtype overrides a move operation (LSP).
- **Blocked flag.** A value object inside the ticket: allowed only in To Do and In Progress, with a reason of at least 10 characters, optionally pointing at the blocking ticket (FR-24).
- **History.** Every ticket has at least its `created` activity; every transition is recorded with its Appendix A code (FR-22).
- **Events.** A sprint injects at most 2 fired events, none in Sprint 1, and at most one unresolved at a time (FR-72, `ux_ei_one_unresolved`). Signals (ack, action, comms) are the raw MT-5 inputs (I-12).

**Traceability.** FR-13, FR-14, FR-22 – FR-25, FR-53, FR-69, FR-71 – FR-75, Appendix A · ADR-002, ADR-003, ADR-013, ADR-018, ADR-028 · SEQ-13, SEQ-16, SEQ-17, SEQ-19, SEQ-37, SEQ-38, SEQ-40, SEQ-43 · ERD-03, ERD-04, ERD-08 · I-11, I-12, I-13, I-20.

**SOLID gate (conceptual).** S: one concept per class; the blocked flag is a value, not a second ticket state. O: ticket variation is a generalization, no type attribute that others branch on. L: each Ticket association (sprint, assignee, history, flag) holds for all four subtypes. I: N/A. D: no ids, FKs or SQL types. **Pass.**

### 2.2 CD-01b — Code, pull request, review, QA and `main`

```mermaid
classDiagram
    direction TB

    class Enrollment {
        <<stub · CD-01a>>
    }
    class Ticket {
        <<stub · CD-01a>>
    }
    class EventInstance {
        <<stub · CD-01a>>
    }
    class Codebase {
        <<aggregate root>>
        headSeq
    }
    class MainRevision {
        <<entity · append-only>>
        seq
        source : MainSource
        manifest : SnapshotManifest
        changedPaths
    }
    class WorkingCopy {
        <<aggregate root>>
        status : WorkingCopyStatus
        stateVersion : StateVersion
        passingStateVersion [0..1]
        staleSince [0..1]
    }
    class WorkingCopyFile {
        <<entity>>
        path : FilePath
        content
        revision : FileRevision
        resolution : FileResolution [0..1]
    }
    class SandboxRun {
        <<abstract · aggregate root · frozen>>
        status : RunStatus
        lintPassed [0..1]
        output : RunOutput [0..1]
        usage : ResourceUsage [0..1]
    }
    class VisibleTestRun {
        <<entity>>
        stateVersion : StateVersion
    }
    class GateRun {
        <<entity>>
        purpose : GatePurpose
    }
    class QaRun {
        <<entity>>
        firstQaRun : Boolean
        superseded : Boolean
    }
    class TestCaseResult {
        <<entity · append-only>>
        name
        category [0..1]
        outcome : TestOutcome
    }
    class PullRequest {
        <<aggregate root>>
        status : PrStatus
        currentRevisionNo
        llmRoundsUsed
    }
    class PrRevision {
        <<entity · append-only>>
        revisionNo
        snapshot : SnapshotManifest
        diff : DiffStats
        rebaseOnly : Boolean
    }
    class RevisionEvent {
        <<entity · append-only>>
        kind : RevisionEventKind
        occurredAt : BusinessInstant
    }
    class ReviewRound {
        <<entity · append-only>>
        roundNo
        kind : RoundKind
        proposedVerdict : Verdict [0..1]
        recordedVerdict : Verdict
    }
    class ReviewComment {
        <<entity · append-only>>
        anchor : LineAnchor
        severity : Severity
        proposedSeverity : Severity
        /downgraded : Boolean
        /addressed : Boolean
    }
    class CommentReply {
        <<entity · append-only>>
        author : ActorKind
        body
    }
    class CommentResolution {
        <<entity · append-only>>
        resolvedAt
    }

    Enrollment "1" -- "1" Codebase : owns
    Codebase "1" *-- "1..*" MainRevision : versionsMain {ordered}
    MainRevision "0..1" -- "0..1" MainRevision : parent
    MainRevision "0..1" -- "0..1" PrRevision : mergedFrom {source = merge}
    MainRevision "0..*" -- "0..1" EventInstance : patchedBy {source = event_patch}
    Ticket "1" -- "0..1" WorkingCopy : editedIn {learner-owned · no QA Bug copy}
    WorkingCopy "0..*" -- "1" MainRevision : base
    WorkingCopy "1" *-- "0..*" WorkingCopyFile : modifiedFiles
    SandboxRun <|-- VisibleTestRun
    SandboxRun <|-- GateRun
    SandboxRun <|-- QaRun
    SandboxRun "1" *-- "0..*" TestCaseResult : results {hidden suite reveals name and category only}
    VisibleTestRun "0..*" -- "1" WorkingCopy : tests
    Ticket "1" -- "0..1" PullRequest : submittedAs
    PullRequest "1" *-- "1..*" PrRevision : revisions {ordered}
    PrRevision "0..1" -- "0..1" PrRevision : previous
    PrRevision "0..*" -- "1" MainRevision : base
    PrRevision "1" *-- "0..*" RevisionEvent : lifecycle {ordered}
    GateRun "0..*" -- "1" PrRevision : gates
    QaRun "0..*" -- "1" PrRevision : verifies {≤ 1 first QA run}
    QaRun "0..*" -- "1" MainRevision : candidate
    PullRequest "1" *-- "0..*" ReviewRound : reviews {LLM rounds ≤ 3}
    ReviewRound "0..1" -- "1" PrRevision : reviewedRevision
    ReviewRound "1" *-- "0..*" ReviewComment : comments
    ReviewComment "1" *-- "0..*" CommentReply : replies
    ReviewComment "1" *-- "0..1" CommentResolution : resolution {only after a reply}

    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Ticket fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style EventInstance fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Codebase and `main`.** Each enrollment owns one codebase whose `main` is an ordered chain of immutable revisions, each with at most one parent. A revision comes from the starter code, a merge (from exactly one PR revision) or an event patch (ADR-005, `ck_mr_source`).
- **Working copy.** A learner-owned ticket has at most one working copy, based on one `main` revision, storing only its modified files with per-file revision numbers for stale-save detection (ADR-024, FR-38). A QA Bug with a parent has none; it is fixed through its parent (SDD_04a §17).
- **Sandbox runs.** One generalization over the three run kinds (I-22). Visible runs test a working copy; gate runs check a PR revision; QA runs check a PR revision against a candidate `main`. Hidden-suite results reveal only test name and category (ADR-009). A run is frozen once terminal, except the one-way `superseded` / `firstQaRun` flags (E-8).
- **Pull request.** At most one per ticket, with an ordered chain of append-only revisions (`previous`). The lifecycle of a revision is its ordered event trail (I-23, UI-47).
- **Review.** Each revision is reviewed in at most one round; a PR has at most 3 LLM rounds plus gate-only rounds (ADR-019). Comments keep the proposed and the recorded severity (`/downgraded`). A comment is `/addressed` when it has a reply and a resolution, and a resolution needs a reply first (FR-47(d)).

**Traceability.** FR-34 – FR-50, FR-47(a) – (i) · ADR-005, ADR-006, ADR-008, ADR-009, ADR-019, ADR-021, ADR-024 – ADR-026 · SEQ-02, SEQ-22, SEQ-23, SEQ-25 – SEQ-28, SEQ-30, SEQ-31 · ERD-05, ERD-06 · I-22, I-23.

**SOLID gate (conceptual).** S: the PR (process), its revisions (immutable snapshots) and its rounds (judgements) are separate classes. O: run kinds are subtypes. L: every SandboxRun association (results, frozen status) holds for all three kinds; kind-specific links sit on the subtypes. I: N/A. D: manifests and diffs are value objects, not S3 keys or `jsonb`. **Pass.**

## 3. CD-02 — People, Content and Verification

### 3.1 CD-02a — People, squad and collaboration

```mermaid
classDiagram
    direction TB

    class Enrollment {
        <<stub · CD-01a>>
    }
    class SquadMember {
        <<stub · CD-01a>>
    }
    class Center {
        <<stub · CD-02d>>
    }
    class User {
        <<abstract · aggregate root>>
        email : Email
        fullName
        role : UserRole
        status : AccountStatus
        profile : UserProfile
    }
    class Learner {
        <<entity>>
    }
    class Administrator {
        <<entity>>
    }
    class Proctor {
        <<entity>>
    }
    class ShiftSchedule {
        <<aggregate root>>
    }
    class ShiftWindowVersion {
        <<entity · append-only>>
        window : ShiftWindow
        effectiveFrom
    }
    class Channel {
        <<aggregate root>>
        kind : ChannelKind
    }
    class Message {
        <<abstract · aggregate root>>
        body : Markdown
        createdAt : BusinessInstant
    }
    class LearnerMessage {
        <<entity>>
        status : MessageStatus
        mentions : Mention [0..*]
    }
    class AgentMessage {
        <<entity>>
        isFallback : Boolean
        guardrail : GuardrailOutcome [0..1]
    }
    class SystemMessage {
        <<entity>>
        card : CardPayload
    }
    class DecisionLogEntry {
        <<entity · append-only>>
        kind : DecisionKind
        summary
        occurredAt : BusinessInstant
    }
    class Notification {
        <<entity>>
        type : NotificationType
        link : DeepLink
        readAt [0..1]
    }

    User <|-- Learner
    User <|-- Administrator
    User <|-- Proctor
    Proctor "0..*" -- "1" Center : worksAt
    Learner "1" -- "0..1" ShiftSchedule : worksIn {drives the clocks of all enrollments}
    ShiftSchedule "1" *-- "1..*" ShiftWindowVersion : history {effective-dated · ≤ 1 change per 7 days}
    Learner "1" -- "0..*" Enrollment : enrollsIn
    Enrollment "1" -- "4..*" Channel : opens {4 team channels + 0..* DMs}
    Channel "0..*" -- "1" SquadMember : defaultOwner
    Channel "0..*" -- "0..1" SquadMember : dmWith {kind = dm}
    Channel "1" -- "0..*" Message : carries {ordered}
    Message <|-- LearnerMessage
    Message <|-- AgentMessage
    Message <|-- SystemMessage
    AgentMessage "0..*" -- "1" SquadMember : author
    AgentMessage "0..1" -- "0..1" LearnerMessage : replyTo {unique · ADR-027}
    LearnerMessage "0..*" -- "0..1" SquadMember : routedTo
    LearnerMessage "0..*" -- "0..1" SquadMember : queuedFor {while queued or answered}
    Enrollment "1" -- "0..*" DecisionLogEntry : decisionLog {ordered}
    User "1" -- "0..*" Notification : notified

    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SquadMember fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Center fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Proctor fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
```

**Walkthrough.**
- **Users.** Each account has exactly one role (FR-09), modelled as a generalization mapped to one table (Q3). A proctor works at exactly one center (`ck_users_proctor_center`) and is Could.
- **Shift schedule.** Belongs to the learner, not the enrollment, and drives the clocks of all their enrollments (I-21). Its versions are effective-dated and append-only, with at most one change per 7 days taking effect the next business day (ADR-030, FR-19). It is 0..1 because it starts at the first onboarding confirmation (SEQ-14).
- **Channels.** Each enrollment opens the four team channels (general, dev-team, qa-testing, mentor) plus 0..* direct messages «S», each with a default owner (FR-51, FR-55).
- **Messages.** Learner, agent and system messages differ in their links:
  - only learner messages are routed or queued (`ck_msg_queued`, `ck_msg_routed`);
  - only agent messages have an agent author;
  - an agent reply answers at most one learner message, and a learner message gets at most one reply (ADR-027).
- **Decision log.** The per-enrollment append-only log injected into agent context (ADR-011).

**Traceability.** FR-01 – FR-11, FR-19, FR-51 – FR-56, FR-60, FR-63, FR-105 · ADR-004, ADR-010, ADR-011, ADR-017, ADR-027, ADR-030 · SEQ-08, SEQ-14, SEQ-32, SEQ-34, SEQ-35 · ERD-01, ERD-03, ERD-07, ERD-11 · I-5, I-21.

**SOLID gate (conceptual).** S: shift history is its own aggregate, separate from the user profile. O: roles and message kinds are generalizations. L: User associations (notifications) hold for all roles; Message associations (channel, order) hold for all kinds. I: N/A. D: no persistence detail. **Pass.**

### 3.2 CD-02b — Versioned simulation content

```mermaid
classDiagram
    direction TB

    class Enrollment {
        <<stub · CD-01a>>
    }
    class Sprint {
        <<stub · CD-01a>>
    }
    class SquadMember {
        <<stub · CD-01a>>
    }
    class Simulation {
        <<aggregate root>>
        slug
        title
        businessDomain
    }
    class SimulationVersion {
        <<aggregate root · frozen>>
        versionNo
        status : VersionStatus
        difficulty : Difficulty
        estimatedSprints
    }
    class VersionTrack {
        <<entity>>
        track : TrackType
        image : SandboxImage
        starter : StarterManifest
    }
    class GenesisArtifact {
        <<entity>>
        stage
        title
    }
    class PersonaPrompt {
        <<entity>>
        agentRole : AgentRole
        promptVersion
    }
    class SprintTemplate {
        <<entity>>
        sprintNo
        goal
        quizQuestionCount
    }
    class TicketTemplate {
        <<entity>>
        key
        type : TicketType
        required : Boolean
        deadlineOffset : BusinessDuration [0..1]
    }
    class AcceptanceCriteriaVersion {
        <<entity>>
        acVersion
        items
    }
    class TestSuite {
        <<entity>>
        kind : TestSuiteKind
        suiteVersion
    }
    class ReferenceSolution {
        <<entity>>
    }
    class Question {
        <<entity>>
        stem
        conceptTag
    }
    class AnswerOption {
        <<entity>>
        label
        isCorrect : Boolean
    }
    class EventTemplate {
        <<entity>>
        eventType : EventType
        window : EventWindow
        expectedAction : ExpectedAction
    }

    Simulation "1" -- "1..*" SimulationVersion : publishes {≤ 1 draft}
    SimulationVersion "1" *-- "1..2" VersionTrack : tracks
    SimulationVersion "1" *-- "1..6" GenesisArtifact : genesis {one per stage}
    SimulationVersion "1" *-- "7" PersonaPrompt : personas {one per agent role}
    SimulationVersion "1" *-- "1..*" SprintTemplate : sprints {ordered}
    SprintTemplate "1" *-- "1..*" TicketTemplate : tickets
    TicketTemplate "0..*" -- "0..1" TicketTemplate : dependsOn
    TicketTemplate "1" *-- "0..*" AcceptanceCriteriaVersion : acceptanceCriteria {versioned · ≥ 1 for a story}
    TicketTemplate "1" *-- "0..*" TestSuite : suites {versioned · visible + hidden for a story}
    TicketTemplate "1" *-- "0..1" ReferenceSolution : solution
    SprintTemplate "1" *-- "0..*" Question : questionBank
    Question "1" *-- "1..*" AnswerOption : options {exactly 1 correct}
    SprintTemplate "1" *-- "0..*" EventTemplate : events
    Enrollment "0..*" -- "1" SimulationVersion : pinnedTo {frozen}
    Sprint "0..*" -- "1" SprintTemplate : instantiates
    SquadMember "0..*" -- "1" PersonaPrompt : speaksWith

    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Sprint fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SquadMember fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Versions.** A simulation publishes versions, with at most one draft (`ux_sv_one_draft`). A published version is frozen; edits create a new version (ADR-018, FR-101).
- **Version contents.** One version composes everything a learner meets:
  - 1..2 tracks with their sandbox image and starter code;
  - the Genesis artifacts, one per stage (1..6);
  - one persona prompt for each of the 7 agent roles;
  - ordered sprint templates.
- **Sprint templates.** Each holds ticket templates (with dependencies, versioned acceptance criteria, visible and hidden test suites, and a reference solution), a question bank and event templates.
- **Answer options.** Every question has exactly one correct option (`ux_ao_one_correct` + AdminSvc rule, FR-78).
- **Runtime links.** Enrollments pin a version, sprints instantiate a sprint template, and squad members speak through a persona prompt.

**Traceability.** FR-12, FR-13, FR-78, FR-101 · ADR-015, ADR-018 · SEQ-13, SEQ-14 · ERD-02.

**SOLID gate (conceptual).** S: authoring content (this panel) is separate from runtime state (CD-01). O: new event types and tracks are data, not new classes. L: no generalization in this panel. I: N/A. D: S3 keys are not modelled; artifacts are content concepts. **Pass.**

### 3.3 CD-02c — Knowledge checks, metrics and portfolio

```mermaid
classDiagram
    direction TB

    class Learner {
        <<stub · CD-02a>>
    }
    class Enrollment {
        <<stub · CD-01a>>
    }
    class Sprint {
        <<stub · CD-01a>>
    }
    class Question {
        <<stub · CD-02b>>
    }
    class KnowledgeCheck {
        <<aggregate root · append-only>>
    }
    class QuizAttempt {
        <<entity · frozen>>
        attemptNo
        seed
        status : AttemptStatus
        score : ScorePct [0..1]
        /isScoreOfRecord : Boolean
    }
    class AttemptQuestion {
        <<entity · append-only>>
        position
    }
    class AttemptAnswer {
        <<entity · append-only>>
        isCorrect : Boolean
    }
    class MetricInput {
        <<entity · append-only>>
        sequence : Watermark
        kind : MetricInputKind
        facts
    }
    class MetricSnapshot {
        <<aggregate root · append-only>>
        watermark : Watermark
        formulaVersion
    }
    class MetricValue {
        <<entity · append-only>>
        metric : MetricCode
        result : MetricResult
    }
    class Portfolio {
        <<aggregate root>>
        slug : Slug
        visibility : Visibility
        slugChangedAt [0..1]
    }
    class PortfolioProjection {
        <<read model>>
        watermark : Watermark
        summary
    }

    Sprint "1" -- "0..1" KnowledgeCheck : closesWith
    KnowledgeCheck "1" *-- "0..*" QuizAttempt : attempts {≤ 1 in progress · attempt 1 is the score of record}
    QuizAttempt "1" *-- "5..8" AttemptQuestion : draws {seeded}
    QuizAttempt "1" *-- "0..8" AttemptAnswer : answers {final once feedback is shown}
    AttemptQuestion "0..*" -- "1" Question : asks
    AttemptAnswer "0..*" -- "1" Question : answers
    Enrollment "1" -- "0..*" MetricInput : records {ordered · one watermark sequence}
    Enrollment "1" -- "0..*" MetricSnapshot : measuredBy
    MetricSnapshot "1" *-- "7" MetricValue : values {MT-1 … MT-7 · NotAvailable allowed}
    MetricSnapshot "0..*" -- "0..*" MetricInput : folds {inputs ≤ watermark}
    Learner "1" -- "0..1" Portfolio : owns
    Portfolio "1" -- "0..*" PortfolioProjection : shows
    PortfolioProjection "0..1" -- "1" Enrollment : projects {not withdrawn}
    PortfolioProjection "0..*" -- "0..1" MetricSnapshot : latest

    style Learner fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Sprint fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Question fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Knowledge check.** Each sprint closes with at most one check. Attempts are frozen once submitted, with at most one in progress (`ux_qa_one_open`). Attempt 1 is the score of record (`/isScoreOfRecord`, FR-81, ADR-014).
- **Questions.** Each attempt draws 5..8 seeded questions (I-14), and an answer is final once its feedback is shown.
- **Metrics.** Metric inputs form one append-only sequence per enrollment that is also the watermark (I-19). A snapshot folds the inputs up to its watermark into exactly 7 values (MT-1 … MT-7), any of which may be NotAvailable (I-16, ADR-029).
- **Portfolio.** A learner has at most one portfolio, with a slug changed at most once per 30 days (FR-84). It shows one read-model projection per non-withdrawn enrollment. Public pages read only projections (ADR-029, SEQ-46).

**Traceability.** FR-78 – FR-88, Appendix B · ADR-014, ADR-029 · SEQ-42, SEQ-43, SEQ-44, SEQ-46 · ERD-09, ERD-10 · I-14 – I-17, I-19.

**SOLID gate (conceptual).** S: the snapshot (history) is separate from the projection (read model). O: metrics are values keyed by code; calculators are strategies at the specification level. L: no generalization in this panel. I: N/A. D: no persistence detail. **Pass.**

### 3.4 CD-02d — Tier-2 certification «C» (full depth)

```mermaid
classDiagram
    direction TB

    class Enrollment {
        <<stub · CD-01a>>
    }
    class SimulationVersion {
        <<stub · CD-02b>>
    }
    class Proctor {
        <<stub · CD-02a>>
    }
    class Center {
        <<aggregate root>>
        name
        city
        capacity
        status : CenterStatus
    }
    class ExamSlot {
        <<entity>>
        startsAt
        endsAt
        capacity
        status : SlotStatus
    }
    class ExamBooking {
        <<aggregate root>>
        status : BookingStatus
        bookedAt
    }
    class ExamAccessCode {
        <<entity>>
        code : AccessCode
        expiresAt
        validatedAt [0..1]
        identityCheckedAt [0..1]
        invalidatedAt [0..1]
    }
    class CodeValidationAttempt {
        <<entity · append-only>>
        success : Boolean
        occurredAt
    }
    class ExamQuestion {
        <<entity>>
        track : TrackType
        stem
        conceptTag
    }
    class ExamAnswerOption {
        <<entity>>
        label
        isCorrect : Boolean
    }
    class ExamAttempt {
        <<aggregate root · frozen>>
        attemptNo
        status : ExamAttemptStatus
        autoScore : ScorePct [0..1]
        proctorScore : ScorePct [0..1]
        totalScore : ScorePct [0..1]
        /passed : Boolean
    }
    class ExamAttemptAnswer {
        <<entity · append-only>>
        isCorrect : Boolean
    }
    class ExamFocusEvent {
        <<entity · append-only>>
        kind : FocusEventKind
    }
    class SigningKey {
        <<entity · append-only>>
        keyId : KeyId
        retiredAt [0..1]
    }
    class Certificate {
        <<aggregate root · append-only>>
        payload : CertificatePayload [0..1]
        signature : Signature [0..1]
        issuedAt
    }
    class CertificateRevocation {
        <<entity · append-only>>
        reason
        revokedAt
    }

    Center "1" *-- "0..*" ExamSlot : offers
    ExamSlot "1" -- "0..*" ExamBooking : bookedAs {≤ slot capacity}
    Enrollment "1" -- "0..*" ExamBooking : books {Completed enrollment · ≤ 1 active}
    ExamBooking "1" *-- "0..1" ExamAccessCode : code {single use · expires at slot end}
    Proctor "0..1" -- "0..*" ExamAccessCode : validates
    Proctor "0..1" -- "0..*" CodeValidationAttempt : enters
    Center "1" -- "0..*" CodeValidationAttempt : at
    SimulationVersion "1" -- "0..*" ExamQuestion : examBank
    ExamQuestion "1" *-- "1..*" ExamAnswerOption : options {exactly 1 correct}
    ExamBooking "1" -- "0..1" ExamAttempt : satAs
    Enrollment "1" -- "0..3" ExamAttempt : attempts {retake ≥ 14 days after a fail}
    Proctor "0..1" -- "0..*" ExamAttempt : proctors
    ExamAttempt "1" *-- "0..*" ExamAttemptAnswer : answers
    ExamAttemptAnswer "0..*" -- "1" ExamQuestion : answers
    ExamAttempt "1" *-- "0..*" ExamFocusEvent : focusEvents
    ExamAttempt "0..1" -- "0..1" Certificate : earns {passed only · link removed on erasure}
    SigningKey "1" -- "0..*" Certificate : signs {Ed25519}
    Certificate "1" *-- "0..1" CertificateRevocation : revokedBy

    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SimulationVersion fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Proctor fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Center fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamSlot fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamBooking fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamAccessCode fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style CodeValidationAttempt fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamQuestion fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamAnswerOption fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamAttempt fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamAttemptAnswer fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamFocusEvent fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style SigningKey fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style Certificate fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style CertificateRevocation fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
```

**Walkthrough.**
- **Centers and bookings.** A center offers slots. A slot is booked up to its capacity. A booking is for a Completed enrollment, with at most one active booking per enrollment (FR-89, FR-90, `ux_eb_active`).
- **Access codes.** A booking has at most one single-use `TEST-XXXX-XXXX` code that expires at slot end and is invalidated on no-show or cancel (FR-91, FR-98). Every code entry by a proctor is logged append-only, successful or not (FR-92).
- **Attempts.** A booking is sat as at most one attempt; an enrollment has at most 3 attempts, with a retake at least 14 days after a fail (FR-95). The attempt records answers to the version's exam bank (exactly one correct option per question) and focus events (FR-93, FR-94). It is frozen once graded, and `/passed` is derived from the total score (≥ 70).
- **Certificates.** A passed attempt earns at most one certificate, signed with an Ed25519 signing key (FR-96). A certificate has at most one revocation (FR-97).
- **Erasure.** On account erasure the certificate stays as id + revocation only: the attempt link, payload and signature are removed (NFR-18, SDD_04a §17).

**Traceability.** FR-89 – FR-98, FR-100, FR-102 · NFR-18 · ERD-12 · SDD_04a §17 (booking rules, erasure sequence). Sequences SEQ-50 – SEQ-52 are deferred to Detailed Design.

**SOLID gate (conceptual).** S: booking (scheduling), access code (admission), attempt (examination) and certificate (credential) are separate classes with separate lifecycles. O: no type-flag branching. L: no generalization in this panel. I: N/A. D: signature and payload are value concepts, not key material or `jsonb`. **Pass.**

## 4. Coverage of the ERD

| Result | Tables |
|---|---|
| Shown at the conceptual level | **63 / 82** tables. `messages` + `message_replies` appear as the Message hierarchy and its `replyTo` association; `tickets` as Ticket + 4 subtypes + BlockedFlag; `test_runs` as SandboxRun + 3 subtypes. |
| Modelled at the specification level (not business concepts at this level) | 19: `refresh_tokens`, `one_time_tokens`, `federated_identities`, `data_requests` (CD-10); `version_documents` (CD-11); `enrollment_status_changes`, `genesis_confirmations` (CD-12); `standup_prompts`, `standup_responses` (CD-13); `paste_events` (CD-14); `test_run_files` (CD-15); `agent_tool_calls`, `mentor_guardrail_events`, `mentor_hint_counts` (CD-17); `jobs` (CD-18); `llm_usage`, `token_budgets`, `audit_log_entries`, `security_events` (CD-23) |

The specification level will close the remaining 19, so the 82 / 82 check is re-run when CD-24 is complete.

## 5. Points for Review

| # | Item | Proposal |
|---|---|---|
| P-13 | Panels | CD-01 as two panels and CD-02 as four, keeping each diagram near 15 classes (C-1). |
| I-25 | Portfolio multiplicity | Learner — Portfolio `1 — 0..1`, following ERD-00 (`users ||--o| portfolios`), because the schema allows a learner without a portfolio. If every learner must have one from registration, IdentitySvc creates it and the end becomes `1`. |
| I-26 | Acceptance criteria and test suites per ticket template | `0..*` with the constraint "≥ 1 for a story", because Buffer templates are not required to carry them. If the team wants every template to have AC and suites, the ends become `1..*` and PublicationPolicy enforces it. |
