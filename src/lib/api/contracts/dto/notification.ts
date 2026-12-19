import type { Instant, NotificationId, Page } from "../common";
import type { NotificationType } from "../enums";

/**
 * CD-28 names these types but not their fields, so the fields are proposed from the SRS and
 * the screens (gap G-UI-4).
 */
export interface NotificationView {
  id: NotificationId;
  type: NotificationType;
  text: string;
  /** Path inside the app that the notification is about (UI-11). */
  href?: string;
  createdAt: Instant;
  read: boolean;
}

export interface NotificationPage extends Page<NotificationView> {
  unreadCount: number;
}

export interface DigestRequest {
  enabled: boolean;
}
