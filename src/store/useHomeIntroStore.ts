import { create } from 'zustand';

// Session-only: returning from a game skips the welcome, a fresh app launch shows it.
export const useHomeIntroStore = create<{ finished: boolean; finish: () => void }>((set) => ({
  finished: false,
  finish: () => set({ finished: true }),
}));
