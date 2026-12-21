# WorkSim — SDD §4, Step 4B: Class Diagrams — Batch 5: Specification Level (Packages H, J)

> Part of `claude/SDD_04_Class_Diagram.md` (index: conventions C-1 – C-13, CD-00, package catalogue, patterns, SOLID gate, UML standards). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-032 · SDD_03 (locked) · SDD_04a rev. 2 (locked) · Batches 1 – 4 and CD-03 (locked). Notation: `SDD_04b2` §1. Enumerations: CD-03a/b. Shared core types: CD-03c. Every diagram is validated with mermaid-cli 11.
> **Status:** **approved and locked 2026-11-18** (P-17 approved; I-39 – I-42 confirmed; the 6-operation `MessageRepository` and `EventInstanceRepository` accepted). Contents: **CD-17a – d** Package H (Squad Chat & Agent Orchestration), **CD-19a – c** Package J (Operational Events Engine).

**Layers in this batch.** CD-17a and CD-19a – c are `domain/` classes. CD-17b – d are mostly `agents/` classes (the orchestrator, its stages, the tools and the LLM decorator chain), drawn here because Package H owns their records (B-1, index §4.2). They are runtime objects, stereotyped «service»; the vendor adapters are «adapter».

---

## 1. Package H — Squad Chat & Agent Orchestration (CD-17)

### 1.1 CD-17a — Channels, messages, the reply link and the hint counter

```mermaid
classDiagram
    direction TB
    class Enrollment {
        <<stub · CD-12a>>
    }
    class SquadMember {
        <<stub · CD-12a>>
    }
    class Sprint {
        <<stub · CD-13c>>
    }
    class Channel {
        <<aggregate root>>
        -id: ChannelId
        -enrollmentId: EnrollmentId
        -kind: ChannelKind
        -dmMemberId: SquadMemberId [0..1]
        -defaultOwnerId: SquadMemberId
        -createdAt: WallInstant
        +defaultOwner() SquadMemberId
        +isPrivate() bool
    }
    class Message {
        <<abstract · aggregate root>>
        -id: MessageId
        -channelId: ChannelId
        -enrollmentId: EnrollmentId
        -body: MarkdownText
        -card: MessageCard [0..1]
        -createdAt: WallInstant
        -createdB: BusinessInstant
        +author()* ActorKind
    }
    class LearnerMessage {
        <<entity>>
        -clientMsgId: ClientMsgId
        -status: MessageStatus
        -queuedForId: SquadMemberId [0..1]
        -routedToId: SquadMemberId [0..1]
        +route(member: SquadMemberId) None
        +queueFor(member: SquadMemberId) None
        +markAnswered(reply: MessageId) MessageReply
        +isAnswered() bool
    }
    class AgentMessage {
        <<entity>>
        -authorMemberId: SquadMemberId
        -isFallback: bool
        -guardrail: GuardrailOutcome [0..1]
    }
    class SystemMessage {
        <<entity>>
    }
    class MessageReply {
        <<entity · append-only>>
        -agentMessageId: MessageId
    }
    class MentorHintCounter {
        <<aggregate root>>
        -enrollmentId: EnrollmentId
        -sprintId: SprintId
        -hints: int
        +increment() int
    }
    class ChannelRepository {
        <<interface>>
        +forEnrollment(id: EnrollmentId) list~Channel~
        +byKind(id: EnrollmentId, kind: ChannelKind) Channel
        +dm(id: EnrollmentId, member: SquadMemberId) Channel [0..1]
        +add(channel: Channel) None
    }
    class MessageRepository {
        <<interface>>
        +add(message: Message) MessageId
        +byClientId(channel: ChannelId, clientMsgId: ClientMsgId) LearnerMessage [0..1]
        +getForUpdate(id: MessageId) LearnerMessage
        +recent(channel: ChannelId, limit: int) list~Message~
        +since(channel: ChannelId, after: MessageId) list~Message~
        +queued(enrollmentId: EnrollmentId) list~LearnerMessage~
    }
    class HintCounterRepository {
        <<interface>>
        +getForUpdate(enrollmentId: EnrollmentId, sprintId: SprintId) MentorHintCounter
        +save(counter: MentorHintCounter) None
    }

    Message <|-- LearnerMessage
    Message <|-- AgentMessage
    Message <|-- SystemMessage
    Channel "0..*" --> "1" Enrollment : enrollmentId {4 fixed channels + DMs}
    Channel "0..*" --> "1" SquadMember : defaultOwnerId {FR-55 routing}
    Channel "0..1" --> "0..1" SquadMember : dmMemberId {kind = dm}
    Message "0..*" --> "1" Channel : channelId {ordered by id}
    LearnerMessage "0..*" --> "0..1" SquadMember : queuedForId {status queued or answered}
    AgentMessage "0..*" --> "1" SquadMember : authorMemberId
    LearnerMessage "1" *-- "0..1" MessageReply : reply {at most one reply · ADR-027}
    MessageReply "0..*" --> "1" AgentMessage : agentMessageId {one agent message may answer a queued group}
    MentorHintCounter "0..*" --> "1" Sprint : sprintId {private · excluded from metrics}
    ChannelRepository ..> Channel : «use»
    MessageRepository ..> Message : «use»
    HintCounterRepository ..> MentorHintCounter : «use»

    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SquadMember fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Sprint fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Channels (FR-51, FR-52).** Each enrollment has the four fixed channels (#general, #dev-team, #qa-testing, #mentor; `ux_ch_kind`) and «S» one DM channel per agent (`ux_ch_dm`). `defaultOwner()` gives the FR-55 owner: #general → SM, #dev-team → Tech Lead, #qa-testing → QA, #mentor → Mentor, DM → that agent. Channels are created by ChatSvc on `EnrollmentCreated` (I-27).
- **Messages (one table, I-22 style).** `Message` is abstract; the author kind is the subclass (`ck_msg_agent`, `ck_msg_learner`). The body is Markdown text, never HTML (NFR-15), and is immutable; only a learner message's status changes.
  - `LearnerMessage` carries the `clientMsgId` that makes a resend after a reconnect idempotent (`ux_msg_client`). `route()` records the routed agent (`ck_msg_routed`); `queueFor()` marks it Queued for a shift-bound agent (`ck_msg_queued`); `markAnswered()` moves Queued → Answered.
  - `AgentMessage` carries the AI author (FR-54), the fallback flag (NFR-07, FR-59) and, for the Mentor, the guardrail outcome.
  - `SystemMessage` covers system cards (e.g. the authored incident announcement when the LLM is unavailable).
- **One reply per learner message (FR-55, ADR-027).** `MessageReply` is part of the learner message (its key is the learner message), so a learner message has at most one reply. A slow live turn and the watchdog can never both post. One agent message may answer a whole queued group (FR-66, SEQ-34).
- **Hint counter (FR-60, UI-37, I-7).** One counter per enrollment and sprint, incremented for every delivered Mentor reply, including the Socratic fallback. It is private and excluded from every metric.
- **Ports.** `MessageRepository.recent(channel, 15)` serves the FR-56 context; `since(channel, id)` serves the WebSocket resync (FR-63, `ix_msg_resync`); `queued()` serves the release job (SEQ-34, `ix_msg_queued`).

### 1.2 CD-17b — Agent orchestrator and the `TurnStage` pipeline (Chain of Responsibility)

```mermaid
classDiagram
    direction TB
    class LLMProvider {
        <<stub · CD-17d>>
    }
    class ChatSvc {
        <<stub · CD-26>>
    }
    class AgentTool {
        <<stub · CD-17c>>
    }
    class AgentOrchestrator {
        <<service · facade>>
        +runTurn(trigger: TurnTrigger) TurnResult
    }
    class TurnTrigger {
        <<value object>>
        +mode: TurnMode
        +enrollmentId: EnrollmentId
        +channelId: ChannelId
        +messageIds: list~MessageId~
        +task: ScheduledTask [0..1]
        +toolsOffered: bool
    }
    class TurnContext {
        <<entity · transient>>
        +trigger: TurnTrigger
        +agent: SquadMember [0..1]
        +prompt: PromptBundle [0..1]
        +completion: LlmCompletion [0..1]
        +toolCalls: list~ToolCall~
        +outcome: TurnResult [0..1]
        +stop(result: TurnResult) None
    }
    class TurnResult {
        <<value object>>
        +kind: TurnResultKind
        +messageId: MessageId [0..1]
        +releaseAt: WallInstant [0..1]
        +stateEvents: list~DomainEvent~
    }
    class TurnStage {
        <<interface>>
        +process(ctx: TurnContext) None
    }
    class MessageRouter {
        <<service>>
    }
    class ContextBuilder {
        <<service>>
    }
    class LlmCallStage {
        <<service>>
    }
    class OutputValidator {
        <<service>>
    }
    class MentorGuardrail {
        <<service>>
    }
    class ToolPermissionEnforcer {
        <<service>>
    }
    class PersonaRegistry {
        <<service>>
        +persona(version: VersionId, role: AgentRole) PersonaPrompt
        +allowList(role: AgentRole) frozenset~ToolName~
    }

    TurnStage <|.. MessageRouter
    TurnStage <|.. ContextBuilder
    TurnStage <|.. LlmCallStage
    TurnStage <|.. OutputValidator
    TurnStage <|.. MentorGuardrail
    TurnStage <|.. ToolPermissionEnforcer
    AgentOrchestrator "1" *-- "6" TurnStage : stages {ordered · a stage may stop the chain}
    AgentOrchestrator ..> TurnContext : «create»
    AgentOrchestrator ..> ChatSvc : «call» persist turn
    TurnStage ..> TurnContext : «use»
    TurnContext "1" *-- "1" TurnTrigger : trigger
    TurnContext "1" *-- "0..1" TurnResult : outcome
    ContextBuilder ..> PersonaRegistry : «use»
    LlmCallStage ..> LLMProvider : «use»
    ToolPermissionEnforcer ..> AgentTool : «call» authorized only

    style LLMProvider fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style ChatSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style AgentTool fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Facade.** `AgentOrchestrator.runTurn(trigger)` is the single entry point for live turns (WebSocket gateway, SEQ-32) and scheduled turns (job handlers, CD-18b). `TurnTrigger` says which: a learner message, a queued group (SEQ-34), or a scheduled task such as a review round, nudge, sprint planning or incident announcement. `toolsOffered = false` gives the tool-less acknowledgement turn of FR-47(f).
- **Pipeline.** The six stages run in order over one in-memory `TurnContext` (transient, never persisted). Any stage may stop the chain with a `TurnResult`, so no later stage can be skipped by mistake and every early exit is explicit (SEQ-03):

| Order | Stage | Does | May stop with |
|---|---|---|---|
| 1 | `MessageRouter` | FR-55 routing (first @mention naming a roster agent, else the default owner, I-5); shift check for shift-bound agents via ClockSvc (ADR-017); daily budget and Mentor reserve (NFR-20) | `queued` (SEQ-34), `canned` out-of-office reply |
| 2 | `ContextBuilder` | FR-56 context (ticket + AC, last 15 channel messages, PR diff + comments, Decision Log); versioned persona from `PersonaRegistry`; tool schemas of the role's allow-list; learner text in a delimited untrusted block | — |
| 3 | `LlmCallStage` | Calls the `LLMProvider` chain (CD-17d); streams text except for the Mentor (FR-62 rev. d) | `provider_unavailable` → in-character status message, no state change (NFR-07) |
| 4 | `OutputValidator` | Pydantic validation of proposed tool calls, one repair retry, else drop them and use the safe fallback (FR-59) | — |
| 5 | `MentorGuardrail` | Mentor turns only: `SolutionGuardrail` (CD-17c), one regeneration, then the Socratic template (FR-60, I-6) | — |
| 6 | `ToolPermissionEnforcer` | `ToolPermissionPolicy` per call (allow-list, enrollment state, ticket ownership, Appendix A); executes authorized `AgentTool`s; logs every call (FR-58) | — |

- **Persistence.** After the last stage the orchestrator calls `ChatSvc` to store the agent message with its reply link, the tool-call log and the hint count in one Unit of Work, and to cancel the `chat_reply_watchdog` job (ADR-027). Token usage is metered by `MeteringProvider` (CD-17d).
- **Dependency direction (ADR-032).** `agents/` sits above `services/`: tools and the orchestrator call services; services never import `agents/` and reach an agent only by inserting a job.

### 1.3 CD-17c — Agent tools (Command), permission policy, solution guardrail and logs

```mermaid
classDiagram
    direction TB
    class SquadMember {
        <<stub · CD-12a>>
    }
    class AgentMessage {
        <<stub · CD-17a>>
    }
    class AgentTool {
        <<interface>>
        +name() ToolName
        +argsSchema() ToolSchema
        +execute(args: ToolArgs, ctx: ToolContext) ToolEffect
    }
    class RedirectTool {
        <<service>>
    }
    class SubmitReviewVerdictTool {
        <<service>>
    }
    class AssignBufferTaskTool {
        <<service>>
    }
    class ToolRegistry {
        <<service>>
        +register(tool: AgentTool) None
        +byName(name: ToolName) AgentTool [0..1]
        +schemasFor(names: frozenset~ToolName~) list~ToolSchema~
    }
    class ToolCall {
        <<value object>>
        +name: ToolName
        +arguments: ToolArgs
    }
    class ToolPermissionPolicy {
        <<policy>>
        +check(call: ToolCall, role: AgentRole, ctx: PermissionContext) PermissionVerdict
    }
    class AgentToolCall {
        <<entity · append-only>>
        -enrollmentId: EnrollmentId
        -memberId: SquadMemberId
        -messageId: MessageId [0..1]
        -toolName: ToolName
        -arguments: ToolArgs
        -outcome: ToolOutcome
        -rejectReason: str [0..1]
        -occurredAt: WallInstant
    }
    class ToolCallLog {
        <<interface>>
        +append(entry: AgentToolCall) None
        +forEnrollment(id: EnrollmentId, since: WallInstant) list~AgentToolCall~
    }
    class SolutionGuardrail {
        <<policy>>
        +maxCodeLines: int = 3
        +overlapThreshold: Decimal = 0.50
        +minCodeTokens: int = 10
        +check(text: str, reference: ReferenceCode, track: TrackType) GuardrailVerdict
    }
    class GuardrailVerdict {
        <<value object>>
        +passed: bool
        +rule: GuardrailRule [0..1]
        +overlapScore: Decimal [0..1]
    }
    class MentorGuardrailEvent {
        <<entity · append-only>>
        -enrollmentId: EnrollmentId
        -messageId: MessageId [0..1]
        -candidateNo: int
        -rule: GuardrailRule
        -overlapScore: Decimal [0..1]
        -occurredAt: WallInstant
    }
    class GuardrailLog {
        <<interface>>
        +append(entry: MentorGuardrailEvent) None
    }

    AgentTool <|.. RedirectTool
    AgentTool <|.. SubmitReviewVerdictTool
    AgentTool <|.. AssignBufferTaskTool
    ToolRegistry "1" o-- "14" AgentTool : tools {one per tool name · §2.1.2}
    ToolPermissionPolicy ..> ToolCall : «use»
    AgentTool ..> ToolCall : «use» arguments
    AgentToolCall "0..*" --> "1" SquadMember : memberId
    AgentToolCall "0..*" --> "0..1" AgentMessage : messageId
    ToolCallLog ..> AgentToolCall : «use»
    SolutionGuardrail ..> GuardrailVerdict : «create»
    MentorGuardrailEvent "0..*" --> "0..1" AgentMessage : messageId {candidate 1 or 2}
    GuardrailLog ..> MentorGuardrailEvent : «use»

    style SquadMember fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style AgentMessage fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Command pattern (FR-58, ADR-010).** Each tool is an `AgentTool` with a name, a Pydantic argument schema and `execute()`. A proposed call is a `ToolCall` value; it is validated, checked, executed or rejected, and logged as `AgentToolCall`, so every call can be audited and replayed in tests (NFR-16: 0 unauthorized state changes). Tools never change state themselves; each one calls its owning application service.
- **Registry.** `ToolRegistry` holds the 14 tools of the §2.1.2 allow-lists; `PersonaRegistry.allowList(role)` selects the subset offered to a role. Three representative tools are drawn; the full catalogue:

| Tool | Allowed roles | Executes through | Source |
|---|---|---|---|
| `post_announcement` | PM | ChatSvc (incident card in #general) | FR-75, UI-43 |
| `nudge_overdue` | PM | ChatSvc | FR-28 |
| `redirect` | PM, PO, SM, Tech Lead, Peer, Mentor | ChatSvc (pointer card) | FR-57 |
| `get_ticket_context` | PO | BoardQuery (read only) | FR-56 |
| `plan_sprint` | SM | KanbanSvc (T1) | FR-29 |
| `assign_buffer_task` | SM | KanbanSvc (T1, FR-25) | FR-25 |
| `prompt_standup` | SM | KanbanSvc «S» | FR-31 |
| `acknowledge_blocker` | SM | ChatSvc | FR-24 |
| `post_review_comments` | Tech Lead | ReviewSvc (comments of the round) | FR-45 |
| `submit_review_verdict` | Tech Lead | ReviewSvc (gate-guarded; becomes the `LlmReviewProposal` of CD-16b) | FR-45, FR-47 |
| `post_status` | Peer | ChatSvc | FR-61 «S» |
| `run_hidden_suite` | QA (system-triggered only) | ReviewSvc (`qa_run` job) | FR-48 |
| `file_bug_ticket` | QA | ReviewSvc → `BugTicketFactory` (CD-16c) | FR-48 |
| `share_doc_link` | Mentor | ChatSvc (documents of the pinned version only) | FR-60 |

- **`ToolPermissionPolicy`.** Pure domain policy in `domain/chat`: the call's tool is on the role's allow-list, the enrollment is Active, the ticket is owned as required, and any card move is an Appendix A transition (the move itself still goes through `KanbanStateMachine`, CD-13b). A rejected call gets `outcome = rejected` and a `reject_reason` (`ck_atc_reason`); an invalid one gets `invalid`.
- **`SolutionGuardrail` (FR-60, I-6).** Rejects a Mentor candidate with a code run over 3 lines (fenced or unfenced), or with a normalized token 5-gram overlap with the reference solution of at least 50 % when the code has at least 10 tokens. All three values are configuration. Each violation is logged as a `MentorGuardrailEvent` (candidate 1 or 2, `ck_mge_candidate`), never shown to the learner (NFR-16).

### 1.4 CD-17d — LLM provider port, vendor adapters and the decorator chain

```mermaid
classDiagram
    direction TB
    class LlmUsageLog {
        <<stub · CD-23>>
    }
    class LLMProvider {
        <<interface>>
        +complete(request: LlmRequest) LlmCompletion
        +stream(request: LlmRequest) TokenStream
    }
    class GeminiProvider {
        <<adapter>>
        -model: str
    }
    class GroqProvider {
        <<adapter>>
        -model: str
    }
    class RetryingProvider {
        <<service>>
        -backoff: BackoffPolicy
    }
    class MeteringProvider {
        <<service>>
        -usage: LlmUsageLog
    }
    class FailoverProvider {
        <<service>>
    }
    class BackoffPolicy {
        <<value object>>
        +delays: list~Duration~ = 1 s · 2 s · 4 s
        +jitter: Decimal = 0.20
        +retryable: RetryableErrors = 429 · 5xx · timeout
        +nextDelay(attempt: int, retryAfter: Duration [0..1]) Duration [0..1]
    }
    class LlmRequest {
        <<value object>>
        +enrollmentId: EnrollmentId [0..1]
        +role: AgentRole
        +promptVersion: str
        +messages: list~PromptPart~
        +tools: list~ToolSchema~
        +stream: bool
    }
    class LlmCompletion {
        <<value object>>
        +text: str
        +toolCalls: list~ToolCall~
        +provider: LlmProvider
        +promptTokens: int
        +completionTokens: int
        +latencyMs: int
    }
    class ProviderChainFactory {
        <<factory>>
        +build(primary: LLMProvider, secondary: LLMProvider, backoff: BackoffPolicy, usage: LlmUsageLog)$ LLMProvider
    }

    LLMProvider <|.. GeminiProvider
    LLMProvider <|.. GroqProvider
    LLMProvider <|.. RetryingProvider
    LLMProvider <|.. MeteringProvider
    LLMProvider <|.. FailoverProvider
    RetryingProvider "0..1" o-- "1" LLMProvider : inner {one vendor adapter}
    MeteringProvider "0..1" o-- "1" LLMProvider : inner {a RetryingProvider}
    FailoverProvider "0..1" o-- "2" LLMProvider : primary · secondary
    RetryingProvider "1" *-- "1" BackoffPolicy : backoff
    MeteringProvider ..> LlmUsageLog : «use» one row per call
    LLMProvider ..> LlmRequest : «use»
    LLMProvider ..> LlmCompletion : «create»
    ProviderChainFactory ..> FailoverProvider : «create»

    style LlmUsageLog fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Port (P-16, P-17).** `LLMProvider` is used only by the agents layer, so it is drawn here with the decorators and both vendor adapters (P-17). `complete()` returns a whole `LlmCompletion` (Mentor, reviews); `stream()` yields text chunks and the final completion (FR-62).
- **Decorator chain (ADR-016, NFR-07, FR-104).** `ProviderChainFactory` builds, in the composition root:
  - `Failover( Metering( Retrying( Gemini ) ), Metering( Retrying( Groq ) ) )`.
  - `RetryingProvider` retries on HTTP 429, 5xx or timeout with 1 s, 2 s, 4 s backoff ± 20 % jitter, honouring `Retry-After` (`BackoffPolicy`).
  - `MeteringProvider` writes one `llm_usage` row per provider call, successful or not (provider, model, tokens, latency, outcome; FR-104, NFR-26) through the `LlmUsageLog` port (CD-23).
  - `FailoverProvider` calls the primary chain and, when it raises `ProviderUnavailable`, the secondary chain. For a stream that already produced text it first signals `stream.reset` (SEQ-32). If both fail, it raises `ProviderUnavailable` to `LlmCallStage`.
- **Why decorators.** Each concern (retry, metering, failover) is one class that wraps any `LLMProvider`. A new vendor is a new adapter; the order of concerns is decided in one factory method (OCP).
- **Naming.** `LLMProvider` is the port; `LlmProvider` (CD-03b) is the enumeration `gemini | groq` stored in `llm_usage.provider`.

### 1.5 Domain events (Package H)

| Event | Handlers (same Unit of Work) |
|---|---|
| `LearnerMessagePosted` (ChatSvc, L3) | EnrollSvc is called directly for learner activity (FR-69); **EventSvc (L4)** passes the message to `SignalMatcher` while an event is open (Comms / Ack, FR-77) — I-40 |
| `AgentReplied` | None; ChatSvc cancels the watchdog in the same call (ADR-027) |
| `MessagesQueued` | None; ChatSvc ensures one pending `release_queued` job (SEQ-34) |

### 1.6 Implementation mapping (CD-17)

| Domain class | Module | SQL table(s) | Mapper | Repository (realizes) |
|---|---|---|---|---|
| `Channel` | `app/domain/chat/channel.py` | `channels` | `ChannelMapper` | `SqlAlchemyChannelRepository` (`ChannelRepository`) |
| `Message`, `LearnerMessage`, `AgentMessage`, `SystemMessage`, `MessageReply` | `app/domain/chat/message.py` | `messages` (discriminator `author`; `body_md`, `card` jsonb → `MessageCard`), `message_replies` (append-only, PK `learner_message_id`) | `MessageMapper`: `author` selects the subclass | `SqlAlchemyMessageRepository` (`MessageRepository`): `recent` / `since` use `ix_msg_resync`; `queued` uses `ix_msg_queued` |
| `MentorHintCounter` | `app/domain/chat/hints.py` | `mentor_hint_counts` (PK `(enrollment_id, sprint_id)`) | `HintCounterMapper` | `SqlAlchemyHintCounterRepository` (`HintCounterRepository`): `INSERT … ON CONFLICT DO UPDATE` |
| `AgentToolCall`, `ToolCall`, `ToolPermissionPolicy` | `app/domain/chat/tools.py` | `agent_tool_calls` (append-only; `arguments` jsonb) | `ToolCallMapper` | `SqlAlchemyToolCallLog` (`ToolCallLog`): insert and read only (`ix_atc_enrollment`) |
| `SolutionGuardrail`, `GuardrailVerdict`, `MentorGuardrailEvent` | `app/domain/chat/guardrail.py` | `mentor_guardrail_events` (append-only) | `GuardrailEventMapper` | `SqlAlchemyGuardrailLog` (`GuardrailLog`) |
| `AgentOrchestrator`, `TurnTrigger`, `TurnContext`, `TurnResult`, `TurnStage` + 6 stages, `PersonaRegistry` | `app/agents/{orchestrator,turn,stages/*,personas}.py` | — (personas read through `ContentCatalog`, CD-11a) | — | — |
| `AgentTool` + 14 tools, `ToolRegistry` | `app/agents/tools/*.py`, `app/agents/tools/registry.py` | — (tools call services) | — | — |
| `LLMProvider`, `LlmRequest`, `LlmCompletion` | `app/services/ports/llm.py` | — | — | — |
| `RetryingProvider`, `MeteringProvider`, `FailoverProvider`, `BackoffPolicy`, `ProviderChainFactory` | `app/agents/llm/{decorators,factory}.py` | `llm_usage` through `LlmUsageLog` (CD-23) | — | — |
| `GeminiProvider`, `GroqProvider` | `app/infrastructure/adapters/{gemini,groq}.py` | — | — | realize `LLMProvider` |

### 1.7 Traceability and SOLID gate

**Traceability.** FR-51 – FR-63, FR-65, FR-66, FR-69, FR-104, NFR-03, NFR-07, NFR-15, NFR-16, NFR-20, NFR-26, SF-10, SF-11, UI-37, UI-39 – UI-43 · ADR-010, ADR-011, ADR-016, ADR-017, ADR-020, ADR-027, ADR-032 · SEQ-03, SEQ-05, SEQ-32, SEQ-34, SEQ-35 · ERD-07 (`channels`, `messages`, `message_replies`, `agent_tool_calls`, `mentor_guardrail_events`, `mentor_hint_counts`) · I-5 – I-8.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-17a | Channels, messages and the hint counter are separate aggregates; the reply link holds only the one-reply rule | Author kinds are subtypes | Every subtype keeps the `Message` contract; only `LearnerMessage` adds status operations | `ChannelRepository` (4), `MessageRepository` (6) and `HintCounterRepository` (2) are separate | No persistence types | **Pass** |
| CD-17b | Each stage does one step of SEQ-03; the facade only sequences them | A new step is a new `TurnStage` in the ordered list; personas are data | All six stages are substitutable behind `TurnStage` | `TurnStage` has 1 operation | Stages depend on the `LLMProvider` port and services, never on adapters | **Pass** |
| CD-17c | Execution (tool), permission (policy), logging (port) and the guardrail are separate | A new tool is a new `AgentTool` plus registration and an allow-list entry | All tools are substitutable behind `AgentTool` | `AgentTool` 3, `ToolCallLog` 2, `GuardrailLog` 1 | `ToolPermissionPolicy` and `SolutionGuardrail` are pure domain classes | **Pass** |
| CD-17d | Retry, metering and failover are one class each | A new vendor or concern is a new `LLMProvider` wrapper; the order lives in one factory | Every decorator and adapter honours the `LLMProvider` contract | `LLMProvider` has 2 operations | Decorators depend on the port and on `LlmUsageLog`, never on a vendor SDK | **Pass** |

`MessageRepository` has 6 operations, above the guideline of 1 – 4: add and lock for the write path, and three reads (context, resync, queued) of the same table used together by ChatSvc and the orchestrator. **Exception accepted by the team, 2026-11-18.**

---

## 2. Package J — Operational Events Engine (CD-19)

### 2.1 CD-19a — `EventInstance` aggregate, signals, matching and scheduling

```mermaid
classDiagram
    direction TB
    class Enrollment {
        <<stub · CD-12a>>
    }
    class Sprint {
        <<stub · CD-13c>>
    }
    class EventTemplate {
        <<stub · CD-11b>>
    }
    class IncidentTicket {
        <<stub · CD-13a>>
    }
    class EventInstance {
        <<aggregate root · frozen>>
        -id: EventInstanceId
        -enrollmentId: EnrollmentId
        -sprintId: SprintId
        -templateId: EventTemplateId
        -status: EventStatus
        -businessDue: BusinessInstant
        -window: BusinessWindow
        -firedB: BusinessInstant [0..1]
        -announcedB: BusinessInstant [0..1]
        -resolvedB: BusinessInstant [0..1]
        -expected: ResolvedExpectedAction
        -resolveTarget: BusinessDuration
        -skipReason: SkipReason [0..1]
        +defer(until: BusinessInstant) None
        +skip(reason: SkipReason) None
        +fire(at: BusinessInstant) None
        +markAnnounced(at: BusinessInstant) None
        +record(kind: SignalKind, action: LearnerAction) EventSignal [0..1]
        +resolve(at: BusinessInstant) None
        +isOpen() bool
    }
    class BusinessWindow {
        <<value object>>
        +start: BusinessInstant
        +end: BusinessInstant
        +contains(b: BusinessInstant) bool
    }
    class ResolvedExpectedAction {
        <<value object>>
        +kind: str
        +ticketId: TicketId [0..1]
        +matches(action: LearnerAction) bool
    }
    class EventSignal {
        <<entity · append-only>>
        -kind: SignalKind
        -action: str
        -sourceRef: SourceRef
        -occurredAt: WallInstant
        -occurredB: BusinessInstant
    }
    class LearnerAction {
        <<value object>>
        +kind: str
        +target: SourceRef
        +channel: ChannelKind [0..1]
        +at: BusinessInstant
    }
    class SignalMatcher {
        <<policy>>
        +match(action: LearnerAction, rules: SignalRules, event: EventInstance) list~SignalKind~
    }
    class EventScheduler {
        <<policy>>
        +maxPerSprint: int = 2
        +plan(templates: list~EventTemplate~, sprintStart: BusinessInstant, seed: int) list~EventInstance~
    }
    class EventInstanceRepository {
        <<interface>>
        +get(id: EventInstanceId) EventInstance
        +getForUpdate(id: EventInstanceId) EventInstance
        +openFor(enrollmentId: EnrollmentId) EventInstance [0..1]
        +firedInSprint(sprintId: SprintId) int
        +add(event: EventInstance) None
        +save(event: EventInstance) None
    }

    EventInstance "0..*" --> "1" Enrollment : enrollmentId {≤ 1 fired and unresolved}
    EventInstance "0..2" --> "1" Sprint : sprintId {never Sprint 1}
    EventInstance "0..*" --> "1" EventTemplate : templateId {one instance per template and sprint}
    IncidentTicket "0..1" --> "1" EventInstance : eventInstanceId {exactly 1 once fired}
    EventInstance "1" *-- "1" BusinessWindow : window {businessDue inside}
    EventInstance "1" *-- "1" ResolvedExpectedAction : expected {copied at scheduling}
    EventInstance "1" *-- "0..*" EventSignal : signals {ordered · frozen at resolution}
    SignalMatcher ..> LearnerAction : «use»
    SignalMatcher ..> ResolvedExpectedAction : «use»
    EventScheduler ..> EventTemplate : «use»
    EventScheduler ..> EventInstance : «create»
    EventInstanceRepository ..> EventInstance : «use»

    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Sprint fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style EventTemplate fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style IncidentTicket fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Scheduling (FR-71, FR-72, SEQ-40).** When Sprint 2 or later starts, `EventScheduler.plan()` reads the sprint's authored templates from the pinned version (at most 2 instances per sprint, never in Sprint 1; PublicationPolicy already rejects Sprint 1 templates, CD-11a) and gives each a seeded random `businessDue` inside its `BusinessWindow` (`ck_ei_window`). EventSvc inserts one `event_fire` job per instance.
- **Lifecycle (frozen once resolved or skipped).** `scheduled → deferred → … → fired → resolved`, or `→ skipped` with a `SkipReason` (`ck_ei_skipped`). `fire()` records `firedB` (`ck_ei_fired`); at most one fired, unresolved event per enrollment (`ux_ei_one_unresolved`). `markAnnounced()` starts the MT-5 Ack and Resolve timers. `resolve()` is called when the incident ticket reaches Done (`TicketDone` handler, index §3.2) and freezes the signals.
- **Expected action.** `ResolvedExpectedAction` is the authored expected action with ticket keys resolved to this enrollment's ticket ids, copied at scheduling so content changes cannot alter MT-5 (FR-77).
- **Signals (FR-77, I-12).** `SignalMatcher` compares a `LearnerAction` with the template's `SignalRules` and the expected action, with no LLM: the first related action → Ack; the expected action → Action; a message in the incident's channel or thread before resolution → Comms. `EventInstance.record()` appends an `EventSignal` with its business time; MetricsSvc computes MT-5 from these rows (ADR-014).

### 2.2 CD-19b — Fire-time guards (Specification)

```mermaid
classDiagram
    direction TB
    class EventInstance {
        <<stub · CD-19a>>
    }
    class FireGuards {
        <<policy>>
        +evaluate(event: EventInstance, ctx: GuardContext) GuardVerdict
    }
    class EventGuard {
        <<interface>>
        +check(event: EventInstance, ctx: GuardContext) GuardVerdict
        +name() str
    }
    class WindowOpenGuard {
        <<policy>>
    }
    class SprintLimitGuard {
        <<policy>>
        -limit: int = 2
    }
    class RequiredStoriesOpenGuard {
        <<policy>>
    }
    class OnShiftGuard {
        <<policy>>
    }
    class NoConcurrentEventGuard {
        <<policy>>
        -retryAfter: BusinessDuration = 1 business h
    }
    class GuardContext {
        <<value object>>
        +now: BusinessInstant
        +onShift: bool
        +nextShiftStart: BusinessInstant
        +firedThisSprint: int
        +otherEventOpen: bool
        +requiredStoriesOpen: int
    }
    class GuardVerdict {
        <<value object>>
        +decision: GuardDecision
        +deferUntil: BusinessInstant [0..1]
        +skipReason: SkipReason [0..1]
        +proceed()$ GuardVerdict
    }

    EventGuard <|.. WindowOpenGuard
    EventGuard <|.. SprintLimitGuard
    EventGuard <|.. RequiredStoriesOpenGuard
    EventGuard <|.. OnShiftGuard
    EventGuard <|.. NoConcurrentEventGuard
    FireGuards "1" *-- "5" EventGuard : guards {skip guards first · then defer guards}
    FireGuards ..> GuardVerdict : «create»
    EventGuard ..> GuardContext : «use»
    EventGuard ..> EventInstance : «use»

    style EventInstance fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Guards (FR-72).** At fire time, under the event row lock, `FireGuards` evaluates the guards in order and returns the first non-`proceed` verdict:

| Order | Guard | Verdict when it fails | `SkipReason` / defer |
|---|---|---|---|
| 1 | `WindowOpenGuard` | skip | `window_over` |
| 2 | `SprintLimitGuard` | skip | `sprint_limit_2_reached` |
| 3 | `RequiredStoriesOpenGuard` | skip | `required_stories_done` |
| 4 | `OnShiftGuard` | defer | to the next shift start |
| 5 | `NoConcurrentEventGuard` | defer | + 1 business hour |

- **Why skip guards first.** A deferral is only useful if the event can still fire, so every "never" rule is checked before a "not now" rule. A Paused enrollment never reaches the guards, because its `event_fire` job is suspended (ADR-023).
- **Purity.** EventSvc builds `GuardContext` (business now, shift state from ClockSvc, events fired this sprint, open event, open required stories) before evaluating, so the guards are I/O-free, as in CD-13b (I-29).

### 2.3 CD-19c — Event effects (Strategy) and the locked `EffectKind` set

```mermaid
classDiagram
    direction TB
    class EventInstance {
        <<stub · CD-19a>>
    }
    class EffectSpec {
        <<stub · CD-11b>>
    }
    class EventEffectFactory {
        <<factory>>
        +forKind(kind: EffectKind) EventEffect
    }
    class EventEffect {
        <<interface>>
        +kind() EffectKind
        +plan(spec: EffectSpec, ctx: EffectContext) EffectPlan
    }
    class MainPatchEffect {
        <<policy>>
    }
    class AcChangeEffect {
        <<policy>>
    }
    class HiddenSuiteVersionEffect {
        <<policy>>
    }
    class PeerHoldEffect {
        <<policy>>
    }
    class BugInsertEffect {
        <<policy>>
    }
    class EffectContext {
        <<value object>>
        +event: EventInstanceId
        +ticketIds: Map~str, TicketId~
        +firedAt: BusinessInstant
    }
    class EffectPlan {
        <<value object>>
        +mainPatch: PatchRef [0..1]
        +scopeChanges: list~ScopeChange~
        +holds: list~PeerHold~
        +bugs: list~BugDraft~
        +advancesMain() bool
        +merge(other: EffectPlan) EffectPlan
    }

    EventEffect <|.. MainPatchEffect
    EventEffect <|.. AcChangeEffect
    EventEffect <|.. HiddenSuiteVersionEffect
    EventEffect <|.. PeerHoldEffect
    EventEffect <|.. BugInsertEffect
    EventEffectFactory "1" --> "5" EventEffect : effects {one per EffectKind}
    EventEffect ..> EffectSpec : «use»
    EventEffect ..> EffectContext : «use»
    EventEffect ..> EffectPlan : «create»
    EffectContext ..> EventInstance : «use»

    style EventInstance fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style EffectSpec fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Strategy.** `EventEffectFactory.forKind()` returns the strategy for an authored `EffectSpec` (CD-11b). Each strategy is pure: it turns the spec and the `EffectContext` into an `EffectPlan`. EventSvc merges the plans of all the event's effects and applies them in one transaction (FR-74), together with the Incident ticket, the Decision Log entry and the follow-up jobs (SEQ-40):

| `EffectKind` | Strategy | Plan part | Applied by |
|---|---|---|---|
| `main_patch` | `MainPatchEffect` | `mainPatch` (authored patch key) | SnapshotSvc → `Codebase.advance(source = event_patch)` → `MainAdvanced` → revalidation (I-34) |
| `ac_change` | `AcChangeEffect` | `scopeChanges` (ticket, new AC version) | KanbanSvc → `StoryTicket.applyScopeChange()` |
| `hidden_suite_version` | `HiddenSuiteVersionEffect` | `scopeChanges` (ticket, new hidden-suite version) | KanbanSvc → `StoryTicket.applyScopeChange()` |
| `peer_hold` | `PeerHoldEffect` | `holds` (peer ticket, release delay) | KanbanSvc → `Ticket.hold()`; `event_hold_release` job |
| `bug_insert` | `BugInsertEffect` | `bugs` (authored title and description) | KanbanSvc → Bug ticket with `originEventId` (I-20) |

- **Locked set (I-33 → I-39).** The provisional `handoff_draft` literal is removed. Every event type is a combination of the five kinds above, and every fired event also gets an Incident ticket in To Do (FR-75), so no sixth kind is needed:

| Event type (FR-71) | Effects |
|---|---|
| External Service Outage | `main_patch` (mock-service failure mode, FR-73) |
| Upstream Dependency Delay | `peer_hold` |
| Mid-Sprint Scope Adjustment | `ac_change` + `hidden_suite_version` |
| Teammate Code Handoff «S» | `main_patch` (the authored unfinished draft) + `peer_hold` (the peer rolls off) |
| Breaking Schema Update «S» | `main_patch` (migration patch) |
| Intermittent QA Bug Report «S» | `bug_insert` |

  `EffectKind` in CD-03a now has 5 literals; it is domain-only, so no migration is needed.

### 2.4 Domain events (Package J)

| Event | Handlers (same Unit of Work) |
|---|---|
| `EventScheduled`, `EventDeferred`, `EventSkipped` | None; EventSvc inserts or moves the `event_fire` job itself |
| `EventFired` | None in another service; EventSvc calls SnapshotSvc and KanbanSvc (L4 → L3) and inserts `incident_announcement` and `event_hold_release`; NotifySvc (L0) is called directly |
| `EventResolved` | MetricsSvc (metric input) — index §3.2 |

### 2.5 Implementation mapping (CD-19)

| Domain class | Module | SQL table(s) | Mapper | Repository (realizes) |
|---|---|---|---|---|
| `EventInstance`, `BusinessWindow`, `ResolvedExpectedAction` | `app/domain/events/instance.py` | `event_instances` (`window_start_b` / `window_end_b` → `BusinessWindow`; `expected_action` jsonb; `resolve_target_b`; frozen once resolved or skipped) | `EventInstanceMapper` (whole aggregate) | `SqlAlchemyEventInstanceRepository` (`EventInstanceRepository`): `openFor` uses `ux_ei_one_unresolved`; `getForUpdate` = row lock |
| `EventSignal` | same | `event_signals` (append-only; `source_ref` jsonb) | same (insert only) | same (`ix_es_event`) |
| `LearnerAction`, `SignalMatcher`, `EventScheduler` | `app/domain/events/{signals,scheduler}.py` | — (pure) | — | — |
| `FireGuards`, `EventGuard` + 5 guards, `GuardContext`, `GuardVerdict` | `app/domain/events/guards.py` | — (pure; the verdict is stored as `status`, `business_due` or `skip_reason`) | — | — |
| `EventEffect` + 5 effects, `EventEffectFactory`, `EffectContext`, `EffectPlan` | `app/domain/events/effects.py` | — (pure; effects are authored in `event_templates.effects`) | — | — |

### 2.6 Traceability and SOLID gate

**Traceability.** FR-71 – FR-77, FR-49, FR-30, App. B MT-5 · ADR-004, ADR-013, ADR-014, ADR-018, ADR-023, ADR-028 · SEQ-19, SEQ-40, SEQ-43 · ERD-08 (`event_instances`, `event_signals`) · I-12, I-20, I-33.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-19a | The instance holds its lifecycle; scheduling and signal matching are separate policies | New signal rules are authored data | No subtypes | `EventInstanceRepository` serves EventSvc only | No persistence or clock I/O; times are passed in | **Pass** |
| CD-19b | One rule per guard; `FireGuards` only orders them | A new rule is a new `EventGuard` in the ordered list | All five guards are substitutable behind `EventGuard` | `EventGuard` has 2 operations | Guards read an immutable `GuardContext` | **Pass** |
| CD-19c | One strategy per effect kind; application is EventSvc's job | A new kind is an `EffectKind` literal, a strategy and a factory entry | All five strategies are substitutable behind `EventEffect` | `EventEffect` has 2 operations | Strategies produce plans; they call no service | **Pass** |

`EventInstanceRepository` has 6 operations, above the guideline of 1 – 4; `openFor` and `firedInSprint` feed the guards and are used with the write operations by EventSvc only. **Exception accepted by the team, 2026-11-18.**

---

## 3. Batch 5 Validation

| Check | Result |
|---|---|
| mermaid-cli 11.16.0 render: CD-17a – CD-17d, CD-19a – CD-19c | 7 / 7 OK (plus CD-03a re-rendered after I-39); re-run 2026-11-18 before approval, 7 / 7 OK |
| Associations, aggregations and compositions with two valid multiplicities and a role name (C-3) | 29 / 29 |
| Generalizations, realizations and dependencies with no multiplicity (C-13); every dependency stereotyped | 3 + 24 + 30 / 57 |
| Compositions with whole `1` and a part that is not an aggregate root (C-9) | 9 / 9 (plus 4 aggregations: `ToolRegistry` ◇ `AgentTool` and the three decorators ◇ `LLMProvider`) |
| One home per class (C-1) | 71 classes in Batch 5; 260 across CD-03c and Batches 2 – 5, 0 duplicates |
| Stub labels point to the class's real home diagram | All Batch 5 stubs correct; `ChatSvc` (CD-26) and `LlmUsageLog` (CD-23) are forward references |
| ERD coverage at the specification level | ERD-07 part (6) + ERD-08 part (2) = **8 tables** mapped; running total: **55 / 82** |
| SOLID gate | 7 / 7 panels pass |

## 4. Points for Review (decided 2026-11-18)

| # | Item | Decision |
|---|---|---|
| P-17 | LLM adapters drawn in CD-17d | **Approved:** `GeminiProvider` and `GroqProvider` are drawn with the `LLMProvider` port and the decorators, not in CD-25. This narrows P-16's "CD-25 draws every adapter" to the adapters of cross-cutting ports. |
| I-39 | `EffectKind` locked (closes I-33) | **Confirmed:** 5 literals: `main_patch`, `ac_change`, `hidden_suite_version`, `peer_hold`, `bug_insert`. `handoff_draft` removed: a Teammate Handoff is `main_patch` + `peer_hold`, and the learner's work item is the event's Incident ticket (FR-75). Applied to CD-03a (276 literals). |
| I-40 | How learner actions reach `SignalMatcher` | **Confirmed:** mutating actions raise domain events handled by EventSvc in the same Unit of Work: `LearnerMessagePosted` (ChatSvc), `TicketBlocked` and `TicketMoved` (KanbanSvc). Read-only actions (opening the incident ticket) are reported by the API through `EventSvc.recordSignal()`. Added to the index §3.2 table and the CD-13 event table. |
| I-41 | Guard order | **Confirmed:** skip guards (window, sprint limit, required stories) are evaluated before defer guards (shift, concurrent event). |
| I-42 | Orchestrator persistence | **Confirmed:** the orchestrator persists a turn through `ChatSvc` (agent message, reply link, tool-call log, hint count, watchdog cancel) in one Unit of Work; token usage is written by `MeteringProvider`. |
| — | Interface-size exceptions | **Accepted:** `MessageRepository` (6 operations) and `EventInstanceRepository` (6 operations), for the reasons under §1.7 and §2.6. |
