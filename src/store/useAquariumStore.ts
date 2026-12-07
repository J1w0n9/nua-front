import { create } from 'zustand';

// Like the other game stores, keep progress when returning home during this app session.
export const useAquariumStore = create<{ totalServed: number; remember: (count: number) => void }>((set) => ({
  totalServed: 0,
  remember: (count) => set(state => ({ totalServed: Math.max(state.totalServed, count) })),
}));
