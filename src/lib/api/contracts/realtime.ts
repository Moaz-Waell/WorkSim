import type {
  ChannelId,
  EnrollmentId,
  Instant,
  MessageId,
  SandboxRunId,
  TicketId,
} from "./common";
import type { AgentRole, KanbanColumn, RunStatus } from "./enums";

/**
 * WebSocket frames (G-UI-3). The names come from SEQ-05 (SDD_03a) and SEQ-32, SEQ-34 and
 * SEQ-35 (SDD_03e). Payloads written there are copied; the fields of the pushed events are
 * not specified and are marked below, to be confirmed at integration.
 */
export interface ClientFrames {
  subscribe: {
    enrollmentId: EnrollmentId;
    channels: ChannelId[];
    /** The newest message seen per channel; the server replays what came later. */
    lastMessageId: Record<ChannelId, MessageId>;
  };
  "chat.send": { clientMsgId: string; channelId: ChannelId; text: string };
  ping: Record<never, never>;
}

/** Message fields that the chat pane needs. Proposed. */
export interface ChatMessage {
  id: MessageId;
  channelId: ChannelId;
  author:
    { kind: "learner" } | { kind: "agent"; role: AgentRole; name: string };
  text: string;
  sentAt: Instant;
}

export interface ServerFrames {
  subscribed: { enrollmentId: EnrollmentId };
  /** The subscription was refused: the enrollment is not the caller's. */
  error: { status: 403 };
  pong: Record<never, never>;
  "chat.ack": { clientMsgId: string; messageId: MessageId };
  "chat.error": { clientMsgId: string; rule: string; retryAfter?: number };
  "agent.typing": { agent: AgentRole };
  "chat.token": { turnId: string; chunk: string };
  /** Throw the partial text away: the turn starts over. */
  "stream.reset": { turnId: string };
  "message.created": { message: ChatMessage };
  "message.queued": { messageId: MessageId; releaseAt: Instant };
  "message.completed": { turnId: string; messageId: MessageId; text: string };
  // Fields below are proposed.
  "messages.answered": { messageIds: MessageId[] };
  "mentor.hints": { count: number };
  "card.moved": { ticketId: TicketId; from: KanbanColumn; to: KanbanColumn };
  "test_run.completed": { runId: SandboxRunId; status: RunStatus };
  "notification.created": { unreadCount: number };
}

export type ClientFrameName = keyof ClientFrames;
export type ServerFrameName = keyof ServerFrames;

/** A pushed frame as one union, so that a `switch` on `type` narrows the payload. */
export type ServerFrame = {
  [Name in ServerFrameName]: { type: Name } & ServerFrames[Name];
}[ServerFrameName];

/** The server closes the socket with this code when the session is revoked (SEQ-05). */
export const SESSION_REVOKED_CLOSE_CODE = 4401;
/** Seconds between two pings (SEQ-05, step 27). */
export const HEARTBEAT_SECONDS = 25;
