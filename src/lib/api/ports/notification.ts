import type {
  Cursor,
  DigestRequest,
  NotificationId,
  NotificationPage,
} from "../contracts";

/** CD-28a `NotificationRouter` (I-83). */
export interface NotificationApi {
  list(cursor?: Cursor): Promise<NotificationPage>;
  markRead(id: NotificationId): Promise<void>;
  markAllRead(): Promise<void>;
  setDigest(body: DigestRequest): Promise<void>;
}
