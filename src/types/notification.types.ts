export type NotificationCategory =
  | 'All'
  | 'Breakdown'
  | 'Delay'
  | 'Check-in'
  | 'Voice Call'
  | 'Workflow'
  | 'Approval'
  | 'Team'
  | 'System';

export interface AppNotificationItem {
  id: string;
  workspaceId: string;
  category: Exclude<NotificationCategory, 'All'>;
  title: string;
  message: string;
  timestampLabel: string;
  read: boolean;
  targetRoute: string;
  severity: 'coral' | 'powder' | 'success' | 'navy';
}
