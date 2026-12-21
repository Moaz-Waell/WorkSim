# WorkSim — SDD §4, Step 4B: Class Diagrams — Batch 4: Specification Level (Packages E, F, G)

> Part of `claude/SDD_04_Class_Diagram.md` (index: conventions C-1 – C-13, CD-00, package catalogue, patterns, SOLID gate, UML standards). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-032 · SDD_03 (locked) · SDD_04a rev. 2 (locked) · Batches 1 – 3 and CD-03 (locked). Notation: `SDD_04b2` §1. Enumerations: CD-03a. Shared core types: CD-03c. Every diagram is validated with mermaid-cli 11.
> **Status:** **approved and locked 2026-11-18** (P-16 approved; I-34 – I-38 confirmed). Contents: **CD-14a/b** Package E (Workspace & Code Versioning), **CD-15a/b** Package F (Sandbox Execution), **CD-16a/b/c** Package G (Pull Requests, Code Review & QA).

**Type names used in signatures** (value types of `domain/workspace`, not drawn as boxes): `FileSet` = path → file content; `FileChanges` = path → new content or deletion; `LineSet` = set of line numbers; `SourceRef` = the merge source (`MainSource` + PR revision id or event instance id); `EventTime` = a `WallInstant` and its `BusinessInstant` (ADR-028).

---

## 1. Package E — Workspace & Code Versioning (CD-14)

### 1.1 CD-14a — `Codebase` aggregate, `main` revisions, manifests and diffs

```mermaid
classDiagram
    direction TB
    class Enrollment {
        <<stub · CD-12a>>
    }
    class PrRevision {
        <<stub · CD-16a>>
    }
    class EventInstance {
        <<stub · CD-19>>
    }
    class ObjectStore {
        <<stub · CD-25>>
    }
    class Codebase {
        <<aggregate root>>
        -id: CodebaseId
        -enrollmentId: EnrollmentId
        -headSeq: int
        -updatedAt: WallInstant
        +start(enrollment: EnrollmentId, starter: SnapshotManifest, now: WallInstant)$ Codebase
        +head() MainRevision
        +advance(manifest: SnapshotManifest, source: SourceRef, limits: RepoLimits, now: WallInstant) MainRevision
        +isHead(revisionId: MainRevisionId) bool
    }
    class MainRevision {
        <<entity · append-only>>
        -id: MainRevisionId
        -seq: int
        -parentId: MainRevisionId [0..1]
        -source: MainSource
        -manifest: SnapshotManifest
        -changedPaths: frozenset~FilePath~
        -/fileCount: int
        -/totalBytes: int
        -sourcePrRevisionId: PrRevisionId [0..1]
        -sourceEventId: EventInstanceId [0..1]
        -createdAt: WallInstant
        +touches(paths: frozenset~FilePath~) bool
    }
    class SnapshotManifest {
        <<value object>>
        +entries: Map~FilePath, BlobRef~
        +fileCount() int
        +totalBytes() int
        +overlay(changes: FileChanges) SnapshotManifest
        +changedPathsVs(other: SnapshotManifest) frozenset~FilePath~
    }
    class BlobRef {
        <<value object>>
        +sha256: ContentHash
        +size: int
        +objectKey() ObjectKey
    }
    class RepoLimits {
        <<policy>>
        +maxFileBytes: int = 1 MB
        +maxFiles: int = 200
        +maxRepoBytes: int = 10 MB
        +checkFile(path: FilePath, size: int) None
        +checkManifest(manifest: SnapshotManifest) None
    }
    class MergeCandidatePolicy {
        <<policy>>
        +build(base: MainRevision, history: list~MainRevision~, changed: FileChanges) MergeCandidate
    }
    class MergeCandidate {
        <<value object>>
        +headSeq: int
        +manifest: SnapshotManifest [0..1]
        +conflicts: frozenset~FilePath~
        +isClean() bool
    }
    class UnifiedDiff {
        <<value object>>
        +text: str
        +filesChanged: int
        +linesAdded: int
        +linesRemoved: int
        +changedLines() LineScope
    }
    class LineScope {
        <<value object>>
        +lines: Map~FilePath, LineSet~
        +contains(path: FilePath, line: int) bool
    }
    class DiffEngine {
        <<interface>>
        +unified(base: FileSet, changed: FileSet) UnifiedDiff
        +incremental(previous: FileSet, current: FileSet) UnifiedDiff
    }
    class CodebaseRepository {
        <<interface>>
        +forEnrollment(id: EnrollmentId) Codebase
        +getForUpdate(id: EnrollmentId) Codebase
        +revision(id: MainRevisionId) MainRevision
        +historySince(codebaseId: CodebaseId, seq: int) list~MainRevision~
        +add(codebase: Codebase) None
        +save(codebase: Codebase) None
    }

    Codebase "0..1" --> "1" Enrollment : enrollmentId {one codebase per enrollment}
    Codebase "1" *-- "1..*" MainRevision : revisions {ordered by seq · head = headSeq}
    MainRevision "0..1" --> "0..1" MainRevision : parentId {NULL only for r0}
    MainRevision "0..1" --> "0..1" PrRevision : sourcePrRevisionId {source = merge}
    MainRevision "0..*" --> "0..1" EventInstance : sourceEventId {source = event_patch}
    MainRevision "1" *-- "1" SnapshotManifest : manifest
    SnapshotManifest "1" *-- "0..*" BlobRef : entries {≤ 200 files · ≤ 10 MB}
    UnifiedDiff "1" *-- "1" LineScope : changedLines
    Codebase ..> RepoLimits : «use»
    MergeCandidatePolicy ..> MainRevision : «use»
    MergeCandidatePolicy ..> MergeCandidate : «create»
    DiffEngine ..> UnifiedDiff : «create»
    ObjectStore ..> BlobRef : «use»
    CodebaseRepository ..> Codebase : «use»

    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style PrRevision fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style EventInstance fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style ObjectStore fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **`Codebase` (one per enrollment, FR-36).** Holds the protected `main` pointer `headSeq`.
  - `start()` creates r0 from the version's starter manifest (SEQ-13, through `EnrollmentCreated`, I-27).
  - `advance()` is the only way `main` moves. It appends revision `headSeq + 1` with `parentId` = the current head, checks the SF-08 limits, and records `MainAdvanced`. Its source is either a merge (`sourcePrRevisionId`, SEQ-30) or an event patch (`sourceEventId`, FR-71); `ck_mr_source` is enforced in the method.
  - Callers lock the codebase with `getForUpdate` before a merge, so two merges cannot both claim the same `seq` (`ux_mr_seq` is the backstop).
- **`MainRevision` (append-only, ADR-005).** Immutable. The manifest maps every path to a content-addressed `BlobRef` (SHA-256 + size) in S3; the content never sits in PostgreSQL (ADR-024). `changedPaths` lists the paths that differ from the parent, which revalidation and "Update from main" need (SEQ-31, FR-42). `fileCount` and `totalBytes` are derived from the manifest.
- **Partial loading (I-35).** The aggregate composes all its revisions, but the mapper loads only the head. Older revisions are read on demand through `CodebaseRepository.revision()` and `historySince()`; they never change, so no lock is needed.
- **`RepoLimits` (SF-08).** One policy for the three limits: 1 MB per file, 200 files, 10 MB per repository. The same object is used when saving a file (CD-14b) and when `main` advances, so a merge can never create a revision that a working copy could not hold (`ck_mr_limits`, `ck_wcf_size` are the backstops).
- **`MergeCandidatePolicy`.** Pure. Given the PR's base revision, the `main` revisions since then and the changed files, it returns a `MergeCandidate`: the candidate manifest (current head + changed files), or the set of paths that were also changed on `main` (`conflicts`). One rule serves three flows: the QA candidate (SEQ-30), revalidation of open PRs (SEQ-31, FR-49) and "Update from main" on a working copy (SEQ-22, FR-42).
- **`DiffEngine` port (P-16).** Produces the unified diff against the base `main` revision and the incremental diff against the previous PR revision (FR-43, FR-47(c)). `UnifiedDiff.changedLines()` gives the `LineScope` that the round-2/3 scope rule uses (CD-16b). The adapter wraps Python `difflib`.
- **`ObjectStore` (stub, CD-25).** Cross-cutting port (also used by identity exports and certification), so it stays in CD-25. The workspace uses it only to read and write blobs by `BlobRef.objectKey()`.

### 1.2 CD-14b — `WorkingCopy` aggregate, per-file revisions and stale-save detection

```mermaid
classDiagram
    direction TB
    class Ticket {
        <<stub · CD-13a>>
    }
    class Enrollment {
        <<stub · CD-12a>>
    }
    class MainRevision {
        <<stub · CD-14a>>
    }
    class RepoLimits {
        <<stub · CD-14a>>
    }
    class MergeCandidate {
        <<stub · CD-14a>>
    }
    class WorkingCopy {
        <<aggregate root>>
        -id: WorkingCopyId
        -ticketId: TicketId
        -enrollmentId: EnrollmentId
        -baseRevisionId: MainRevisionId
        -stateVersion: StateVersion
        -passingStateVersion: StateVersion [0..1]
        -status: WorkingCopyStatus
        -staleSince: WallInstant [0..1]
        -createdAt: WallInstant
        -archivedAt: WallInstant [0..1]
        +open(ticketId: TicketId, enrollmentId: EnrollmentId, base: MainRevisionId, now: WallInstant)$ WorkingCopy
        +saveFile(path: FilePath, content: str, expected: FileRevision [0..1], session: FamilyId, limits: RepoLimits, now: WallInstant) SaveOutcome
        +deleteFile(path: FilePath, expected: FileRevision, session: FamilyId, now: WallInstant) SaveOutcome
        +recordPassingRun(version: StateVersion) None
        +canSubmitPr() bool
        +markStale(at: WallInstant) None
        +updateFromMain(candidate: MergeCandidate, newBase: MainRevisionId) ConflictSet
        +resolve(path: FilePath, resolution: FileResolution, content: str [0..1]) None
        +archive(at: WallInstant) None
    }
    class WorkingCopyFile {
        <<entity>>
        -path: FilePath
        -content: str
        -isDeleted: bool
        -revision: FileRevision
        -savedAt: WallInstant
        -savedSession: FamilyId
        -resolution: FileResolution [0..1]
    }
    class FileRevision {
        <<value object>>
        +value: int
        +next() FileRevision
    }
    class StateVersion {
        <<value object>>
        +value: int
        +next() StateVersion
    }
    class StaleSaveCheck {
        <<policy>>
        +check(current: WorkingCopyFile [0..1], expected: FileRevision [0..1]) SaveOutcome
    }
    class SaveOutcome {
        <<value object>>
        +accepted: bool
        +revision: FileRevision [0..1]
        +currentSavedAt: WallInstant [0..1]
        +currentSession: FamilyId [0..1]
    }
    class ConflictSet {
        <<value object>>
        +paths: frozenset~FilePath~
        +isEmpty() bool
    }
    class PasteEvent {
        <<entity · append-only>>
        -workingCopyId: WorkingCopyId
        -path: FilePath
        -charCount: int
        -occurredAt: WallInstant
    }
    class PasteLog {
        <<interface>>
        +append(event: PasteEvent) None
        +countFor(enrollmentId: EnrollmentId) int
    }
    class WorkingCopyRepository {
        <<interface>>
        +get(id: WorkingCopyId) WorkingCopy
        +getForUpdate(id: WorkingCopyId) WorkingCopy
        +forTicket(ticketId: TicketId) WorkingCopy [0..1]
        +activeBehind(enrollmentId: EnrollmentId, headSeq: int) list~WorkingCopy~
        +add(copy: WorkingCopy) None
        +save(copy: WorkingCopy) None
    }

    WorkingCopy "0..1" --> "1" Ticket : ticketId {learner-owned ticket · Bug with a parent uses the parent's copy}
    WorkingCopy "0..*" --> "1" Enrollment : enrollmentId
    WorkingCopy "0..*" --> "1" MainRevision : baseRevisionId
    WorkingCopy "1" *-- "0..*" WorkingCopyFile : files {modified files only · one per path}
    WorkingCopy "1" *-- "1" StateVersion : stateVersion {+1 per accepted save}
    WorkingCopyFile "1" *-- "1" FileRevision : revision {≥ 1}
    PasteEvent "0..*" --> "1" WorkingCopy : workingCopyId {charCount > 200}
    WorkingCopy ..> StaleSaveCheck : «use»
    WorkingCopy ..> RepoLimits : «use»
    WorkingCopy ..> MergeCandidate : «use»
    StaleSaveCheck ..> SaveOutcome : «create»
    WorkingCopy ..> ConflictSet : «create»
    PasteLog ..> PasteEvent : «use»
    WorkingCopyRepository ..> WorkingCopy : «use»

    style Ticket fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style MainRevision fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style RepoLimits fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style MergeCandidate fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style PasteEvent fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style PasteLog fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
```

**Walkthrough.**
- **`WorkingCopy` (one per learner-owned ticket, ADR-024).** Stores only the files modified relative to its base `main` revision, one `WorkingCopyFile` per path. Untouched files are read from the immutable base revision. A Bug ticket with a parent uses its parent's working copy (SDD_04a §17, SEQ-30).
- **Autosave and stale saves (FR-37, FR-38, SEQ-22).** `saveFile(path, content, expected, …)`:
  1. checks the SF-08 limits through `RepoLimits`;
  2. asks `StaleSaveCheck` whether `expected` equals the file's current `FileRevision`;
  3. if so, writes the content, sets revision + 1 and `stateVersion` + 1, and returns an accepted `SaveOutcome`;
  4. if not, returns a rejected `SaveOutcome` carrying the current `savedAt` and the saving session, which drive the "Reload latest / Overwrite" dialog (UI-33).
  In SQL this is `UPDATE … WHERE revision = expected` (optimistic offline lock); 0 rows updated is the stale case.
- **Submit gate (FR-43, UI-36).** `recordPassingRun(version)` is called when a visible run on that state passed; `canSubmitPr()` is true only while `passingStateVersion = stateVersion`, so any later save disables Submit PR (`ck_wc_passing`).
- **Update from main (FR-42).** `markStale()` sets `staleSince` when `main` advances past the base. `updateFromMain(candidate, newBase)` rebases: files not in `candidate.conflicts` move onto the new base; each conflicting path is returned in a `ConflictSet` and resolved per file with `resolve(path, keep_mine | take_main | edit_manually)`.
- **Paste telemetry «C» (FR-88).** `PasteEvent` is its own append-only log behind the `PasteLog` port (unbounded, read only as a count on the portfolio), not part of the aggregate.

### 1.3 Domain events (Package E)

| Event | Handlers (same Unit of Work) |
|---|---|
| `MainAdvanced` (SnapshotSvc, L3) | SnapshotSvc marks the enrollment's active working copies stale and notifies the learner (FR-42); **ReviewSvc (L4)** ensures one pending `revalidate_open_prs` job (FR-49, SEQ-31) — I-34 |
| `WorkingCopySaved` | None; SnapshotSvc records learner activity through EnrollSvc (FR-69) in the same call |

### 1.4 Implementation mapping (CD-14)

| Domain class | Module | SQL table(s) | Mapper | Repository (realizes) |
|---|---|---|---|---|
| `Codebase`, `MainRevision` | `app/domain/workspace/codebase.py` | `repositories` (the table name stays; the class is `Codebase` to avoid clashing with the Repository pattern), `main_revisions` (append-only; `manifest` jsonb → `SnapshotManifest`) | `CodebaseMapper` (root + head revision; older revisions on demand) | `SqlAlchemyCodebaseRepository` (`CodebaseRepository`): `getForUpdate` = `SELECT … FROM repositories FOR UPDATE`; `historySince` uses `ux_mr_seq` |
| `SnapshotManifest`, `BlobRef`, `UnifiedDiff`, `LineScope`, `MergeCandidate` | `app/domain/workspace/values.py` | jsonb inside `main_revisions.manifest`, `pr_revisions.snapshot_manifest`, `test_runs.candidate_manifest` | owning mappers | — |
| `RepoLimits`, `MergeCandidatePolicy` | `app/domain/workspace/policies.py` | — (pure) | — | — |
| `DiffEngine` | `app/services/ports/diff_engine.py` | — | — | `DifflibDiffEngine` (`app/infrastructure/adapters/difflib_diff.py`) |
| `WorkingCopy`, `WorkingCopyFile`, `FileRevision`, `StateVersion`, `StaleSaveCheck`, `SaveOutcome`, `ConflictSet` | `app/domain/workspace/working_copy.py` | `working_copies`, `working_copy_files` (PK `(working_copy_id, path)`) | `WorkingCopyMapper` (whole aggregate; file saves as conditional `UPDATE … WHERE revision = :expected`) | `SqlAlchemyWorkingCopyRepository` (`WorkingCopyRepository`): `activeBehind` uses `ix_wc_enrollment_active` |
| `PasteEvent` «C» | `app/domain/workspace/paste.py` | `paste_events` (append-only) | `PasteEventMapper` | `SqlAlchemyPasteLog` (`PasteLog`): insert and count only (`ix_pe_wc`) |

### 1.5 Traceability and SOLID gate

**Traceability.** FR-34, FR-36 – FR-38, FR-42, FR-43, FR-49, FR-88, SF-08, UI-32, UI-33, UI-36 · ADR-005, ADR-024, ADR-032 · SEQ-13, SEQ-22, SEQ-23, SEQ-26, SEQ-30, SEQ-31 · ERD-05 (`repositories`, `main_revisions`, `working_copies`, `working_copy_files`, `paste_events`) · I-27.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-14a | `Codebase` guards the head pointer; limits, merge-candidate building and diffing are separate classes | A new revision source is a `MainSource` literal plus a `SourceRef` case; no branching outside `advance()` | No subtypes | `DiffEngine` (2 operations) and `CodebaseRepository` are separate; blob I/O stays behind `ObjectStore` | The domain depends on no port; ports depend on domain types (`ObjectStore ..> BlobRef`) | **Pass** |
| CD-14b | The working copy holds the save and rebase rules; the stale check is one policy; paste telemetry is a separate log | New resolution choices are `FileResolution` literals | No subtypes | `WorkingCopyRepository` and the 2-operation `PasteLog` are separate | Optimistic locking is expressed with domain values (`FileRevision`, `StateVersion`), not SQL | **Pass** |

`CodebaseRepository` and `WorkingCopyRepository` have 6 operations each, above the guideline of 1 – 4. All are used together by SnapshotSvc; the reads are the history and lookup needs of the same aggregate.

---

## 2. Package F — Sandbox Execution (CD-15)

### 2.1 CD-15a — `SandboxRun` hierarchy and results

```mermaid
classDiagram
    direction TB
    class Enrollment {
        <<stub · CD-12a>>
    }
    class TestSuite {
        <<stub · CD-11b>>
    }
    class WorkingCopy {
        <<stub · CD-14b>>
    }
    class PrRevision {
        <<stub · CD-16a>>
    }
    class MainRevision {
        <<stub · CD-14a>>
    }
    class SandboxRun {
        <<abstract · aggregate root>>
        -id: SandboxRunId
        -enrollmentId: EnrollmentId
        -suiteId: TestSuiteId
        -image: SandboxImage
        -status: RunStatus
        -superseded: bool
        -requestedAt: WallInstant
        -startedAt: WallInstant [0..1]
        -finishedAt: WallInstant [0..1]
        +kind()* RunKind
        +start(at: WallInstant) None
        +complete(outcome: RunOutcome, results: list~TestCaseResult~, at: WallInstant) None
        +isTerminal() bool
        +passed() bool
        +markSuperseded() None
    }
    class VisibleTestRun {
        <<entity>>
        -workingCopyId: WorkingCopyId
        -stateVersion: StateVersion
        +kind() RunKind
    }
    class GateRun {
        <<entity>>
        -prRevisionId: PrRevisionId
        -purpose: GatePurpose
        -lintPassed: bool [0..1]
        +kind() RunKind
        +passed() bool
    }
    class QaRun {
        <<entity>>
        -prRevisionId: PrRevisionId
        -candidateRevisionId: MainRevisionId
        -candidateManifest: SnapshotManifest [0..1]
        -firstQaRun: bool
        +kind() RunKind
        +markFirstQaRun() None
    }
    class RunFile {
        <<entity · append-only>>
        -path: FilePath
        -content: str
        -isDeleted: bool
    }
    class TestCaseResult {
        <<entity · append-only>>
        -name: TestName
        -category: Category [0..1]
        -outcome: TestOutcome
        -message: str [0..1]
        -stackTrace: str [0..1]
        -durationMs: int [0..1]
        +isFailure() bool
    }
    class RunOutcome {
        <<value object>>
        +status: RunStatus
        +output: str [0..1]
        +outputTruncated: bool
        +durationMs: int [0..1]
        +peakMemoryBytes: int [0..1]
    }
    class SandboxRunRepository {
        <<interface>>
        +get(id: SandboxRunId) SandboxRun
        +getForUpdate(id: SandboxRunId) SandboxRun
        +add(run: SandboxRun) None
        +save(run: SandboxRun) None
        +latestVisible(workingCopyId: WorkingCopyId) VisibleTestRun [0..1]
        +forRevision(prRevisionId: PrRevisionId, kind: RunKind) list~SandboxRun~
    }

    SandboxRun <|-- VisibleTestRun
    SandboxRun <|-- GateRun
    SandboxRun <|-- QaRun
    SandboxRun "0..*" --> "1" Enrollment : enrollmentId
    SandboxRun "0..*" --> "1" TestSuite : suiteId {pinned to the enrollment's content version}
    SandboxRun "1" *-- "0..1" RunOutcome : outcome {set once terminal · frozen}
    SandboxRun "1" *-- "0..*" TestCaseResult : results {name unique per run}
    VisibleTestRun "0..*" --> "1" WorkingCopy : workingCopyId
    VisibleTestRun "1" *-- "0..*" RunFile : frozenFiles {changed files at request time}
    GateRun "0..*" --> "1" PrRevision : prRevisionId
    QaRun "0..*" --> "1" PrRevision : prRevisionId {≤ 1 first QA run per revision}
    QaRun "0..*" --> "1" MainRevision : candidateRevisionId {main M of the candidate}
    SandboxRunRepository ..> SandboxRun : «use»

    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style TestSuite fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style WorkingCopy fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style PrRevision fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style MainRevision fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **One hierarchy, one table (I-22, ADR-021).** `SandboxRun` is abstract; `VisibleTestRun`, `GateRun` and `QaRun` map to `test_runs` by `kind`. Each subtype adds only its own links, which are exactly the `ck_tr_visible`, `ck_tr_gate`, `ck_tr_qa` and `ck_tr_purpose` rules:
  - `VisibleTestRun` tests a working copy at one `StateVersion` and keeps the frozen changed files (`RunFile`, SEQ-23), so later saves cannot change what was tested.
  - `GateRun` tests a PR revision for a `GatePurpose` (submission or revalidation, FR-44, FR-49); it passes only when the suite passed **and** the linter passed.
  - `QaRun` runs the hidden suite on the merge candidate built from `main` M (`candidateRevisionId`, FR-48). `markFirstQaRun()` marks the run that counts for MT-1; at most one per revision (`ux_tr_first_qa`).
- **Frozen once terminal.** `complete(outcome, results)` is allowed once. After that only the one-way flags change: `markSuperseded()` and `markFirstQaRun()`, set by ReviewSvc in the result transaction (SDD_04a rev. 2, SEQ-30).
- **Results.** `RunOutcome` holds the terminal status (Passed, Failed, Time Limit Exceeded, Out of Memory, Process Limit), the output capped at 64 KB with the truncation flag, duration and peak memory (FR-41, NFR-26). `TestCaseResult` names are unique per run (`ux_tcr_name`).
- **Rate limit (FR-40).** 20 runs per learner per rolling 10 minutes is checked by SnapshotSvc through the `RateLimiter` port (CD-25) before a run is created; the queue position comes from `JobScheduling.queuePosition()` (CD-18a).

### 2.2 CD-15b — Run specification, runner port, track profiles and redaction

```mermaid
classDiagram
    direction TB
    class SandboxRun {
        <<stub · CD-15a>>
    }
    class TestCaseResult {
        <<stub · CD-15a>>
    }
    class TestSuite {
        <<stub · CD-11b>>
    }
    class RunSpecBuilder {
        <<factory>>
        +build(run: SandboxRun, profile: TrackProfile, files: StagedFiles, suite: TestSuite, limits: ResourceLimits) RunSpec
    }
    class RunSpec {
        <<value object>>
        +runId: SandboxRunId
        +image: SandboxImage
        +files: StagedFiles
        +suiteKey: ObjectKey
        +testCommand: list~str~
        +lintCommand: list~str~ [0..1]
        +limits: ResourceLimits
    }
    class ResourceLimits {
        <<value object>>
        +wallClock: Duration = 20 s
        +memoryBytes: int
        +cpus: Decimal
        +pids: int
        +outputBytes: int = 64 KB
        +network: bool = false
    }
    class SandboxRunner {
        <<interface>>
        +execute(spec: RunSpec) RunEnvelope
    }
    class RunEnvelope {
        <<value object>>
        +status: RunStatus
        +rawReport: str [0..1]
        +output: str [0..1]
        +outputTruncated: bool
        +lintPassed: bool [0..1]
        +durationMs: int
        +peakMemoryBytes: int
    }
    class TrackProfile {
        <<interface>>
        +image() SandboxImage
        +testCommand(kind: RunKind) list~str~
        +lintCommand() list~str~
        +parseReport(raw: str, index: TestIndex) list~TestCaseResult~
    }
    class FrontendProfile {
        <<policy>>
    }
    class BackendProfile {
        <<policy>>
    }
    class HiddenResultRedactor {
        <<policy>>
        +redact(results: list~TestCaseResult~, suite: TestSuiteKind) list~TestCaseResult~
        +failingSummary(results: list~TestCaseResult~) FailingTestSummary
    }
    class FailingTestSummary {
        <<value object>>
        +failures: list~NamedCategory~
        +isEmpty() bool
    }

    TrackProfile <|.. FrontendProfile
    TrackProfile <|.. BackendProfile
    RunSpec "1" *-- "1" ResourceLimits : limits {SF-01 – SF-04 applied at container creation}
    RunSpecBuilder ..> SandboxRun : «use»
    RunSpecBuilder ..> TrackProfile : «use»
    RunSpecBuilder ..> TestSuite : «use»
    RunSpecBuilder ..> RunSpec : «create»
    SandboxRunner ..> RunSpec : «use»
    SandboxRunner ..> RunEnvelope : «create»
    TrackProfile ..> TestCaseResult : «create»
    HiddenResultRedactor ..> TestCaseResult : «use»
    HiddenResultRedactor ..> FailingTestSummary : «create»

    style SandboxRun fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style TestCaseResult fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style TestSuite fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **`RunSpecBuilder`.** Builds the immutable `RunSpec` for the worker: image, staged files (frozen working-copy files over the base revision for visible runs, the PR snapshot or merge candidate for gate and QA runs, ADR-024), the pinned suite (FR-101), the commands from the track profile and the `ResourceLimits`.
- **`ResourceLimits` (ADR-006, SF-01 – SF-04).** 20 s wall clock, memory, CPU and PID limits, 64 KB output, no network. They are part of the spec, so the runner applies them when the container is created and a container never exists without them (SEQ-02).
- **`SandboxRunner` port (P-16).** One operation, `execute(spec)`. The Docker adapter maps the container exit to a `RunEnvelope`: OOM kill → Out of Memory, `pids.events` → Process Limit, timeout → Time Limit Exceeded. Only the worker holds the Docker socket.
- **`TrackProfile` (Strategy).** `FrontendProfile` (`fe_node`: Vitest + ESLint) and `BackendProfile` (`be_python`: pytest + ruff) supply the image, the test and lint commands and the report parser. A new track is a new profile, with no change to the runner or the services (FR-35).
- **`HiddenResultRedactor` (ADR-009, FR-48, NFR-22).** Applied before hidden-suite results are stored (I-37): a hidden-suite `TestCaseResult` keeps only name, category, outcome and duration; message and stack trace are dropped. `failingSummary()` lists failing names and categories for the Bug ticket and the published event. Hidden test source and expected values never leave the runner.

### 2.3 Domain events (Package F)

None. The worker passes a completed run directly to the owning service in the result transaction (`on_run_completed`, SEQ-02): visible runs to SnapshotSvc, gate and QA runs to ReviewSvc. The events below are raised by those services' aggregates (CD-14b, CD-16a).

### 2.4 Implementation mapping (CD-15)

| Domain class | Module | SQL table(s) | Mapper | Repository (realizes) |
|---|---|---|---|---|
| `SandboxRun`, `VisibleTestRun`, `GateRun`, `QaRun`, `RunOutcome` | `app/domain/sandbox/run.py` | `test_runs` (discriminator `kind`; `status`, `output`, `output_truncated`, `duration_ms`, `peak_memory_bytes` → `RunOutcome`) | `SandboxRunMapper`: `kind` selects the subclass | `SqlAlchemySandboxRunRepository` (`SandboxRunRepository`): `latestVisible` uses `ix_tr_wc`; `forRevision` uses `ix_tr_revision` |
| `RunFile` | `app/domain/sandbox/run.py` | `test_run_files` (append-only) | `SandboxRunMapper` (insert only) | same |
| `TestCaseResult` | `app/domain/sandbox/run.py` | `test_case_results` (append-only) | `SandboxRunMapper` (insert only) | same |
| `RunSpec`, `ResourceLimits`, `RunEnvelope`, `FailingTestSummary` | `app/domain/sandbox/values.py` | — (in memory; the job payload carries only the run id) | — | — |
| `RunSpecBuilder`, `HiddenResultRedactor`, `TrackProfile`, `FrontendProfile`, `BackendProfile` | `app/domain/sandbox/{spec,redaction,profiles}.py` | — (pure) | — | — |
| `SandboxRunner` | `app/services/ports/sandbox_runner.py` | — | — | `DockerSandboxRunner` (`app/infrastructure/adapters/docker_runner.py`) |

### 2.5 Traceability and SOLID gate

**Traceability.** FR-35, FR-39 – FR-41, FR-44, FR-48, FR-73, FR-101, SF-01 – SF-04, NFR-09, NFR-14, NFR-22, NFR-26 · ADR-006, ADR-009, ADR-021, ADR-024 · SEQ-02, SEQ-23, SEQ-26, SEQ-30 · ERD-05 (`test_runs`, `test_run_files`, `test_case_results`) · I-22.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-15a | The run holds its lifecycle; the outcome and per-test results are separate value and entity classes | Run kinds are subtypes; a new kind is a subclass plus a `RunKind` literal | Every subtype keeps `start` / `complete` / `isTerminal`; `GateRun.passed()` only adds the lint condition | `SandboxRunRepository` serves SnapshotSvc and ReviewSvc for one aggregate | No Docker or SQL types | **Pass** |
| CD-15b | Spec building, execution, track specifics and redaction are four classes | Tracks are `TrackProfile` strategies | Both profiles are substitutable behind `TrackProfile` | `SandboxRunner` has 1 operation, `TrackProfile` 4 | The domain builds specs; only the adapter knows Docker | **Pass** |

`SandboxRunRepository` has 6 operations, above the guideline of 1 – 4. The two read operations are the latest visible run (Submit PR gate) and the runs of a revision (timeline, MT-1); both belong to the same aggregate.

---

## 3. Package G — Pull Requests, Code Review & QA (CD-16)

### 3.1 CD-16a — `PullRequest` aggregate and its append-only history

```mermaid
classDiagram
    direction TB
    class Ticket {
        <<stub · CD-13a>>
    }
    class Enrollment {
        <<stub · CD-12a>>
    }
    class MainRevision {
        <<stub · CD-14a>>
    }
    class SandboxRun {
        <<stub · CD-15a>>
    }
    class SquadMember {
        <<stub · CD-12a>>
    }
    class PullRequest {
        <<aggregate root>>
        -id: PullRequestId
        -ticketId: TicketId
        -enrollmentId: EnrollmentId
        -status: PrStatus
        -currentRevisionNo: int
        -llmRoundsUsed: int
        -createdAt: WallInstant
        -mergedAt: WallInstant [0..1]
        +open(ticketId: TicketId, enrollmentId: EnrollmentId, first: RevisionDraft, now: WallInstant)$ PullRequest
        +resubmit(draft: RevisionDraft, rebaseOnly: bool, now: WallInstant) PrRevision
        +recordGate(run: SandboxRunId, passed: bool, at: EventTime) None
        +recordReview(decision: ReviewDecision, at: EventTime) ReviewRound [0..1]
        +markNeedsUpdate(at: EventTime) None
        +recordQa(run: SandboxRunId, passed: bool, at: EventTime) None
        +merge(main: MainRevisionId, at: EventTime) None
        +withdraw(at: EventTime) None
        +reply(commentId: CommentId, author: Actor, body: str, now: WallInstant) CommentReply
        +resolve(commentId: CommentId, now: WallInstant) CommentResolution
        +openBlockingComments() list~ReviewComment~
        +latestVerdict() Verdict [0..1]
    }
    class PrRevision {
        <<entity · append-only>>
        -id: PrRevisionId
        -revisionNo: int
        -previousRevisionId: PrRevisionId [0..1]
        -baseRevisionId: MainRevisionId
        -snapshot: SnapshotManifest
        -submittedStateVersion: StateVersion
        -unifiedDiff: UnifiedDiff
        -incrementalDiff: UnifiedDiff [0..1]
        -rebaseOnly: bool
        -submittedAt: WallInstant
        +sameFilesAs(other: PrRevision) bool
        +changedLines() LineScope
    }
    class RevisionEvent {
        <<entity · append-only>>
        -kind: RevisionEventKind
        -testRunId: SandboxRunId [0..1]
        -reviewRoundId: ReviewRoundId [0..1]
        -detail: EventDetail
        -occurredAt: WallInstant
        -occurredB: BusinessInstant
    }
    class ReviewRound {
        <<entity · append-only>>
        -id: ReviewRoundId
        -roundNo: int
        -kind: RoundKind
        -proposedVerdict: Verdict [0..1]
        -recordedVerdict: Verdict
        -verdictRule: str [0..1]
        -reviewedAt: WallInstant
        -reviewedB: BusinessInstant
        +countsForMt2() bool
    }
    class ReviewComment {
        <<entity · append-only>>
        -id: CommentId
        -filePath: FilePath
        -line: int
        -severity: Severity
        -proposedSeverity: Severity
        -/downgraded: bool
        -body: str
        -createdAt: WallInstant
        +isBlocking() bool
        +isAddressed() bool
    }
    class CommentReply {
        <<entity · append-only>>
        -author: ActorKind
        -authorMemberId: SquadMemberId [0..1]
        -body: str
        -createdAt: WallInstant
    }
    class CommentResolution {
        <<entity · append-only>>
        -resolvedAt: WallInstant
    }
    class PullRequestRepository {
        <<interface>>
        +get(id: PullRequestId) PullRequest
        +getForUpdate(id: PullRequestId) PullRequest
        +forTicket(ticketId: TicketId) PullRequest [0..1]
        +openFor(enrollmentId: EnrollmentId) list~PullRequest~
        +add(pr: PullRequest) None
        +save(pr: PullRequest) None
    }

    PullRequest "0..1" --> "1" Ticket : ticketId {one PR per ticket}
    PullRequest "0..*" --> "1" Enrollment : enrollmentId
    PullRequest "1" *-- "1..*" PrRevision : revisions {ordered by revisionNo}
    PrRevision "0..1" --> "0..1" PrRevision : previousRevisionId {NULL only for revision 1}
    PrRevision "0..*" --> "1" MainRevision : baseRevisionId
    PrRevision "1" *-- "0..*" RevisionEvent : timeline {ordered}
    RevisionEvent "0..*" --> "0..1" SandboxRun : testRunId
    RevisionEvent "0..*" --> "0..1" ReviewRound : reviewRoundId
    PullRequest "1" *-- "0..*" ReviewRound : rounds {LLM rounds 1 – 3 · gate-only 4+}
    ReviewRound "0..1" --> "1" PrRevision : prRevisionId {≤ 1 round per revision}
    ReviewRound "1" *-- "0..*" ReviewComment : comments
    ReviewComment "1" *-- "0..*" CommentReply : replies
    CommentReply "0..*" --> "0..1" SquadMember : authorMemberId {agent replies only}
    ReviewComment "1" *-- "0..1" CommentResolution : resolution {only after a reply}
    PullRequestRepository ..> PullRequest : «use»

    style Ticket fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style MainRevision fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SandboxRun fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SquadMember fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Aggregate.** One `PullRequest` per ticket (`ticket_id` unique). Everything that happens to it is appended inside the aggregate (FR-50): revisions, the revision timeline, review rounds, comments, replies and resolutions. Only `status`, `currentRevisionNo`, `llmRoundsUsed` and `mergedAt` change on the root (`ck_pr_rounds`, `ck_pr_merged`). ReviewSvc locks it with `getForUpdate` in every SDD_03 Phase 5 transaction.
- **Revisions (ADR-005).** `open()` creates revision 1; `resubmit()` creates revision n + 1 linked to n with the incremental diff (FR-46, FR-47(c)). `rebaseOnly` is set at submission when the latest verdict is Approve and `sameFilesAs(previous)` is true: same modified files, identical content, only the base moved (ADR-026, `ck_prr_rebase`).
- **Timeline (I-23, UI-47).** Every step is a `RevisionEvent` with its `RevisionEventKind`, linked to the gate or QA run or the review round that caused it: `gate_passed`, `gate_failed`, `review_scheduled`, `approved`, `changes_requested`, `changes_requested_final`, `approval_carried_forward`, `needs_update`, `revalidated`, `withdrawn`, `qa_passed`, `qa_failed`, `qa_superseded`, `merged`.
- **Rounds (ADR-019).** `recordReview(decision)` applies a `ReviewDecision` from the review policies (CD-16b). It appends a `ReviewRound` only when `decision.recordsRound` (LLM rounds 1 – 3, gate-only rounds 4+), increments `llmRoundsUsed` for LLM rounds (`ck_rr_kind`, at most 3), appends the comments with their recorded and proposed severities (`/downgraded` is the generated column) and the timeline event. `countsForMt2()` is true for every recorded round.
- **Addressed (FR-47(d)).** `reply()` appends a `CommentReply`. `resolve()` appends a `CommentResolution` and is rejected unless a reply by the learner exists. A Blocking comment is addressed exactly when it has both. `openBlockingComments()` drives UI-46 and the verdict rules.
- **QA and merge.** `recordQa(run, passed)` appends `qa_passed` or `qa_failed`; `merge(main)` sets `status = merged` and appends `merged` after SnapshotSvc has advanced `main` (SEQ-30). `markNeedsUpdate()` and `withdraw()` cover FR-49 and the learner's withdrawal.

### 3.2 CD-16b — Review convergence strategies (FR-47, ADR-019, ADR-025, ADR-026)

```mermaid
classDiagram
    direction TB
    class PullRequest {
        <<stub · CD-16a>>
    }
    class LineScope {
        <<stub · CD-14a>>
    }
    class ReviewPolicySelector {
        <<factory>>
        +select(ctx: ReviewContext) ReviewRoundPolicy
    }
    class ReviewContext {
        <<value object>>
        +llmRoundsUsed: int
        +gatePassed: bool
        +latestVerdict: Verdict [0..1]
        +rebaseOnly: bool
        +changedLines: LineScope
        +openEarlierBlocking: int
    }
    class ReviewRoundPolicy {
        <<interface>>
        +roundKind() RoundKind [0..1]
        +needsLlmReview() bool
        +reviewScope(ctx: ReviewContext) ReviewScope
        +decide(ctx: ReviewContext, proposal: LlmReviewProposal [0..1]) ReviewDecision
    }
    class FullReviewPolicy {
        <<policy>>
    }
    class IncrementalReviewPolicy {
        <<policy>>
    }
    class FinalReviewPolicy {
        <<policy>>
    }
    class GateOnlyPolicy {
        <<policy>>
    }
    class RebaseOnlyPolicy {
        <<policy>>
    }
    class LlmReviewProposal {
        <<value object>>
        +proposedVerdict: Verdict
        +comments: list~ProposedComment~
    }
    class ReviewDecision {
        <<value object>>
        +recordsRound: bool
        +roundKind: RoundKind [0..1]
        +proposedVerdict: Verdict [0..1]
        +recordedVerdict: Verdict
        +verdictRule: str [0..1]
        +comments: list~CommentDraft~
        +event: RevisionEventKind
    }
    class VerdictNormalizer {
        <<policy>>
        +normalize(proposed: Verdict, openBlocking: int) VerdictWithRule
    }
    class AddressedSpec {
        <<policy>>
        +isAddressed(comment: ReviewComment) bool
        +openBlocking(pr: PullRequest) int
    }

    ReviewRoundPolicy <|.. FullReviewPolicy
    ReviewRoundPolicy <|.. IncrementalReviewPolicy
    ReviewRoundPolicy <|.. FinalReviewPolicy
    ReviewRoundPolicy <|.. GateOnlyPolicy
    ReviewRoundPolicy <|.. RebaseOnlyPolicy
    ReviewPolicySelector "1" --> "5" ReviewRoundPolicy : policies {R1 · R2 · R3 · R4+ · rebase-only}
    ReviewPolicySelector ..> ReviewContext : «use»
    ReviewRoundPolicy ..> ReviewContext : «use»
    ReviewRoundPolicy ..> LlmReviewProposal : «use»
    ReviewRoundPolicy ..> ReviewDecision : «create»
    ReviewContext ..> LineScope : «use»
    IncrementalReviewPolicy ..> LineScope : «use» scope rule
    FinalReviewPolicy ..> LineScope : «use» scope rule
    FullReviewPolicy ..> VerdictNormalizer : «use»
    IncrementalReviewPolicy ..> VerdictNormalizer : «use»
    AddressedSpec ..> PullRequest : «use»

    style PullRequest fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style LineScope fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Selection (Factory + Strategy).** After a gate passes, ReviewSvc builds a `ReviewContext` (LLM rounds used, latest verdict, rebase-only flag, the revision's `LineScope`, the number of earlier Blocking comments still open from `AddressedSpec`) and asks `ReviewPolicySelector` for the policy:

| Condition (checked in this order) | Policy | LLM review | Round recorded | MT-2 round |
|---|---|---|---|---|
| `rebaseOnly` and latest verdict Approve | `RebaseOnlyPolicy` (FR-47(i), ADR-026) | No | No; event `approval_carried_forward` | No |
| `llmRoundsUsed = 0` | `FullReviewPolicy` (R1, FR-47(b)) | Full diff vs base `main` | `llm`, round 1 | Yes |
| `llmRoundsUsed = 1` | `IncrementalReviewPolicy` (R2, FR-47(c)) | Incremental diff + earlier comments | `llm`, round 2 | Yes |
| `llmRoundsUsed = 2` | `FinalReviewPolicy` (R3, FR-47(c), (e)) | Incremental diff + earlier comments | `llm`, round 3 | Yes |
| `llmRoundsUsed = 3` | `GateOnlyPolicy` (R4+, FR-47(f)) | No; acknowledgement turn without tools | `gate_only`, round ≥ 4 | Yes |

- **Decisions.**
  - `FullReviewPolicy` and `IncrementalReviewPolicy` record the LLM's verdict through `VerdictNormalizer`: Approve becomes Request Changes while any Blocking comment is open (ADR-025, rule `adr025`). The incremental policy first applies the scope rule: a new Blocking comment anchored outside the revision's `LineScope` is recorded as Non-blocking with its proposed severity kept (FR-47(c), (h)).
  - `FinalReviewPolicy` applies the scope rule, then records Approve if every earlier Blocking comment is addressed, whatever the LLM proposed, with all round-3 remarks Non-blocking; otherwise Changes Requested (Final), keeping in-scope round-3 Blocking comments (FR-47(e), rule `fr47e`, SEQ-28).
  - `GateOnlyPolicy` records Approve if no Blocking comment is open, otherwise Changes Requested (Final) (FR-47(f), rule `fr47f`).
  - `RebaseOnlyPolicy` returns `recordsRound = false` and the `approval_carried_forward` event (I-36).
- **Termination (FR-47(g)).** The selector reads only `llmRoundsUsed`, which the LLM cannot change, so no LLM output can create a fourth LLM round or block an approval that `FinalReviewPolicy` or `GateOnlyPolicy` grants.
- **Technical failures.** If the LLM call fails or the proposal is invalid after the repair retry, no `LlmReviewProposal` reaches `decide()`; the job is retried and no round is recorded (SEQ-27, ADR-023).

### 3.3 CD-16c — QA failure, revalidation and the outcome passed to Kanban

```mermaid
classDiagram
    direction TB
    class PullRequest {
        <<stub · CD-16a>>
    }
    class PrRevision {
        <<stub · CD-16a>>
    }
    class QaRun {
        <<stub · CD-15a>>
    }
    class GateRun {
        <<stub · CD-15a>>
    }
    class BugTicket {
        <<stub · CD-13a>>
    }
    class FailingTestSummary {
        <<stub · CD-15b>>
    }
    class MergeCandidate {
        <<stub · CD-14a>>
    }
    class BugTicketFactory {
        <<factory>>
        +create(pr: PullRequest, qa: QaRun, failures: FailingTestSummary, key: DisplayKey, at: EventTime) BugTicket
    }
    class RevalidationPolicy {
        <<policy>>
        +evaluate(pr: PullRequest, candidate: MergeCandidate, gate: GateRun [0..1]) RevalidationResult
    }
    class RevalidationResult {
        <<value object>>
        +stillValid: bool
        +conflicts: frozenset~FilePath~
        +gateFailed: bool
    }
    class ReviewOutcome {
        <<value object>>
        +kind: ReviewOutcomeKind
        +pullRequestId: PullRequestId
        +revisionNo: int
        +of(event: RevisionEventKind, pr: PullRequest)$ ReviewOutcome
    }

    BugTicketFactory ..> PullRequest : «use»
    BugTicketFactory ..> QaRun : «use»
    BugTicketFactory ..> FailingTestSummary : «use»
    BugTicketFactory ..> BugTicket : «create»
    RevalidationPolicy ..> MergeCandidate : «use»
    RevalidationPolicy ..> GateRun : «use»
    RevalidationPolicy ..> RevalidationResult : «create»
    ReviewOutcome "0..*" --> "1" PullRequest : pullRequestId
    ReviewOutcome ..> PrRevision : «use» revisionNo

    style PullRequest fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style PrRevision fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style QaRun fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style GateRun fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style BugTicket fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style FailingTestSummary fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style MergeCandidate fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **`BugTicketFactory` (FR-48).** On a failed QA run, creates the linked `BugTicket` (CD-13a) with the PR's ticket as parent, the QA run as `sourceTestRunId`, and a description built from `FailingTestSummary`: failing test names and categories only, never hidden source or expected values. It lives in `domain/review` and imports `domain/kanban` (an intra-domain import, allowed by the B-7 contracts); ReviewSvc hands the ticket to `KanbanSvc.addBugTicket()` (L4 → L3) (I-38).
- **`RevalidationPolicy` (FR-49, SEQ-31).** For each open PR after `main` advanced: a clean `MergeCandidate` plus a passed revalidation `GateRun` keeps the PR valid (`revalidated`); a conflict or a failed gate gives `needs_update`, and the card returns to In Progress (T5 from Code Review, T8 from In QA).
- **`ReviewOutcome`.** The value ReviewSvc passes to KanbanSvc for T5 – T8. `of(event, pr)` maps the timeline event to a `ReviewOutcomeKind` (CD-03a), which `ReviewOutcomeGuard` checks (CD-13b, I-29).

| Timeline event | `ReviewOutcomeKind` | Kanban move |
|---|---|---|
| `gate_failed` | `gate_failed` | T5 |
| `changes_requested`, `changes_requested_final` | `changes_requested` | T5 |
| `withdrawn` | `withdrawn` | T5 |
| `needs_update` | `needs_update` | T5 (Code Review) or T8 (In QA) |
| `approved` | `approved_gate_passed` | T6 |
| `approval_carried_forward` | `approval_carried_forward` | T6 |
| `merged` (after `qa_passed`) | `qa_passed_merged` | T7 |
| `qa_failed` | `qa_failed` | T8 |

### 3.4 Domain events (Package G)

| Event | Handlers (same Unit of Work) |
|---|---|
| `PrSubmitted` | None; ReviewSvc inserts the `gate_run` job itself (SEQ-26) |
| `GatePassed`, `GateFailed` | MetricsSvc (MT-3 inputs) — index §3.2 |
| `ReviewRecorded` (rounds 1 – 3 and gate-only) | MetricsSvc (MT-2 input) |
| `ApprovalCarriedForward` | None (no MT-2 round, FR-47(i)) |
| `PrNeedsUpdate`, `PrWithdrawn` | None; ReviewSvc calls KanbanSvc with the `ReviewOutcome` |
| `QaPassed`, `QaFailed`, `PrMerged` | MetricsSvc (metric inputs, incl. MT-1 for the first QA run) |

### 3.5 Implementation mapping (CD-16)

| Domain class | Module | SQL table(s) | Mapper | Repository (realizes) |
|---|---|---|---|---|
| `PullRequest` | `app/domain/review/pull_request.py` | `pull_requests` | `PullRequestMapper` (whole aggregate) | `SqlAlchemyPullRequestRepository` (`PullRequestRepository`): `getForUpdate` = row lock; `openFor` uses `ix_pr_enrollment_open` |
| `PrRevision` | same | `pr_revisions` (append-only; `snapshot_manifest` → `SnapshotManifest`; `unified_diff`, `incremental_diff`, `files_changed`, `lines_added`, `lines_removed` → `UnifiedDiff`) | same (insert only) | same |
| `RevisionEvent` | same | `pr_revision_events` (append-only; `occurred_b` → `BusinessInstant`) | same (insert only) | same |
| `ReviewRound` | same | `review_rounds` (append-only) | same (insert only) | same |
| `ReviewComment`, `CommentReply`, `CommentResolution` | `app/domain/review/comments.py` | `review_comments` (`downgraded` generated), `comment_replies`, `comment_resolutions` (all append-only) | same (insert only) | same |
| `ReviewRoundPolicy` + 5 policies, `ReviewPolicySelector`, `ReviewContext`, `LlmReviewProposal`, `ReviewDecision`, `VerdictNormalizer`, `AddressedSpec` | `app/domain/review/policies.py`, `verdicts.py` | — (pure; the outcome is stored as rounds, comments and events) | — | — |
| `BugTicketFactory`, `RevalidationPolicy`, `RevalidationResult`, `ReviewOutcome` | `app/domain/review/{bug_factory,revalidation,outcome}.py` | — (pure; the Bug ticket is stored by KanbanSvc in `tickets`) | — | — |

### 3.6 Traceability and SOLID gate

**Traceability.** FR-43 – FR-50, FR-58, App. A T4 – T8 (rev. f), App. B MT-1 – MT-3, UI-45 – UI-48, UI-60 · ADR-005, ADR-008, ADR-009, ADR-019, ADR-023, ADR-025, ADR-026, ADR-032 · SEQ-25 – SEQ-28, SEQ-30, SEQ-31 · ERD-06 (7 tables) · I-23, I-29.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-16a | The aggregate records history and enforces the append-only and addressed rules; it does not decide verdicts | New timeline steps are `RevisionEventKind` literals | No subtypes | `PullRequestRepository` used by ReviewSvc only | No LLM, Docker or SQL types; the verdict arrives as a `ReviewDecision` | **Pass** |
| CD-16b | One policy per round type; verdict normalization and the addressed check are separate | A new round rule is a new `ReviewRoundPolicy` plus one selector row; ReviewSvc has no branch on round number | All 5 policies are substitutable behind `ReviewRoundPolicy` | `ReviewRoundPolicy` has 4 operations | Policies use value objects only; the LLM proposal is passed in | **Pass** |
| CD-16c | Bug creation, revalidation and outcome mapping are separate | New outcome kinds are one table row in `ReviewOutcome.of` | No subtypes | N/A (no interfaces) | Pure classes; KanbanSvc and SnapshotSvc are called by ReviewSvc, not by these classes | **Pass** |

`PullRequest` has 12 public operations. This is the aggregate root of one lifecycle (FR-43 – FR-50), so the operations change together; ISP applies to the interfaces, and `PullRequestRepository` has 6, used together by ReviewSvc.

---

## 4. Batch 4 Validation

| Check | Result |
|---|---|
| mermaid-cli 11.16.0 render: CD-14a, CD-14b, CD-15a, CD-15b, CD-16a, CD-16b, CD-16c | 7 / 7 OK |
| Associations, aggregations and compositions with two valid multiplicities and a role name (C-3) | 41 / 41 |
| Generalizations, realizations and dependencies with no multiplicity (C-13); every dependency stereotyped | 3 + 7 + 42 / 52 |
| Compositions with whole `1` and a part that is not an aggregate root (C-9) | 17 / 17 |
| One home per class (C-1) | 63 classes in Batch 4; 189 across CD-03c and Batches 2 – 4, 0 duplicates |
| Stub labels point to the class's real home diagram | All Batch 4 stubs correct; two older stub labels corrected (P-16, §5) |
| ERD coverage at the specification level | ERD-05 (8) + ERD-06 (7) = **15 tables** mapped; running total with Batches 2 – 3: **47 / 82** |
| SOLID gate | 7 / 7 panels pass |

## 5. Points for Review (decided 2026-11-18)

| # | Item | Decision |
|---|---|---|
| P-16 | Home of package-specific ports | **Approved.** A port used by one package is drawn in that package's diagram: `DiffEngine` in CD-14a, `SandboxRunner` in CD-15b. Cross-cutting ports (`ObjectStore`, `RateLimiter`, `WallClock`, …) stay in CD-25, which also draws every adapter. The CD-18b stub label of `SandboxRunner` changes from CD-25 to CD-15b. |
| I-34 | Revalidation trigger | **Confirmed.** `main` advances through merges (ReviewSvc) and event patches (EventSvc, same level as ReviewSvc). Both go through `Codebase.advance()` in SnapshotSvc, which records `MainAdvanced`; ReviewSvc handles it in the same Unit of Work by ensuring one pending `revalidate_open_prs` job. Added to the index §3.2 event table. |
| I-35 | Partial loading of `Codebase` | **Confirmed.** The mapper loads the root and the head revision only; older `MainRevision`s are read through `CodebaseRepository` (immutable, no lock). |
| I-36 | Rounds recorded per policy | **Confirmed.** Rebase-only carry-forward records no `review_rounds` row (only the `approval_carried_forward` event); every gate-passed gate-only resubmission records a `gate_only` round with Approve or Changes Requested (Final). This is SEQ-28 as locked, expressed through `ReviewDecision.recordsRound`. |
| I-37 | Redaction point | **Confirmed.** Hidden-suite results are redacted before they are stored, so `test_case_results` never holds a message or stack trace for a QA run (matches the ERD column notes). |
| I-38 | Bug ticket creation | **Confirmed.** `BugTicketFactory` is in Package G and creates the Package D `BugTicket`; ReviewSvc passes it to `KanbanSvc.addBugTicket()`. |
