import { create } from 'zustand';
import type { Counts } from '@/games/fruitstore/game';

// Session-only progress, including recent orders to avoid repeats after returning home.
export const useAquariumStore = create<{ totalServed: number; previousOrders: Counts[]; remember: (count: number, orders: Counts[]) => void; reset: () => void }>((set) => ({
  totalServed: 0,
  previousOrders: [],
  remember: (count, orders) => set(state => count < state.totalServed ? state : { totalServed: count, previousOrders: orders.map(order => ({ ...order })) }),
  reset: () => set({ totalServed: 0, previousOrders: [] }),
}));
