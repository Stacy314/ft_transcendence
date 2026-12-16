import { create } from 'zustand';

export function mergePresence(current, incoming) {
  const next = { ...current };
  for (const status of incoming) {
    const key = String(status.user_id);
    if (!next[key] || next[key].version <= status.version) next[key] = status;
  }
  return next;
}

export const usePresenceStore = create((set) => ({
  statuses: {},
  update: (incoming) =>
    set((state) => ({ statuses: mergePresence(state.statuses, incoming) })),
  reset: () => set({ statuses: {} }),
}));
