import type {
  ChannelId,
  ClientFrames,
  EnrollmentId,
  MessageId,
  ServerFrame,
} from "../contracts";

/** The frames of CD-28a `WebSocketGateway`, over one shared socket (plan §4.3.3). */
export interface RealtimeApi {
  connect(): Promise<void>;
  /** Also replays what was missed since the last message seen (FR-63). */
  subscribe(enrollmentId: EnrollmentId): Promise<void>;
  sendChat(frame: ClientFrames["chat.send"]): Promise<void>;
  /** Returns a function that stops listening. */
  onEvent(handler: (frame: ServerFrame) => void): () => void;
  lastSeen(channel: ChannelId): Promise<MessageId | undefined>;
}
