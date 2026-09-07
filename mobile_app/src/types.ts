export interface User {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  userType: 'internal_user' | 'admin';
  designation?: string;
  contactNo?: string;
  databaseMasterId?: string;
  version?: string;
  organization?: string;
  tokenExpiresAt?: string;
}

export interface NetworkLog {
  id: string;
  timestamp: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  endpoint: string;
  status: number;
  durationMs: number;
  requestHeaders: Record<string, string>;
  requestBody?: any;
  responseBody?: any;
}

export interface SecureStorageItem {
  key: string;
  value: string;
  updatedAt: string;
}

export type MobileTab = 'chat' | 'sql' | 'documents' | 'profile';
export type DeviceType = 'iphone' | 'android' | 'tablet' | 'frameless';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  timestamp: string;
  attachmentName?: string;
  isLiked?: boolean | null;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  dateGroup: 'Today' | 'Yesterday' | 'Previous 7 Days' | 'Older';
  messages: ChatMessage[];
  isPinned?: boolean;
  lastMessageSnippet?: string;
}

export interface SqlResultPayload {
  summary: string;
  sql: string;
  executionTime?: string;
  rowCount?: number;
  data?: Array<{
    district: string;
    revenue: number;
    orders: number;
    share: string;
    [key: string]: any;
  }>;
  columns?: string[];
}

export interface SqlMessage {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sqlResult?: SqlResultPayload;
  selectedView?: 'chart' | 'table' | 'sql';
  chartType?: 'bar' | 'donut';
  isLiked?: boolean | null;
  error?: string;
  isLoading?: boolean;
  loadingStage?: string;
}

export interface SqlSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  dateGroup: 'Today' | 'Yesterday' | 'Previous 7 Days' | 'Older';
  messages: SqlMessage[];
  isPinned?: boolean;
  lastMessageSnippet?: string;
}

export interface DocumentItem {
  id: string;
  name: string;
  size: string;
  bytes?: number;
  type: 'pdf' | 'docx' | 'xlsx' | 'txt';
  uploadedAt: string;
  status: 'ready' | 'processing' | 'failed' | 'indexed' | 'uploading';
  progress?: number;
  chunksCount?: number;
  category?: string;
  description?: string;
  previewSnippet?: string;
  error?: string;
}

export type ThemeModeType = 'system' | 'light' | 'dark';

export type AccentColorKey = 'default' | 'blue' | 'purple' | 'emerald' | 'orange';

export interface AccentColorConfig {
  key: AccentColorKey;
  name: string;
  color: string;
  gradientStart: string;
  gradientEnd: string;
  lightContainer: string;
  darkContainer: string;
  textClass: string;
  borderClass: string;
  bgClass: string;
}

export const ACCENT_COLORS: Record<AccentColorKey, AccentColorConfig> = {
  default: {
    key: 'default',
    name: 'n-Talk Amber',
    color: '#DE7F31',
    gradientStart: '#FBBF24',
    gradientEnd: '#DE7F31',
    lightContainer: '#FFF7ED',
    darkContainer: 'rgba(222, 127, 49, 0.15)',
    textClass: 'text-amber-600',
    borderClass: 'border-amber-500',
    bgClass: 'bg-amber-600',
  },
  blue: {
    key: 'blue',
    name: 'Ocean Blue',
    color: '#2563EB',
    gradientStart: '#60A5FA',
    gradientEnd: '#2563EB',
    lightContainer: '#EFF6FF',
    darkContainer: 'rgba(37, 99, 235, 0.15)',
    textClass: 'text-blue-600',
    borderClass: 'border-blue-500',
    bgClass: 'bg-blue-600',
  },
  purple: {
    key: 'purple',
    name: 'Royal Purple',
    color: '#7C3AED',
    gradientStart: '#A78BFA',
    gradientEnd: '#7C3AED',
    lightContainer: '#F5F3FF',
    darkContainer: 'rgba(124, 58, 237, 0.15)',
    textClass: 'text-purple-600',
    borderClass: 'border-purple-500',
    bgClass: 'bg-purple-600',
  },
  emerald: {
    key: 'emerald',
    name: 'Forest Emerald',
    color: '#059669',
    gradientStart: '#34D399',
    gradientEnd: '#059669',
    lightContainer: '#ECFDF5',
    darkContainer: 'rgba(5, 150, 105, 0.15)',
    textClass: 'text-emerald-600',
    borderClass: 'border-emerald-500',
    bgClass: 'bg-emerald-600',
  },
  orange: {
    key: 'orange',
    name: 'Sunset Orange',
    color: '#EA580C',
    gradientStart: '#FB923C',
    gradientEnd: '#EA580C',
    lightContainer: '#FFF7ED',
    darkContainer: 'rgba(234, 88, 12, 0.15)',
    textClass: 'text-orange-600',
    borderClass: 'border-orange-500',
    bgClass: 'bg-orange-600',
  },
};
