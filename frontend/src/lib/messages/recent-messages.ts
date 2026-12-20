import { create } from "zustand";

export type MessageKind = "success" | "error" | "info" | "warning";

export interface RecentMessage {
  id: number;
  kind: MessageKind;
  text: string;
  /** Epoch milliseconds. */
  at: number;
}

/** Enough to look back over a session without growing for ever. */
export const RECENT_MESSAGES_LIMIT = 50;

interface RecentMessagesState {
  /** Newest first. */
  messages: RecentMessage[];
  add(kind: MessageKind, text: string): void;
  clear(): void;
}

let nextId = 1;

/**
 * Every toast of this visit, kept in memory (§2.9). The help menu will list them, so a
 * message that closed too soon can still be read.
 */
export const useRecentMessages = create<RecentMessagesState>()((set) => ({
  messages: [],
  add: (kind, text) =>
    set(({ messages }) => ({
      messages: [
        { id: nextId++, kind, text, at: Date.now() },
        ...messages,
      ].slice(0, RECENT_MESSAGES_LIMIT),
    })),
  clear: () => set({ messages: [] }),
}));
