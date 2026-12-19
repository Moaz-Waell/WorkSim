# WorkSim — SDD §3: Detailed Sequence Diagrams — Phase 6: Squad Collaboration
 
> Part of `claude/SDD_03_Sequence_Diagrams.md` (index: scope, catalogue, conventions D-1 – D-12, design decisions, SRS impact). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-033 · SDD_04 (locked 2026-11-19) + CD-28 (locked 2026-11-20) + I-57 – I-67 (confirmed 2026-11-20). Every diagram is validated with mermaid-cli 11.16.0 and the D-10 activation check.
> **Status (2026-11-20):** Phase 6 refactored to UML 2.5 notation (D-8 – D-12) and **approved and locked by the team 2026-11-20**: **SEQ-32 rev. 2, SEQ-34 rev. 2, SEQ-35 rev. 2**. The rev. 2 diagrams supersede rev. 1. Behaviour (ADR-017, ADR-027, FR-55 – FR-66, I-5 – I-8) is unchanged unless a revision note says otherwise. Amendments **I-68 – I-71** (§8.4, including the 7-operation `MessageRepository`) were **confirmed 2026-11-20** with the lock; they change no locked diagram.
 
**Notation used in this part (index §2.2).** Lifelines are `instanceName : ClassName` with the SDD_04 or CD-28 class; lifelines outside WorkSim's code are marked *external*. Permanent objects (gateway, services, stages, ports, repositories, job handlers) sit in the header with dashed lifelines and no X. Ephemeral objects end with the UML X (D-11): the message Unit of Work `uow` opened by `ChatSvc.postLearnerMessage`, the turn's `ctx : TurnContext` (as in SEQ-03), and `turnUow`, the Unit of Work the orchestrator opens for the persist step of a **live** turn (I-68). A job's Unit of Work (`jobUow`) is opened by `JobScheduler` before the handler runs (SEQ-01), so it is a permanent lifeline here, as in SEQ-02, SEQ-27 and SEQ-30. Every synchronous call has one activation bar; stage internals and domain operations are self-calls (D-10). Pipeline stages that SEQ-03 already draws in full and that nothing in this phase changes (`ContextBuilder` in SEQ-32 / SEQ-34, `OutputValidator` and `ToolPermissionEnforcer` in SEQ-32 / SEQ-34) are shown as `ref SEQ-03` notes; SEQ-35 draws the stages whose Mentor behaviour differs. WebSocket frames are asynchronous (`-)`); the frame that starts the gateway's work opens its bar, closed by `deactivate gateway` when the turn is delivered.
 
**Agent availability (ADR-017, FR-65).** **Shift-bound** (PM, PO, SM, Tech Lead, Peer Developers): they answer only inside the learner's shift window; outside it a message is queued and answered at the next shift start (SEQ-34). **Available 24/7** (Technical Mentor, QA Automation): no shift check.
 
**Lock order (ADR-033).** Every transaction takes its rows up front as one `LockSet`, in rank order Enrollment 40 → … → Message 86 → MentorHintCounter 87 → EventInstance 88 → … → Job 100 (CD-26 §2.6). Tool locks of a turn (ranks ≤ 70) are taken before the persist locks, in the same Unit of Work (CD-26 §2.7 row 4).
 
---
 
## 8. Phase 6 — Squad Collaboration
 
### SEQ-32: Chat Message → Live Agent Reply
 
**Scope:** a learner message sent over the open WebSocket, from validation to the routed agent's streamed reply, with the reply guarantee. It covers @mention vs default-owner routing, the shift check and queuing, the budget, Gemini streaming with Groq failover, and the watchdog. Transport setup and resync are SEQ-05; the stage internals are SEQ-03.
 
> **rev. 2 (2026-11-20, UML 2.5 refactor; approved and locked 2026-11-20):** the entry point is `WebSocketGateway.onChatSend` (CD-28a). The rev. 1 "gateway → PostgreSQL" writes are `ChatSvc.postLearnerMessage` (CD-26c, I-42 / B-3): `RateLimiter.hit(api_per_user)` (NFR-17), `EnrollSvc.access` (ownership, I-63 style), `ChannelRepository.forEnrollment`, then one ephemeral Unit of Work that locks the enrollment (40, finding F-4), stores the message idempotently by `clientMsgId` (`byClientId`), records activity (`EnrollSvc.recordActivity`) and inserts the `chat_reply_watchdog` job; `LearnerMessagePosted` reaches EventSvc in the same transaction (I-40). The orchestrator is drawn with `MessageRouter` (FR-55 routing, `AdminSvc.checkQuota`, `ClockSvc.shiftState` / `nextShiftStart`) and `LlmCallStage` (streaming, `stream.reset`). **Changed from rev. 1:** (1) the live turn's persist step runs in a Unit of Work the orchestrator opens after the LLM stages, so no transaction is held during an LLM call (**I-68**); (2) the watchdog is cancelled per message through its dedupe key (**I-69**); (3) the reply link is created by `LearnerMessage.markAnswered` (**I-70**); (4) the watchdog path is drawn (③) with `ChatSvc.pendingTrigger` (**I-71**). Behaviour unchanged.
 
```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant gateway as gateway : WebSocketGateway
    participant chatSvc as chatSvc : ChatSvc
    participant limiter as limiter : RateLimiter
    participant enrollSvc as enrollSvc : EnrollSvc
    participant channels as channels : ChannelRepository
    participant messages as messages : MessageRepository
    participant jobs as jobs : JobScheduling
    participant orch as orch : AgentOrchestrator
    participant router as router : MessageRouter
    participant adminSvc as adminSvc : AdminSvc
    participant clockSvc as clockSvc : ClockSvc
    participant llmStage as llmStage : LlmCallStage
    participant llm as llm : LLMProvider
    participant watchdogHandler as watchdogHandler : ChatReplyWatchdogHandler
    participant jobUow as jobUow : UnitOfWork
    participant publisher as publisher : EventPublisher
 
    Note over learner,publisher: ① Learner message · socket already open, authenticated at handshake and subscribed (ref SEQ-05)
    learner->>+web: write a message, e.g. in #35;dev-team, with @mention autocomplete (UI-41)
    web-)+gateway: chat.send {clientMsgId, channelId, text} [WSS · 443]
    gateway->>gateway: onChatSend · ChatSendFrame (Pydantic v2): text length limit, control characters stripped (NFR-15)
    gateway->>+chatSvc: postLearnerMessage(claims.userId, PostMessage(enrollmentId, channelId, clientMsgId, text))
    chatSvc->>+limiter: hit(api_per_user, userId, now)
    limiter-->>-chatSvc: RateDecision · 100 per minute, socket frames and REST alike (NFR-17)
    chatSvc->>+enrollSvc: access(learnerId, enrollmentId)
    enrollSvc-->>-chatSvc: EnrollmentAccess | NotFound
    chatSvc->>+channels: forEnrollment(enrollmentId)
    channels-->>-chatSvc: list of Channel · the 4 fixed channels and the DMs
    alt not allowed · NotFound · channel not in this enrollment · enrollment Withdrawn or Completed
        Note over chatSvc: result = refusal naming the rule (RateLimited with retryAfter, NotFound, NotWritable) · nothing written
    else accepted
        create participant uow as uow : UnitOfWork
        chatSvc--)uow: «create» open()
        chatSvc->>+uow: lock(LockSet.of([Enrollment])) · rank 40, taken first because the message is learner activity (F-4)
        uow-->>-chatSvc: locked
        chatSvc->>+messages: byClientId(channelId, clientMsgId)
        messages-->>-chatSvc: LearnerMessage [0..1] · a resend after a reconnect finds the stored message
        opt first delivery of this clientMsgId
            chatSvc->>chatSvc: LearnerMessage(body = Markdown text, never HTML) · raises LearnerMessagePosted
            chatSvc->>+messages: add(message)
            messages-->>-chatSvc: MessageId
            chatSvc->>+enrollSvc: recordActivity(enrollmentId)
            enrollSvc-->>-chatSvc: ok · meaningful action (FR-69) · a Paused enrollment resumes (ref SEQ-38)
            chatSvc->>+jobs: add(Job.schedule(chat_reply_watchdog, dueAt = now + 5 min, dedupe = message id))
            jobs-->>-chatSvc: ok · reply guarantee (ADR-027)
        end
        chatSvc->>+uow: commit()
        Note over uow: same transaction · LearnerMessagePosted → EventSvc SignalMatcher while an event is open (I-40, rank 88) · job 100 last
        uow-)publisher: publish(message.created → enrollment:{id}) · post-commit · the learner's other tabs (ADR-020)
        uow-->>-chatSvc: committed
        destroy uow
        chatSvc-xuow: «destroy» close()
    end
    chatSvc-->>-gateway: MessageId | refusal naming the rule
    alt refusal
        gateway-)web: chat.error {clientMsgId, rule, retryAfter} [WSS]
    else accepted
        gateway-)web: chat.ack {clientMsgId, messageId} [WSS]
    end
    web-->>-learner: error next to the composer, text kept for resending (NFR-22) | message shown as sent
 
    Note over learner,publisher: ② Live agent turn in the API process that holds the socket (NFR-03: first token ≤ 1.5 s p90) · only after an ack · stages in detail: ref SEQ-03
    gateway->>+orch: runTurn(TurnTrigger(live, enrollmentId, channelId, [messageId]))
    create participant ctx as ctx : TurnContext
    orch--)ctx: «create» TurnContext(trigger)
    orch->>+router: process(ctx)
    router->>router: route (FR-55, I-5): first @mention naming a roster agent, else the channel's default owner
    router->>+adminSvc: checkQuota(userId, role, today)
    adminSvc-->>-router: QuotaDecision · main allowance, Mentor reserve (NFR-20)
    opt routed agent is shift-bound: PM, PO, SM, Tech Lead, Peer (ADR-017)
        router->>+clockSvc: shiftState(enrollmentId)
        clockSvc-->>-router: ShiftState
    end
    alt shift-bound agent and learner off shift
        router->>+clockSvc: nextShiftStart(enrollmentId)
        clockSvc-->>-router: WallInstant
        router->>+ctx: stop(queued, releaseAt = next shift start)
        ctx-->>-router: stopped
    else daily budget exhausted and not covered by the Mentor reserve
        router->>+ctx: stop(canned)
        ctx-->>-router: stopped
    else agent available · Mentor and QA at any hour (FR-65) · Mentor turns: ref SEQ-35
        router->>+ctx: setAgent(member)
        ctx-->>-router: routed
    end
    router-->>-orch: done
 
    opt turn proceeds
        Note over orch: ContextBuilder.process(ctx) · ref SEQ-03 · FR-56 context, versioned persona, allow-list tool schemas, learner text in a delimited untrusted block
        orch->>+llmStage: process(ctx)
        llmStage-)gateway: turn started (agent) · typing indicator
        gateway-)web: agent.typing {agent} [WSS]
        llmStage->>+llm: stream(request)
        llm-->>-llmStage: TokenStream · Retrying → Metering → Failover over Gemini, then Groq (ref SEQ-03, ADR-016)
        loop each text chunk (FR-62)
            llmStage-)gateway: token chunk
            gateway-)web: chat.token {turnId, chunk} [WSS] · other tabs through Redis (ADR-020)
        end
        opt Gemini failed after text was streamed · FailoverProvider continues on Groq
            llmStage-)gateway: stream.reset
            gateway-)web: stream.reset · discard the partial text [WSS]
        end
        opt both providers unavailable (NFR-07)
            llmStage->>+ctx: stop(provider_unavailable)
            ctx-->>-llmStage: stopped
        end
        llmStage-->>-orch: done · LlmCompletion in ctx
        Note over orch: OutputValidator.process(ctx) · ref SEQ-03 · tool-call schema check, one repair retry, else drop the calls (FR-59)
    end
 
    create participant turnUow as turnUow : UnitOfWork
    orch--)turnUow: «create» open() · persist step only, no LLM call inside a transaction (I-68)
    alt ctx stopped · queued
        orch->>+chatSvc: markQueued(messageId, memberId)
        Note over chatSvc: lock message 86 · queueFor(member) · ClockSvc.nextShiftStart · jobs.ensurePending(release_queued) 100 · ref SEQ-34
        chatSvc-->>-orch: queued
    else ctx stopped · canned or provider_unavailable
        orch->>+chatSvc: persistTurn(in-character out-of-office or status message · no tool calls)
        chatSvc-->>-orch: MessageId · no state change (NFR-07, NFR-20)
    else completion validated
        Note over orch,chatSvc: ToolPermissionEnforcer.process(ctx) joins turnUow · ref SEQ-03 · allow-list, enrollment Active, ownership, Appendix A (FR-58) · e.g. redirect posts the pointer card (UI-43)
        orch->>+chatSvc: persistTurn(turn)
        chatSvc->>+turnUow: lock(LockSet.of([Message(messageId), Job])) · 86 → 100 after the tool locks ≤ 70 (ADR-033)
        turnUow-->>-chatSvc: locked
        chatSvc->>+messages: getForUpdate(messageId)
        messages-->>-chatSvc: LearnerMessage · re-checked under the lock: no reply yet
        chatSvc->>chatSvc: AgentMessage(author, AI badge FR-54) · learnerMessage.markAnswered(reply) creates the one MessageReply (I-70) · tool calls appended to ToolCallLog
        chatSvc->>+messages: add(agentMessage)
        messages-->>-chatSvc: MessageId · a second reply to the same learner message violates the reply key (ADR-027)
        chatSvc->>+jobs: cancelPending(enrollmentId, chat_reply_watchdog, replied, key = message id) (I-69)
        jobs-->>-chatSvc: 1
        chatSvc-->>-orch: MessageId
    end
    orch->>+turnUow: commit()
    turnUow-)publisher: publish(message.created, message.queued or state events → enrollment:{id}) · post-commit
    turnUow-->>-orch: committed
    destroy turnUow
    orch-xturnUow: «destroy» close()
    destroy ctx
    orch-xctx: «destroy» turn finished
    orch-->>-gateway: TurnResult(kind, messageId, releaseAt, state events)
    alt TurnResult queued
        gateway-)web: message.queued {messageId, releaseAt} [WSS]
        web-)learner: Queued marker · agent shown Offline until the next shift start (UI-39, UI-40)
    else reply stored
        gateway-)web: message.completed {turnId, messageId, final text} [WSS]
        web-)learner: reply as sanitized Markdown, raw HTML disabled · typing indicator cleared (UI-41, UI-42)
    end
    deactivate gateway
 
    Note over learner,publisher: ③ Reply guarantee (ADR-027) · ref SEQ-01 · chat_reply_watchdog(messageId) still pending 5 min later, e.g. the API process died mid-turn
    watchdogHandler->>+chatSvc: pendingTrigger([messageId]) (I-71)
    chatSvc->>+messages: byIds([messageId]) (I-71)
    messages-->>-chatSvc: LearnerMessage · read without a lock
    chatSvc-->>-watchdogHandler: TurnTrigger [0..1] · none when the message has a reply or is queued
    opt trigger · no reply yet
        watchdogHandler->>+orch: runTurn(TurnTrigger(scheduled, enrollmentId, channelId, [messageId]))
        Note over orch: ref SEQ-03 · persistTurn joins jobUow (I-55) and re-checks under the message lock · a slow live turn that commits first wins, the other reply is refused by the reply key
        orch-->>-watchdogHandler: TurnResult
    end
    watchdogHandler->>+jobUow: commit() · after job.complete (ref SEQ-01)
    jobUow-)publisher: publish(message.created → enrollment:{id}) · post-commit · reaches every open socket (ref SEQ-05)
    jobUow-->>-watchdogHandler: committed | LeaseLost → rollback
```
 
**Participant mapping (D-12)**
 
| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Learner` (actor) | Learner (human actor, SDD_02) | — | — |
| `web : WebApp` | *external*: Next.js web application | — | `frontend/` |
| `gateway : WebSocketGateway` | `WebSocketGateway` «boundary» | CD-28a | `app/api/ws/gateway.py` |
| `chatSvc : ChatSvc` | `ChatSvc` «service» (L3) | CD-26c | `app/services/chat.py` |
| `limiter : RateLimiter` | `RateLimiter` «interface» (realized by `RedisRateLimiter`), ChatSvc dependency | CD-25a | `app/services/ports/rate_limit.py` |
| `enrollSvc : EnrollSvc` | `EnrollSvc` «service» (L2) | CD-26c | `app/services/enroll.py` |
| `channels : ChannelRepository` | `ChannelRepository` «interface» (`ChatUnitOfWork.channels`) | CD-17a | `app/repositories/` |
| `messages : MessageRepository` | `MessageRepository` «interface» (`ChatUnitOfWork.messages`); `byIds` added by I-71 | CD-17a | `app/repositories/` |
| `jobs : JobScheduling` | `JobScheduling` «interface» (`ChatUnitOfWork.jobs`); `cancelPending` key filter by I-69 | CD-18a | `app/repositories/` |
| `orch : AgentOrchestrator` | `AgentOrchestrator` «service · facade» | CD-17b | `app/agents/orchestrator.py` |
| `router : MessageRouter` | `MessageRouter` (realizes `TurnStage`, stage 1) | CD-17b | `app/agents/stages/` |
| `adminSvc : AdminSvc` | `AdminSvc` «service» (L1) | CD-23b | `app/services/admin.py` |
| `clockSvc : ClockSvc` | `ClockSvc` «service» (L0) | CD-26b | `app/services/clock.py` |
| `llmStage : LlmCallStage` | `LlmCallStage` (realizes `TurnStage`, stage 3) | CD-17b | `app/agents/stages/` |
| `llm : LLMProvider` | `LLMProvider` «interface»; at runtime `FailoverProvider` over `MeteringProvider` → `RetryingProvider` → `GeminiProvider` / `GroqProvider` | CD-17d | `app/services/ports/llm.py`, `app/agents/llm/` |
| `watchdogHandler : ChatReplyWatchdogHandler` | `ChatReplyWatchdogHandler` (`JobHandler`, row `chat_reply_watchdog`) | CD-18b | `app/workers/handlers/` |
| `jobUow : UnitOfWork` | `UnitOfWork` «interface», the watchdog job's transaction (SEQ-01), seen as `ChatUnitOfWork` | CD-25c, CD-26c | `app/repositories/uow.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» (realized by `RedisEventPublisher`) | CD-25c | `app/services/ports/events.py` |
| `uow : UnitOfWork` *(ephemeral, message)* | `UnitOfWork` «interface», seen as `ChatUnitOfWork`; EnrollSvc joins it (I-55) | CD-25c, CD-26c | `app/repositories/uow.py` |
| `ctx : TurnContext` *(ephemeral)* | `TurnContext` «entity · transient» | CD-17b | `app/agents/turn.py` |
| `turnUow : UnitOfWork` *(ephemeral, live persist step)* | `UnitOfWork` «interface», opened by the orchestrator through `UnitOfWorkFactory` (I-68); tools and ChatSvc join it | CD-25c | `app/repositories/uow.py` |
 
Operations used: `WebSocketGateway.onChatSend`; `ChatSvc.postLearnerMessage` / `markQueued` / `persistTurn` / `pendingTrigger` (I-71); `RateLimiter.hit`; `EnrollSvc.access` / `recordActivity`; `ChannelRepository.forEnrollment`; `MessageRepository.byClientId` / `add` / `getForUpdate` / `byIds` (I-71); `JobScheduling.add` / `cancelPending` (I-69); `UnitOfWork.lock` / `commit`; `LockSet.of`; `EventPublisher.publish`; `AgentOrchestrator.runTurn`; `TurnStage.process`; `TurnContext.stop`; `AdminSvc.checkQuota`; `ClockSvc.shiftState` / `nextShiftStart`; `LLMProvider.stream`. Self-calls: the `ChatSendFrame` validation, `LearnerMessage` construction, `LearnerMessage.markAnswered` (I-70), `AgentMessage` construction, `Job.schedule`, the router's FR-55 resolution. Not SDD_04 operations: `open()` / `close()`, `TurnContext(trigger)` and `setAgent` (as in SEQ-03), the WebSocket frames (`chat.send`, `chat.ack`, `chat.error`, `agent.typing`, `chat.token`, `stream.reset`, `message.queued`, `message.completed`; protocol messages at the `api/` boundary) and the stage-to-caller chunk messages.
 
**Walkthrough**
 
- **Steps 1–3 (frame):** the browser sends `chat.send` over the open socket; the gateway parses it into a Pydantic `ChatSendFrame` with a length limit and control characters stripped (NFR-15).
- **Steps 4–10 (checks before writing):** `postLearnerMessage` applies the per-user limit of 100 requests per minute to socket frames as to REST calls (NFR-17), checks that the enrollment belongs to the learner (`EnrollSvc.access`, 404 otherwise) and that the channel is one of the enrollment's channels.
- **Steps 11–27 (store):** one Unit of Work locks the enrollment first (rank 40, because the message is learner activity, finding F-4). `byClientId` makes a resend after a reconnect return the stored message instead of a duplicate (`ux_msg_client`). A new message is stored as Markdown text, never HTML (UI-41), counts as learner activity (FR-69; a Paused enrollment resumes, SEQ-38), and inserts a `chat_reply_watchdog` job due in 5 minutes with the message id as dedupe key (ADR-027). At commit `LearnerMessagePosted` is matched against an open event's signal rules (I-40, rank 88); after commit `message.created` reaches the learner's other tabs (ADR-020).
- **Steps 28–30 (answer the frame):** `chat.error` names the rule and the composer keeps the text (NFR-22), or `chat.ack` carries the server id.
- **Steps 31–47 (route, stage 1):** the live turn runs in the API process that holds the socket, because the first token must arrive within 1.5 s at p90 (NFR-03). `MessageRouter` picks exactly one agent: the first `@mention` naming a roster agent, otherwise the channel's default owner (#general → SM, #dev-team → Tech Lead, #qa-testing → QA, #mentor → Mentor, DM → that agent; FR-55, I-5). The quota is checked (NFR-20); the shift is checked only for a shift-bound agent (ADR-017). Off shift the chain stops as `queued` with the next shift start; a spent budget stops it as `canned`.
- **Steps 48–59 (generate, stage 3):** after the context (FR-56, ref SEQ-03) the typing indicator appears (UI-42) and the text streams chunk by chunk (FR-62), to this socket and through Redis to other tabs. If Gemini fails after text was sent, `stream.reset` tells the client to discard it before Groq's stream starts (ADR-016). If both providers fail the chain stops as `provider_unavailable` (NFR-07). Tool calls are then validated (FR-59, ref SEQ-03).
- **Steps 60–79 (persist, I-68):** the orchestrator opens the persist Unit of Work only now. Queued: `markQueued` locks the message (86), marks it Queued for the agent and ensures one pending `release_queued` job at the next shift start (100; SEQ-34). Canned or provider down: an in-character message, no state change. Otherwise the enforcer runs the authorized tools in this Unit of Work (FR-58; e.g. `redirect` posts the UI-43 pointer card), and `persistTurn` locks the learner message (86) and the job rank (100), stores the AI-labelled reply (FR-54), creates the one reply link (I-70; a second reply violates the reply key), appends the tool calls and cancels this message's watchdog (I-69). Token usage was metered per provider call (FR-104).
- **Steps 80–85 (deliver):** after commit `message.created` (or `message.queued`) is published; the `TurnContext` is destroyed; the gateway sends `message.queued` (Queued marker, agent Offline, UI-39, UI-40) or `message.completed`, whose final text replaces the streamed text and is rendered as sanitized Markdown with raw HTML disabled.
- **Steps 86–94 (watchdog, ③):** if the API process died mid-turn, the watchdog job runs 5 minutes later. `pendingTrigger` returns nothing when the message has a reply or is queued; otherwise the same turn runs as a scheduled turn whose persist step joins the job's Unit of Work and re-checks under the message lock. Its reply reaches every open socket through Redis (SEQ-05).
 
**Design notes**
 
- **ADR-027 in two layers.** Normally the live turn cancels the watchdog (I-69). If the watchdog was already claimed, `pendingTrigger` sees the reply and does nothing; if both turns reach the persist step, the message lock serializes them and the reply key (`message_replies` PK = learner message) refuses the second. The learner never sees two replies.
- **No LLM call inside a transaction (I-68).** The live turn keeps no row lock while it waits for a provider; the persist step locks and re-checks. For scheduled turns the job's Unit of Work is already open, but the persist step still takes its `LockSet` only after the LLM call, as in SEQ-27.
- **Multiple mentions.** At most one agent replies per message (FR-55), so the first `@mention` that names a roster agent wins (I-5).
- **Prompt injection.** The learner's text sits in a delimited untrusted block (SEQ-03); it cannot change state, because every change passes `ToolPermissionPolicy` (FR-58, SF-10).
- **Lock order:** message 40 → (88) → 100 (CD-26 §2.7 row 27); persist (tools ≤ 70) → 86 → 100 (row 28); queued 86 → 100.
 
**Traceability**
 
| Element | Requirements | ADRs / design |
|---|---|---|
| Channels, WSS delivery, broadcast latency | FR-51, NFR-02 | ADR-020, CD-28a |
| Validation, Markdown storage, rate limit, error naming the rule | NFR-15, NFR-17, UI-41, NFR-22 | CD-25a |
| Idempotent resend, learner activity | FR-63, FR-69 | `ux_msg_client`, ADR-028 |
| Routing: @mention vs default owner, one reply | FR-55 | ADR-010, I-5 |
| Shift-bound vs 24/7 agents, queuing | FR-65, FR-66, SF-07, UI-39, UI-40 | ADR-004, ADR-017 |
| Token budget | FR-104, NFR-20 | I-48 |
| Context injection | FR-56 | ADR-011 |
| Streaming, typing indicator, first-token time, stream reset | FR-62, UI-42, NFR-03 | ADR-016 |
| Retry, failover, in-character degradation | NFR-07, SF-11 | ADR-016 |
| Tool validation and enforcement, redirect | FR-57, FR-58, FR-59, SF-10, UI-43 | ADR-010 |
| AI badge | FR-54 | — |
| Reply guarantee | FR-68, NFR-08 | ADR-023, ADR-027, I-69, I-71 |
| Event signals from messages | FR-77 | I-40 |
| Classes and lock order | — | ADR-031 – ADR-033, I-68 – I-71 (CD-17, CD-18, CD-23b, CD-25, CD-26, CD-28a) |
 
---
 
### SEQ-34: Release Queued Messages at Shift Start
 
**Scope:** the scheduled release of messages sent to shift-bound agents outside the shift. Each addressed agent posts one consolidated reply per channel, the Queued markers clear, and the learner is notified.
 
> **rev. 2 (2026-11-20, UML 2.5 refactor; approved and locked 2026-11-20):** the two job kinds are drawn with their CD-18b handlers: `ReleaseQueuedHandler` (fan-out through `ChatSvc.fanOutQueued`) and `QueuedReplyHandler` (one scheduled turn per group). The rev. 1 "run-time shift re-check, reschedule" is `ClockSvc.shiftState` / `nextShiftStart` with `job.suspend()` → `job.resume(dueAt)` (the ADR-023 lifecycle, as I-66 in SEQ-27). The idempotency re-check is `ChatSvc.pendingTrigger` (**I-71**); the release transaction is `ChatSvc.persistTurn` in the job's Unit of Work, locking the group's messages in ascending id order (86) before the job (100), creating the reply links with `markAnswered` (**I-70**) and notifying through `NotifySvc` (rev. 1 drew the orchestrator calling NotifySvc; agents reach state only through services). Behaviour unchanged.
 
```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    participant releaseHandler as releaseHandler : ReleaseQueuedHandler
    participant job as job : Job
    participant clockSvc as clockSvc : ClockSvc
    participant chatSvc as chatSvc : ChatSvc
    participant messages as messages : MessageRepository
    participant jobs as jobs : JobScheduling
    participant replyHandler as replyHandler : QueuedReplyHandler
    participant orch as orch : AgentOrchestrator
    participant router as router : MessageRouter
    participant adminSvc as adminSvc : AdminSvc
    participant llmStage as llmStage : LlmCallStage
    participant llm as llm : LLMProvider
    participant notifySvc as notifySvc : NotifySvc
    participant jobUow as jobUow : UnitOfWork
    participant publisher as publisher : EventPublisher
 
    Note over releaseHandler,publisher: ① ref SEQ-01 · release_queued(enrollment) became due at the shift start · ensured by markQueued when the first message was queued (SEQ-32) · a Paused enrollment suspended it
    releaseHandler->>+clockSvc: shiftState(enrollmentId)
    clockSvc-->>-releaseHandler: ShiftState
    alt learner off shift now · the shift window changed after scheduling
        releaseHandler->>+clockSvc: nextShiftStart(enrollmentId)
        clockSvc-->>-releaseHandler: WallInstant
        releaseHandler->>+job: suspend()
        job-->>-releaseHandler: suspended
        releaseHandler->>+job: resume(dueAt = next shift start)
        job-->>-releaseHandler: pending · same run-time re-check as SEQ-27 (I-66) · G-2 stays open
    else on shift · fan-out
        releaseHandler->>+chatSvc: fanOutQueued(enrollmentId)
        chatSvc->>+messages: queued(enrollmentId)
        messages-->>-chatSvc: list of LearnerMessage · status Queued, oldest first · read without a lock
        chatSvc->>chatSvc: group by (queuedFor agent, channel)
        loop each group
            chatSvc->>+jobs: add(Job.schedule(queued_reply, immediate, payload = agent, channel, message ids))
            jobs-->>-chatSvc: ok
        end
        chatSvc-->>-releaseHandler: group count
    end
    releaseHandler->>+job: complete(leaseToken, now)
    job-->>-releaseHandler: done
    releaseHandler->>+jobUow: commit()
    jobUow-->>-releaseHandler: committed · job inserts and completion, rank 100 only (CD-26 §2.7 row 29)
 
    Note over releaseHandler,publisher: ② one queued_reply job per (agent, channel) · ref SEQ-01 claim · each group is its own idempotent job, so a failed LLM call never repeats replies that already succeeded (ADR-023)
    replyHandler->>+chatSvc: pendingTrigger(group message ids) (I-71)
    chatSvc->>+messages: byIds(message ids) (I-71)
    messages-->>-chatSvc: list of LearnerMessage · read without a lock
    chatSvc-->>-replyHandler: TurnTrigger [0..1] · the messages still Queued · none when all are answered
    alt none · group already answered
        Note over replyHandler: no change · job completes (idempotent, FR-68)
    else trigger
        replyHandler->>+orch: runTurn(TurnTrigger(scheduled, enrollmentId, channelId, queued message ids))
        create participant ctx as ctx : TurnContext
        orch--)ctx: «create» TurnContext(trigger)
        orch->>+router: process(ctx)
        router->>router: agent = queuedFor member of the group · no shift check for a scheduled trigger, the handler checked the shift (ref SEQ-03)
        router->>+adminSvc: checkQuota(userId, role, today)
        adminSvc-->>-router: QuotaDecision
        alt daily budget exhausted (NFR-20)
            router->>+ctx: stop(canned)
            ctx-->>-router: stopped
        else allowed
            router->>+ctx: setAgent(member)
            ctx-->>-router: routed
        end
        router-->>-orch: done
        opt turn proceeds
            Note over orch: ContextBuilder.process(ctx) · ref SEQ-03 · the queued messages in order + FR-56 context · prompt asks for one consolidated in-character reply that answers every message (FR-66)
            orch->>+llmStage: process(ctx)
            llmStage->>+llm: stream(request)
            llm-->>-llmStage: TokenStream · provider chain (ref SEQ-03)
            loop each text chunk
                llmStage-)replyHandler: token chunk
                replyHandler-)publisher: publish(chat.token → enrollment:{id}) · seen live if the learner is online (FR-62)
            end
            llmStage-->>-orch: done · LlmCompletion in ctx | stopped provider_unavailable
            Note over orch: OutputValidator and ToolPermissionEnforcer · ref SEQ-03 · the tools join jobUow (I-55)
        end
        alt ctx stopped · canned or provider_unavailable
            orch->>+chatSvc: persistTurn(in-character message · answers none of the group)
            Note over chatSvc: the group stays Queued · jobs.ensurePending(release_queued at the next shift start) (I-8, I-70)
            chatSvc-->>-orch: MessageId
        else completion validated
            orch->>+chatSvc: persistTurn(turn · reply to every message of the group)
            chatSvc->>+jobUow: lock(LockSet.of(group Messages ascending ids · Job)) · 86 → 100 (CD-26 §2.7 row 30)
            jobUow-->>-chatSvc: locked
            loop each message of the group
                chatSvc->>+messages: getForUpdate(messageId)
                messages-->>-chatSvc: LearnerMessage · still Queued under the lock
            end
            chatSvc->>chatSvc: AgentMessage(author = queuedFor member, AI badge) · markAnswered(reply) on each · status Answered clears the Queued marker (UI-40, I-70)
            chatSvc->>+messages: add(agentMessage)
            messages-->>-chatSvc: MessageId · one agent message answers the whole group (FR-66)
            chatSvc->>+notifySvc: notify(learnerId, queued_replies_released, agent and channel, enrollmentId)
            notifySvc-->>-chatSvc: NotificationId · unread count + 1 (FR-105, UI-56)
            chatSvc-->>-orch: MessageId
        end
        destroy ctx
        orch-xctx: «destroy» turn finished
        orch-->>-replyHandler: TurnResult(messageId, state events)
    end
    replyHandler->>+job: complete(leaseToken, now)
    job-->>-replyHandler: done
    replyHandler->>+jobUow: commit()
    jobUow-)publisher: publish(message.created, messages.answered, notification.created → enrollment:{id}) · post-commit
    jobUow-->>-replyHandler: committed | LeaseLost → rollback, the job is retried
    Note over releaseHandler,publisher: presence turns Online at shift start from the shift window itself (UI-39), not from these jobs · an offline learner sees the reply on the next visit (ref SEQ-05 resync)
```
 
**Participant mapping (D-12)**
 
| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `releaseHandler : ReleaseQueuedHandler` | `ReleaseQueuedHandler` (`JobHandler`, row `release_queued`) | CD-18b | `app/workers/handlers/` |
| `job : Job` | `Job` «aggregate root»: the claimed job of the handler drawn (`release_queued` in ①, `queued_reply` in ②) | CD-18a | `app/domain/scheduling/job.py` |
| `clockSvc : ClockSvc` | `ClockSvc` «service» (L0) | CD-26b | `app/services/clock.py` |
| `chatSvc : ChatSvc` | `ChatSvc` «service» (L3) | CD-26c | `app/services/chat.py` |
| `messages : MessageRepository` | `MessageRepository` «interface»; `byIds` added by I-71 | CD-17a | `app/repositories/` |
| `jobs : JobScheduling` | `JobScheduling` «interface» | CD-18a | `app/repositories/` |
| `replyHandler : QueuedReplyHandler` | `QueuedReplyHandler` (`JobHandler`, row `queued_reply`) | CD-18b | `app/workers/handlers/` |
| `orch : AgentOrchestrator` | `AgentOrchestrator` «service · facade» (the addressed shift-bound agent) | CD-17b | `app/agents/orchestrator.py` |
| `router : MessageRouter` | `MessageRouter` (stage 1) | CD-17b | `app/agents/stages/` |
| `adminSvc : AdminSvc` | `AdminSvc` «service» (L1) | CD-23b | `app/services/admin.py` |
| `llmStage : LlmCallStage` | `LlmCallStage` (stage 3) | CD-17b | `app/agents/stages/` |
| `llm : LLMProvider` | `LLMProvider` «interface» (provider chain) | CD-17d | `app/services/ports/llm.py` |
| `notifySvc : NotifySvc` | `NotifySvc` «service» (L0) | CD-22 | `app/services/notify/service.py` |
| `jobUow : UnitOfWork` | `UnitOfWork` «interface», the running job's transaction (SEQ-01), seen as `ChatUnitOfWork` | CD-25c, CD-26c | `app/repositories/uow.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» | CD-25c | `app/services/ports/events.py` |
| `ctx : TurnContext` *(ephemeral)* | `TurnContext` «entity · transient» | CD-17b | `app/agents/turn.py` |
 
Operations used: `ClockSvc.shiftState` / `nextShiftStart`; `Job.suspend` / `resume` / `complete`; `ChatSvc.fanOutQueued` / `pendingTrigger` (I-71) / `persistTurn`; `MessageRepository.queued` / `byIds` (I-71) / `getForUpdate` / `add`; `JobScheduling.add` (and `ensurePending` in a note); `AgentOrchestrator.runTurn`; `TurnStage.process`; `TurnContext.stop`; `AdminSvc.checkQuota`; `LLMProvider.stream`; `NotifySvc.notify`; `UnitOfWork.lock` / `commit`; `EventPublisher.publish`. Self-calls: grouping by (agent, channel), `Job.schedule`, `AgentMessage` construction, `LearnerMessage.markAnswered` (I-70). Not SDD_04 operations: `TurnContext(trigger)`, `setAgent`, the chunk messages.
 
**Walkthrough**
 
- **Steps 1–2 (shift guard):** the `release_queued` job was ensured at the next shift start when the first message was queued (SEQ-32); a Paused enrollment suspends it (SEQ-01).
- **Steps 3–8 (window changed):** if the learner changed the shift window after scheduling, the job is not on shift when it runs; it is suspended and resumed with the next shift start as its due time. Recomputing all pending jobs at the moment of the change stays gap G-2.
- **Steps 9–15 (fan-out):** the Queued messages are read oldest first and grouped by (agent, channel); one `queued_reply` job per group is inserted, due now, in the same transaction that completes the release job (job rank 100 only, row 29). Each group is then answered by its own idempotent job, so a failed LLM call never repeats replies that already succeeded (ADR-023).
- **Steps 16–19 (commit):** the release job completes and commits (SEQ-01).
- **Steps 20–23 (still queued?):** `pendingTrigger` returns only the group's messages still Queued; an answered group completes with no change (FR-68).
- **Steps 24–34 (route):** a scheduled turn for the group's agent; the router does not check the shift again, because the handler ran at shift start. A spent budget stops the chain as `canned`.
- **Steps 35–40 (consolidated reply):** the context holds the queued messages in order plus the FR-56 set; the prompt asks for **one** in-character reply that answers all of them (FR-66). Tokens are published to the enrollment channel, so an online learner sees them stream (FR-62); validation and tools as in SEQ-03, joining the job's Unit of Work.
- **Steps 41–42 (budget spent):** the canned message answers none of the group; the group stays Queued and a `release_queued` job is ensured for the next shift start (I-8).
- **Steps 43–54 (release transaction):** `persistTurn` locks the group's messages in ascending id order (86) before the job (100, row 30) and re-checks them. One agent message is added; each learner message gets its reply link and becomes Answered, which clears its Queued marker (UI-40, I-70); a `queued_replies_released` notification is added (FR-105, UI-56). The turn context is destroyed.
- **Steps 55–60 (commit):** the job completes under its lease token and commits; `message.created`, `messages.answered` and `notification.created` are published after commit. A lost lease rolls everything back and the job is retried.
 
**Design notes**
 
- **No message is left behind.** Queuing a message ensures one **pending** `release_queued` job per enrollment (partial unique index on pending jobs). A message queued while a release job is running creates a new pending job due at the next shift start; that time is already past, so it runs at once and picks the message up.
- **Budget exhausted at release time (I-8).** The group stays Queued until the next shift start; the daily budget normally resets before then.
- **Only shift-bound agents queue.** Mentor and QA always answer live (ADR-017).
- **Presence** turns Online at shift start from the shift window itself (UI-39), not from these jobs.
 
**Traceability**
 
| Element | Requirements | ADRs / design |
|---|---|---|
| Queued until the next shift start, one consolidated reply per agent and channel | FR-66, SF-07, §2.1.3 | ADR-004, ADR-017 |
| Queued marker cleared, presence | UI-39, UI-40 | I-70 |
| Notification of released replies | FR-105, UI-56 | CD-22 |
| Durable, idempotent jobs, pause suspension | FR-68, FR-69, NFR-08 | ADR-012, ADR-023, I-71 |
| Run-time shift re-check | FR-19, FR-64 | ADR-028, G-2 (open) |
| Budget at release | NFR-20 | I-8 |
| Streaming to an online learner | FR-62 | ADR-020 |
| Classes and lock order | — | ADR-031 – ADR-033 (CD-17, CD-18, CD-22, CD-23b, CD-25c, CD-26) |
 
---
 
### SEQ-35: Ask Mentor for a Hint (Solution Guardrail)
 
**Scope:** a learner question in the private #mentor channel at any hour: the Mentor reserve, context without the reference solution, the FR-60 guardrail with one regeneration and the Socratic fallback, whole-message delivery and the private hint counter.
 
> **rev. 2 (2026-11-20, UML 2.5 refactor; approved and locked 2026-11-20):** ingress is SEQ-32 ① (one call to `ChatSvc.postLearnerMessage`). The Mentor-specific stages are drawn as their CD-17b classes: `MessageRouter` (no shift check, `AdminSvc.checkQuota` with the Mentor reserve), `ContextBuilder` (only #mentor history, no reference solution), `LlmCallStage` (`LLMProvider.complete`, not streamed, FR-62 rev. d), `OutputValidator`, `MentorGuardrail` with `SolutionGuardrail.check` (CD-17c) and `ToolPermissionEnforcer`. The reference solution is read by the guardrail stage only, through `ContentCatalog.version` (the ticket template's `ReferenceSolution.filesKey`, CD-11b) and `ObjectStore.get`. **Changed from rev. 1:** guardrail violations are kept in the turn context and written by `persistTurn` with the reply (I-42; rev. 1 wrote each one immediately), so a violation and its reply commit together; the hint counter is `HintCounterRepository.getForUpdate` → `MentorHintCounter.increment` → `save` under rank 87; persistence runs in the live turn's Unit of Work (**I-68**) with the reply link and watchdog cancel of **I-69, I-70**. Behaviour unchanged.
 
```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant gateway as gateway : WebSocketGateway
    participant chatSvc as chatSvc : ChatSvc
    participant orch as orch : AgentOrchestrator
    participant router as router : MessageRouter
    participant adminSvc as adminSvc : AdminSvc
    participant builder as builder : ContextBuilder
    participant llmStage as llmStage : LlmCallStage
    participant llm as llm : LLMProvider
    participant validator as validator : OutputValidator
    participant guardrail as guardrail : MentorGuardrail
    participant catalog as catalog : ContentCatalog
    participant objects as objects : ObjectStore
    participant enforcer as enforcer : ToolPermissionEnforcer
    participant messages as messages : MessageRepository
    participant hintCounters as hintCounters : HintCounterRepository
    participant jobs as jobs : JobScheduling
    participant publisher as publisher : EventPublisher
 
    Note over learner,publisher: ① Ingress · ref SEQ-32 ① (rate limit, ownership, Markdown message, activity, chat_reply_watchdog, ack)
    learner->>+web: ask for help in #35;mentor · private channel, any hour
    web-)+gateway: chat.send {clientMsgId, channelId = #35;mentor, text} [WSS · 443]
    gateway->>+chatSvc: postLearnerMessage(claims.userId, PostMessage(…))
    chatSvc-->>-gateway: MessageId | refusal naming the rule
    gateway-)web: chat.ack {clientMsgId, messageId} | chat.error [WSS]
    web-->>-learner: message shown as sent | inline reason (NFR-22)
 
    Note over learner,publisher: ② Mentor turn · live, in the API process · no shift check: the Mentor is available 24/7 (ADR-017, FR-65, UI-39)
    gateway->>+orch: runTurn(TurnTrigger(live, enrollmentId, channelId, [messageId]))
    create participant ctx as ctx : TurnContext
    orch--)ctx: «create» TurnContext(trigger)
    orch->>+router: process(ctx)
    router->>router: route: default owner of #35;mentor = Technical Mentor (FR-55) · an @Mentor in another channel routes here too
    router->>+adminSvc: checkQuota(userId, mentor, today)
    adminSvc-->>-router: QuotaDecision · main allowance, then the Mentor reserve, 20 % of the daily budget (NFR-20, I-48)
    alt main allowance and Mentor reserve both spent
        router->>+ctx: stop(canned)
        ctx-->>-router: stopped
    else allowed
        router->>+ctx: setAgent(mentor)
        ctx-->>-router: routed
    end
    router-->>-orch: done
 
    opt turn proceeds
        orch->>+builder: process(ctx)
        builder->>builder: FR-56 context: ticket + AC, last 15 #35;mentor messages only, PR diff + comments, Decision Log
        builder->>builder: Socratic persona (PersonaRegistry, versioned) · tools share_doc_link, redirect · the reference solution is never in the prompt
        builder-->>-orch: prompt bundle set
        orch->>+llmStage: process(ctx)
        llmStage-)gateway: turn started (Mentor) · typing indicator, no token streaming (FR-62 rev. d)
        gateway-)web: agent.typing {Mentor} [WSS]
        llmStage->>+llm: complete(request)
        llm-->>-llmStage: candidate 1 · text + proposed tool calls | ProviderUnavailable (retries and Groq failover, ref SEQ-03)
        opt both providers unavailable
            llmStage->>+ctx: stop(provider_unavailable)
            ctx-->>-llmStage: stopped
        end
        llmStage-->>-orch: done
    end
    opt candidate 1 received
        orch->>+validator: process(ctx)
        validator->>validator: tool-call schema validation, one repair retry, else drop the calls (FR-59)
        validator-->>-orch: validated text + tool calls
        orch->>+guardrail: process(ctx)
        guardrail->>+catalog: version(versionId)
        catalog-->>-guardrail: pinned SimulationVersion · the ticket template's ReferenceSolution.filesKey
        guardrail->>+objects: get(filesKey)
        objects-->>-guardrail: reference code · read by the validator only, never placed in a prompt
        guardrail->>guardrail: SolutionGuardrail.check(candidate 1, reference, track) · (a) code run over 3 lines, fenced or unfenced · (b) normalized token 5-gram overlap ≥ 50 % when the code has ≥ 10 tokens (FR-60, I-6)
        alt candidate 1 passes
            Note over guardrail: deliver candidate 1 · outcome passed
        else candidate 1 violates a rule
            guardrail->>guardrail: MentorGuardrailEvent(candidate 1, rule, score) kept in ctx · never shown to the learner (NFR-16)
            guardrail->>+llm: complete(regeneration · strict: no code over 3 lines, guide with questions)
            llm-->>-guardrail: candidate 2
            guardrail->>guardrail: SolutionGuardrail.check(candidate 2, reference, track)
            alt candidate 2 passes
                Note over guardrail: deliver candidate 2 · outcome regenerated
            else candidate 2 violates
                guardrail->>guardrail: MentorGuardrailEvent(candidate 2) · text = generic Socratic hint template (versioned prompts/) · tool calls dropped · outcome socratic_fallback
            end
        end
        guardrail-->>-orch: GuardrailOutcome
    end
 
    create participant turnUow as turnUow : UnitOfWork
    orch--)turnUow: «create» open() · persist step only (I-68)
    alt ctx stopped · canned or provider_unavailable
        orch->>+chatSvc: persistTurn(in-character message, e.g. let's pick this up tomorrow · not a hint, I-7)
        chatSvc-->>-orch: MessageId · watchdog cancelled as in SEQ-32 (I-69)
    else Mentor reply
        orch->>+enforcer: process(ctx)
        enforcer->>enforcer: ToolPermissionPolicy.check per kept call: share_doc_link only to documents of the pinned version · redirect to the right squad role (FR-57, FR-58) · authorized calls execute through ChatSvc, every call logged
        enforcer-->>-orch: tool outcomes
        orch->>+chatSvc: persistTurn(turn · guardrail outcome and events)
        chatSvc->>+turnUow: lock(LockSet.of([Message(messageId), MentorHintCounter(enrollmentId, sprintId), Job])) · 86 → 87 → 100 (CD-26 §2.7 row 31)
        turnUow-->>-chatSvc: locked
        chatSvc->>+messages: getForUpdate(messageId)
        messages-->>-chatSvc: LearnerMessage · no reply yet
        chatSvc->>chatSvc: AgentMessage(Mentor, AI badge, guardrail outcome) · markAnswered(reply) (I-70) · guardrail events → GuardrailLog, tool calls → ToolCallLog
        chatSvc->>+messages: add(agentMessage)
        messages-->>-chatSvc: MessageId
        chatSvc->>+hintCounters: getForUpdate(enrollmentId, sprintId)
        hintCounters-->>-chatSvc: MentorHintCounter
        chatSvc->>chatSvc: counter.increment() → n · every delivered Mentor reply counts, the Socratic fallback included (I-7)
        chatSvc->>+hintCounters: save(counter)
        hintCounters-->>-chatSvc: ok · private, excluded from every metric and the portfolio (FR-60)
        chatSvc->>+jobs: cancelPending(enrollmentId, chat_reply_watchdog, replied, key = message id) (I-69)
        jobs-->>-chatSvc: 1
        chatSvc-->>-orch: MessageId · hints n
    end
    orch->>+turnUow: commit()
    turnUow-)publisher: publish(message.created, mentor.hints → enrollment:{id}) · post-commit
    turnUow-->>-orch: committed
    destroy turnUow
    orch-xturnUow: «destroy» close()
    destroy ctx
    orch-xctx: «destroy» turn finished
    orch-->>-gateway: TurnResult(messageId, hint count)
    gateway-)web: message.completed {whole text} + mentor.hints {n} [WSS]
    web-)learner: complete reply · Hints this sprint: n, does not affect your score (UI-37)
    deactivate gateway
```
 
**Participant mapping (D-12)**
 
| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Learner` (actor) | Learner (human actor) | — | — |
| `web : WebApp` | *external*: Next.js web application | — | `frontend/` |
| `gateway : WebSocketGateway` | `WebSocketGateway` «boundary» | CD-28a | `app/api/ws/gateway.py` |
| `chatSvc : ChatSvc` | `ChatSvc` «service» (L3) | CD-26c | `app/services/chat.py` |
| `orch : AgentOrchestrator` | `AgentOrchestrator` «service · facade» (Technical Mentor) | CD-17b | `app/agents/orchestrator.py` |
| `router : MessageRouter` | `MessageRouter` (stage 1) | CD-17b | `app/agents/stages/` |
| `adminSvc : AdminSvc` | `AdminSvc` «service» (L1); `TokenQuotaPolicy` with the Mentor reserve | CD-23b | `app/services/admin.py` |
| `builder : ContextBuilder` | `ContextBuilder` (stage 2); uses `PersonaRegistry` | CD-17b | `app/agents/stages/` |
| `llmStage : LlmCallStage` | `LlmCallStage` (stage 3) | CD-17b | `app/agents/stages/` |
| `llm : LLMProvider` | `LLMProvider` «interface» (provider chain) | CD-17d | `app/services/ports/llm.py` |
| `validator : OutputValidator` | `OutputValidator` (stage 4) | CD-17b | `app/agents/stages/` |
| `guardrail : MentorGuardrail` | `MentorGuardrail` (stage 5); applies the `SolutionGuardrail` policy (CD-17c) | CD-17b | `app/agents/stages/` |
| `catalog : ContentCatalog` | `ContentCatalog` «interface», read port of published versions | CD-11a | `app/repositories/` |
| `objects : ObjectStore` | `ObjectStore` «interface» (realized by `S3ObjectStore`) | CD-25a | `app/services/ports/object_store.py` |
| `enforcer : ToolPermissionEnforcer` | `ToolPermissionEnforcer` (stage 6) | CD-17b | `app/agents/stages/` |
| `messages : MessageRepository` | `MessageRepository` «interface» | CD-17a | `app/repositories/` |
| `hintCounters : HintCounterRepository` | `HintCounterRepository` «interface» (`ChatUnitOfWork.hintCounters`) | CD-17a | `app/repositories/` |
| `jobs : JobScheduling` | `JobScheduling` «interface» | CD-18a | `app/repositories/` |
| `publisher : EventPublisher` | `EventPublisher` «interface» | CD-25c | `app/services/ports/events.py` |
| `ctx : TurnContext` *(ephemeral)* | `TurnContext` «entity · transient» | CD-17b | `app/agents/turn.py` |
| `turnUow : UnitOfWork` *(ephemeral, live persist step)* | `UnitOfWork` «interface» opened by the orchestrator (I-68) | CD-25c | `app/repositories/uow.py` |
 
Operations used: `WebSocketGateway.onChatSend` (frame); `ChatSvc.postLearnerMessage` / `persistTurn`; `AgentOrchestrator.runTurn`; `TurnStage.process` (stages 1 – 6); `TurnContext.stop`; `AdminSvc.checkQuota`; `LLMProvider.complete`; `ContentCatalog.version`; `ObjectStore.get`; `MessageRepository.getForUpdate` / `add`; `HintCounterRepository.getForUpdate` / `save`; `JobScheduling.cancelPending` (I-69); `UnitOfWork.lock` / `commit`; `EventPublisher.publish`. Self-calls: stage internals, `SolutionGuardrail.check`, `MentorGuardrailEvent` construction, `ToolPermissionPolicy.check`, `AgentMessage` construction, `LearnerMessage.markAnswered` (I-70), `MentorHintCounter.increment`. Not SDD_04 operations: `open()` / `close()`, `TurnContext(trigger)`, `setAgent`, the WebSocket frames.
 
**Walkthrough**
 
- **Steps 1–6 (ingress):** as SEQ-32 ①: rate limit, ownership, Markdown message, learner activity, watchdog, ack.
- **Steps 7–17 (route and reserve):** the router skips the shift check, because the Mentor is available 24/7 (ADR-017, FR-65; UI-39 shows "Available 24/7"). The quota decision draws on the main allowance and then on the Mentor reserve, 20 % of the daily budget (NFR-20, I-48). Only when both are spent does a canned in-character message reply, with no LLM call.
- **Steps 18–21 (context):** the FR-56 set with the #mentor history only, so other agents never see Mentor conversations and the Mentor never sees theirs. The Socratic persona asks for questions, debugging steps and documentation links. **The reference solution is never placed in the prompt.**
- **Steps 22–29 (generate):** the typing indicator shows while the reply is generated, but no tokens are streamed: the text is shown only after the guardrail (FR-62 rev. d). Retries and Groq failover as in SEQ-03; both providers down stops the chain.
- **Steps 30–32 (validate):** tool-call schema check with one repair retry (FR-59).
- **Steps 33–37 (guardrail inputs):** the guardrail stage reads the ticket's reference solution from the pinned version (`ReferenceSolution.filesKey`) for the check only.
- **Step 38 (check, FR-60, I-6):** a candidate fails if (a) it contains a code run of more than 3 lines, fenced or unfenced (closing the "drop the fences" bypass), or (b) its code, tokenized with Python `ast` / `tokenize` (backend track) or a Pygments TypeScript / JavaScript lexer (frontend track) and normalized (identifiers and literals as placeholders, comments and whitespace removed), shares at least 50 % of its token 5-grams with the reference, when it has at least 10 tokens. All three values are configuration.
- **Steps 39–44 (regenerate once, fallback):** a violation is recorded (rule and score, never shown to the learner) and the reply is regenerated **once** with a strict instruction. If candidate 2 also fails, it is replaced by the generic Socratic hint template from versioned `prompts/` and its tool calls are dropped.
- **Steps 45–47 (persist, canned path):** the persist Unit of Work opens (I-68); a canned or provider-down message is stored, cancels the watchdog and is not a hint (I-7).
- **Steps 48–50 (tools):** `share_doc_link` may only link documents of the enrollment's pinned simulation version, and `redirect` points to the right squad role (FR-57, FR-58).
- **Steps 51–69 (persist the reply):** `persistTurn` locks the learner message (86), the hint counter of the enrollment and current sprint (87) and the job rank (100), in that order (row 31). It stores the Mentor message with its guardrail outcome, creates the reply link, writes the guardrail events and tool calls, increments the private hint counter (every delivered Mentor reply counts, the fallback included, I-7) and cancels the watchdog. After commit `message.created` and `mentor.hints` are published.
- **Steps 70–74 (deliver):** the reply is delivered whole with "Hints this sprint: n, does not affect your score" (UI-37).
 
**Design notes**
 
- **Privacy.** #mentor content stays in #mentor (FR-56 injects only the current channel's history). The hint counter is visible to the learner only and is excluded from every metric and from the portfolio (FR-60, App. B); the public Collaboration Logs exclude #mentor (I-17).
- **Guardrail parameters (I-6) and hint counting (I-7)** are unchanged.
- **Mentor outside #mentor.** An `@Mentor` in another channel is routed to the Mentor (FR-55) and passes the same guardrail.
- **Release testing.** The guardrail log feeds the NFR-16 adversarial evaluation: 0 Mentor responses may pass the validator while containing a solution.
- **Lock order:** persist 86 → 87 → 100 (CD-26 §2.7 row 31); the message ingress as SEQ-32.
 
**Traceability**
 
| Element | Requirements | ADRs / design |
|---|---|---|
| Private #mentor channel, 24/7 availability | FR-51, FR-65, UI-39 | ADR-017 |
| Mentor reserve | NFR-20, FR-104 | I-48 |
| Delivered whole after validation, typing indicator | FR-62 (rev. d), UI-42 | P-5 |
| Guardrail: 3-line rule, overlap with the reference, one regeneration, Socratic fallback | FR-60, NFR-16 | I-6, CD-17c `SolutionGuardrail` |
| Context without the reference solution | FR-56 | ADR-011 |
| Doc links and redirect only | FR-57, FR-58, §2.1.2 | ADR-010 |
| Private hint counter, excluded from scores | FR-60, UI-37, App. B | ADR-014, I-7 |
| Retry and failover | NFR-07, SF-11 | ADR-016 |
| Classes and lock order | — | ADR-031 – ADR-033, I-68 – I-70 (CD-11, CD-17, CD-23b, CD-25, CD-26) |
 
---
 
## 8.4 Amendments Raised by Phase 6 (I-68 – I-71, confirmed 2026-11-20)
 
As with I-57 – I-67, the amendments are stated here, in the SDD_04 index §11 and in CD-28 §6; the locked SDD_04b text is left as is.
 
| # | Amendment | Why | SDD_04 signature / text sync |
|---|---|---|---|
| I-68 | **Live-turn Unit of Work.** For a live turn (no job), `AgentOrchestrator` opens one Unit of Work through `UnitOfWorkFactory` **after** the LLM stages, for the persist step only (`markQueued`, the authorized tools, `persistTurn`), and commits it. A scheduled turn joins the handler's `jobUow` (I-55). No transaction or row lock is held during an LLM call. | SEQ-03 rev. 2 draws one Unit of Work for tools and persistence but does not say who opens it in a live turn; the gateway (`api/`) must not, and opening it before the LLM call would hold locks for seconds. | CD-17b walkthrough "Persistence" (+ `AgentOrchestrator ..> UnitOfWorkFactory «use»`, live turns only); no class or table change. |
| I-69 | **Watchdog cancel per message.** `JobScheduling.cancelPending(enrollmentId, kind, reason, key: DedupeKey [0..1]) int`; the watchdog's dedupe key is `chat_reply_watchdog:{learnerMessageId}`. `persistTurn` cancels only the watchdog of the message it answers. | The locked signature cancels every pending job of a kind for the enrollment, which would also cancel the watchdogs of other unanswered messages. | CD-18a `JobScheduling.cancelPending` signature (optional parameter); `jobs.dedupe_key` already exists (SDD_04a). |
| I-70 | **Reply link and queued release.** `LearnerMessage.markAnswered(reply)` creates the single `MessageReply` of any learner message (routed or queued) and sets status `answered` only when the message was `queued` (`ck_msg_queued`). A `persistTurn` that answers a queued group locks the messages in ascending id order (86), marks each one and notifies `queued_replies_released` through NotifySvc (FR-105); a canned turn for a queued group answers none and ensures the next `release_queued` job (I-8). Aggregates loaded with `getForUpdate` are written at commit by the Unit of Work (Identity Map), so `MessageRepository` needs no `save`. | CD-17a says `markAnswered` moves Queued → Answered but is also the only operation that creates the reply link, which live replies need; rev. 1 of SEQ-34 drew the orchestrator calling NotifySvc. | CD-17a walkthrough note on `markAnswered`; CD-26c ChatSvc note. |
| I-71 | **Pending-reply query.** `ChatSvc.pendingTrigger(messageIds) TurnTrigger [0..1]` (query: the messages that still need a reply; none when every message has a reply, or, for the watchdog, is queued) and `MessageRepository.byIds(ids) list~LearnerMessage~` (unlocked read; 6 → 7 operations, accepted like I-66). Used by `ChatReplyWatchdogHandler` and `QueuedReplyHandler` before the LLM call, as `ReviewSvc.reviewContext` (I-66) is for review jobs. | The handlers must decide skip or run before calling the LLM, and `MessageRepository` had only the locking read. | CD-26c ChatSvc (+1 query); CD-17a `MessageRepository` (+1); CD-18b catalogue rows unchanged. |
 
## 8.5 Validation (Phase 6, rev. 2)
 
| Check | SEQ-32 | SEQ-34 | SEQ-35 |
|---|---|---|---|
| mermaid-cli 11.16.0 render | OK | OK | OK |
| Messages (`autonumber` steps, read from the rendered SVG) | 94 | 60 | 74 |
| D-10: activation bars, all at nesting level 0 | 35 / 35 | 26 / 26 | 27 / 27 |
| D-11: ephemerals with «create» and X (`fix_destroy.py`) | 3 (`uow`, `ctx`, `turnUow`) | 1 (`ctx`; `jobUow` permanent) | 2 (`ctx`, `turnUow`) |
| D-9: SDD_04 / CD-28 lifelines + external | 16 + 1 (+ 3 ephemeral) | 15 + 0 (+ 1) | 17 + 1 (+ 2) |
| Every operation exists in SDD_04, CD-28 or I-57 – I-71 | yes | yes | yes |
| `#` written as `#35;` in message text | yes | yes | yes |
| Lock order as acquired (ADR-033, CD-26 §2.7) | 40 → 88 → 100 · (≤ 70) → 86 → 100 · 86 → 100 | 100 · 86 (ascending) → 100 | (≤ 70) → 86 → 87 → 100 |
 