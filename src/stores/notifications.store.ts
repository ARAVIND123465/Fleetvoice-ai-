import { create } from 'zustand';
import { MOCK_NOTIFICATIONS } from '@/data/notifications.mock';
import type { AppNotificationItem } from '@/types/notification.types';

export interface NotificationsStoreState {
  items: AppNotificationItem[];
  markAsRead: (id: string) => void;
  markAllAsRead: (workspaceId: string) => void;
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

  getWorkspaceNotifications: (workspaceId) =>
    get().items.filter((item) => item.workspaceId === workspaceId),

  getUnreadCount: (workspaceId) =>
    get().items.filter((item) => item.workspaceId === workspaceId && !item.read).length,
}));
