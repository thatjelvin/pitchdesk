import { create } from 'zustand';

// ─── Workspace Store ────────────────────────────────────────────────────────

interface WorkspaceState {
  /** Currently active workspace ID */
  activeWorkspaceId: string | null;
  /** Set the active workspace */
  setActiveWorkspaceId: (id: string | null) => void;

  /** Sidebar collapsed state */
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  activeWorkspaceId: null,
  setActiveWorkspaceId: (id) => set({ activeWorkspaceId: id }),

  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
}));

// ─── UI Store (global dialogs, notifications) ──────────────────────────────

interface UIState {
  /** Global command palette open */
  commandOpen: boolean;
  setCommandOpen: (v: boolean) => void;

  /** Global loading overlay */
  globalLoading: boolean;
  setGlobalLoading: (v: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  commandOpen: false,
  setCommandOpen: (v) => set({ commandOpen: v }),

  globalLoading: false,
  setGlobalLoading: (v) => set({ globalLoading: v }),
}));
