import { create } from 'zustand';
import type { Counts, State } from '@/games/fruitstore/game';

export type AquariumRun = { state: State; taskId: string | null };
type AquariumProgress = {
  totalServed: number;
  previousOrders: Counts[];
  runs: Record<number, AquariumRun>;
  remember: (count: number, orders: Counts[]) => void;
  saveRun: (stage: number, run: AquariumRun) => void;
  clearRun: (stage: number) => void;
  reset: () => void;
};

// Session-only progress, including recent orders to avoid repeats after returning home.
export const useAquariumStore = create<AquariumProgress>((set) => ({
  totalServed: 0,
  previousOrders: [],
  runs: {},
  remember: (count, orders) => set(state => count < state.totalServed ? state : { totalServed: count, previousOrders: orders.map(order => ({ ...order })) }),
  saveRun: (stage, run) => set(state => ({ runs: { ...state.runs, [stage]: run } })),
  clearRun: stage => set(state => { const runs = { ...state.runs }; delete runs[stage]; return { runs }; }),
  reset: () => set({ totalServed: 0, previousOrders: [], runs: {} }),
}));
