import { create } from "zustand";
import type { Workspace } from "../types";
import { loadWorkspace, saveWorkspace } from "../storage/workspace";
type Store = {
  data: Workspace;
  storageError: string;
  update: (fn: (state: Workspace) => Workspace) => void;
  replace: (state: Workspace) => void;
};
function persist(data: Workspace) {
  try {
    saveWorkspace(data);
    return "";
  } catch {
    return "Local storage is full or unavailable. Changes are only in memory; export your workspace.";
  }
}
export const useWorkspace = create<Store>((set) => ({
  data: loadWorkspace(),
  storageError: "",
  update: (fn) =>
    set((s) => {
      const data = fn(s.data);
      return { data, storageError: persist(data) };
    }),
  replace: (data) => set({ data, storageError: persist(data) }),
}));
