export type AppNavIconKey =
  | 'layout-dashboard'
  | 'bot'
  | 'phone-call'
  | 'message-square'
  | 'truck'
  | 'users'
  | 'package'
  | 'route'
  | 'building-2'
  | 'map-pin'
  | 'alert-triangle'
  | 'workflow'
  | 'book-open'
  | 'shield-check'
  | 'bar-chart-3'
  | 'trending-up'
  | 'plug'
  | 'user-cog'
  | 'credit-card'
  | 'file-text'
  | 'settings';

export interface AppNavItemConfig {
  id: string;
  label: string;
  to: string;
  icon: AppNavIconKey;
  description: string;
}

export interface AppNavGroupConfig {
  id:
    | 'overview'
    | 'voice-intelligence'
    | 'logistics-operations'
    | 'ai-automation'
    | 'intelligence'
    | 'workspace';
  label: string;
  items: ReadonlyArray<AppNavItemConfig>;
}
