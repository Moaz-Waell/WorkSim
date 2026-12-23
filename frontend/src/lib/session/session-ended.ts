import { create } from "zustand";

interface SessionEndedState {
  ended: boolean;
  set(ended: boolean): void;
}

/** True from the moment the server ends the session until the user goes to sign in (M-14). */
export const useSessionEnded = create<SessionEndedState>()((set) => ({
  ended: false,
  set: (ended) => set({ ended }),
}));
