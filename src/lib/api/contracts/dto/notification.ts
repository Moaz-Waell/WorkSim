import type { Instant, NotificationId, Page } from "../common";
import type { NotificationType } from "../enums";

/**
 * CD-28 names these types but not their fields. The fields are provisional (G-UI-4) and
 * follow the columns of SDD_04a; `README.md` lists the ones that are not a column.
 */
export interface NotificationView {
  id: NotificationId;
  type: NotificationType;
  title: string;
  body: string;
  /** Path inside the app that the notification is about (UI-11). */
  linkPath: string;
  createdAt: Instant;
  /** Absent while it is unread. */
  readAt?: Instant;
}

export interface NotificationPage extends Page<NotificationView> {
  unreadCount: number;
}

export interface DigestRequest {
  enabled: boolean;
}
