import { create } from 'zustand';
import { APP_NAV_GROUPS } from '@/config/appNavigation';

const UI_PREF_KEY = 'fleetvoice_app_ui_prefs_v1';

interface PersistedUIPrefs {
  sidebarCollapsed: boolean;
  expandedGroups: string[];
}

function readUIPrefs(): PersistedUIPrefs {
  const defaultGroups = APP_NAV_GROUPS.map((g) => g.id);
  if (typeof window === 'undefined') {
    return { sidebarCollapsed: false, expandedGroups: defaultGroups };
  }
  try {
    const raw = window.localStorage.getItem(UI_PREF_KEY);
    if (!raw) return { sidebarCollapsed: false, expandedGroups: defaultGroups };
    const parsed = JSON.parse(raw) as Partial<PersistedUIPrefs>;
    return {
      sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
      expandedGroups: Array.isArray(parsed.expandedGroups) ? parsed.expandedGroups : defaultGroups,
    };
  } catch {
    return { sidebarCollapsed: false, expandedGroups: defaultGroups };
  }
}

function saveUIPrefs(prefs: PersistedUIPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_PREF_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export interface AppUIStoreState {
  sidebarCollapsed: boolean;
  expandedGroups: string[];
  mobileSidebarOpen: boolean;
  commandPaletteOpen: boolean;
  recentSearches: string[];
  toggleSidebarCollapsed: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleGroupExpanded: (groupId: string) => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  addRecentSearch: (query: string) => void;
}

const initialPrefs = readUIPrefs();

export const useAppUIStore = create<AppUIStoreState>((set, get) => ({
  sidebarCollapsed: initialPrefs.sidebarCollapsed,
  expandedGroups: initialPrefs.expandedGroups,
  mobileSidebarOpen: false,
  commandPaletteOpen: false,
  recentSearches: ['KA-01', 'SHP-4812', 'Approval Center'],

  toggleSidebarCollapsed: () => {
    const nextCollapsed = !get().sidebarCollapsed;
    saveUIPrefs({ sidebarCollapsed: nextCollapsed, expandedGroups: get().expandedGroups });
    set({ sidebarCollapsed: nextCollapsed });
  },

  setSidebarCollapsed: (collapsed) => {
    saveUIPrefs({ sidebarCollapsed: collapsed, expandedGroups: get().expandedGroups });
    set({ sidebarCollapsed: collapsed });
  },

  toggleGroupExpanded: (groupId) => {
    const current = get().expandedGroups;
    const nextGroups = current.includes(groupId)
      ? current.filter((id) => id !== groupId)
      : [...current, groupId];
    saveUIPrefs({ sidebarCollapsed: get().sidebarCollapsed, expandedGroups: nextGroups });
    set({ expandedGroups: nextGroups });
  },

  setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),

  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

  addRecentSearch: (query) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    set((state) => ({
      recentSearches: [
        trimmed,
        ...state.recentSearches.filter((q) => q.toLowerCase() !== trimmed.toLowerCase()),
      ].slice(0, 5),
    }));
  },
}));
