import { create } from 'zustand';
import { MOCK_NOTIFICATIONS } from '@/data/notifications.mock';
import type { AppNotificationItem } from '@/types/notification.types';

export interface NotificationsStoreState {
  items: AppNotificationItem[];
  markAsRead: (id: string) => void;
  markAllAsRead: (workspaceId: string) => void;
  addNotification: (item: AppNotificationItem) => void;
  resetNotifications: () => void;
  getWorkspaceNotifications: (workspaceId: string) => AppNotificationItem[];
  getUnreadCount: (workspaceId: string) => number;
}

export const useNotificationsStore = create<NotificationsStoreState>((set, get) => ({
  items: [...MOCK_NOTIFICATIONS],

  markAsRead: (id) => {
    set((state) => ({
      items: state.items.map((item) => (item.id === id ? { ...item, read: true } : item)),
    }));
  },

  markAllAsRead: (workspaceId) => {
    set((state) => ({
      items: state.items.map((item) =>
        item.workspaceId === workspaceId ? { ...item, read: true } : item,
      ),
    }));
  },

  addNotification: (item) => {
    set((state) => ({
      items: [item, ...state.items].slice(0, 40),
    }));
  },

  resetNotifications: () => {
    set({ items: MOCK_NOTIFICATIONS.map((item) => ({ ...item })) });
  },

  getWorkspaceNotifications: (workspaceId) =>
    get().items.filter((item) => item.workspaceId === workspaceId),

  getUnreadCount: (workspaceId) =>
    get().items.filter((item) => item.workspaceId === workspaceId && !item.read).length,
}));
