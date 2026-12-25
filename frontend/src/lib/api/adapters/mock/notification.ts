import type { NotificationView } from "../../contracts";
import type { NotificationApi } from "../../ports";

import type { SimEngine } from "./engine/sim-engine";
import type { NotificationRow } from "./engine/tables";

/** Provisional: no document gives a page size (P2.1 report, §9). */
const PAGE_SIZE = 20;

const toView = (row: NotificationRow): NotificationView => ({
  id: row.id,
  type: row.type,
  title: row.title,
  body: row.body,
  linkPath: row.linkPath,
  createdAt: row.createdAt,
  readAt: row.readAt,
});

/** Reading only. Marking as read and the digest come in P8.1. */
export function mockNotification(
  engine: SimEngine,
): Pick<NotificationApi, "list"> {
  return {
    list: (cursor) =>
      engine.read("notification.list", ({ tables, user }) => {
        const own = Object.values(tables.notifications)
          .filter(({ userId }) => userId === user.id)
          // Newest first; the id decides between two of the same moment.
          .toSorted(
            (a, b) =>
              Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
              b.id.localeCompare(a.id),
          );
        // The cursor is the last id of the page before.
        const from = cursor ? own.findIndex(({ id }) => id === cursor) + 1 : 0;
        const items = own.slice(from, from + PAGE_SIZE);
        return {
          items: items.map(toView),
          unreadCount: own.filter(({ readAt }) => !readAt).length,
          ...(from + PAGE_SIZE < own.length && {
            nextCursor: items.at(-1)!.id,
          }),
        };
      }),
  };
}
