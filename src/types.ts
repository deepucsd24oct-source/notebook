export type PaletteColor =
  | '#FFFFFF'
  | '#EAF9E7'
  | '#C0E6BA'
  | '#4CA771'
  | '#013237'
  | '#06141B'
  | '#11212D'
  | '#253745'
  | '#4A5C6A'
  | '#9BA8AB'
  | '#CCD0CF';

export type NoteType = 'text' | 'checklist' | 'voice' | 'drawing' | 'image' | 'journal' | 'scan';

export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';

export type RepeatType = 'none' | 'daily' | 'weekly' | 'monthly';

export type ExpenseCategory =
  | 'Food'
  | 'Shopping'
  | 'Travel'
  | 'Education'
  | 'Bills'
  | 'Entertainment'
  | 'Health'
  | 'Other';

export type PaymentMethod = 'Cash' | 'Card' | 'UPI' | 'Bank Transfer' | 'Other';

export type HabitFrequency = 'daily' | 'weekdays' | 'weekly';

export type TemplateCategory =
  | 'Personal'
  | 'Education'
  | 'Professional'
  | 'Finance'
  | 'Lifestyle';

export type InboxItemType =
  | 'text'
  | 'link'
  | 'image'
  | 'voice'
  | 'document'
  | 'screenshot'
  | 'thought'
  | 'idea';

export type ActivityType =
  | 'note'
  | 'task'
  | 'photo'
  | 'voice'
  | 'reminder'
  | 'journal'
  | 'expense'
  | 'habit'
  | 'drawing';

export interface AttachmentMeta {
  id: string;
  name: string;
  type: 'image' | 'audio' | 'document' | 'drawing' | 'scan' | 'link';
  mimeType?: string;
  url?: string;
  mediaKey?: string;
  ocrText?: string;
  durationSec?: number;
  createdAt: string;
}

export interface NoteVersion {
  id: string;
  noteId: string;
  title: string;
  content: string;
  savedAt: string;
}

export interface Note {
  id: string;
  ownerId: string;
  title: string;
  content: string;
  plainText: string;
  noteType: NoteType;
  color: PaletteColor;
  folder: string;
  labels: string[];
  pinned: boolean;
  archived: boolean;
  deleted: boolean;
  deletedAt?: string;
  isPrivate: boolean;
  locationName?: string;
  locationLat?: number;
  locationLng?: number;
  arrivalReminder?: boolean;
  attachments: AttachmentMeta[];
  attachmentsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  ownerId: string;
  noteId?: string;
  title: string;
  description?: string;
  priority: PriorityLevel;
  dueDate?: string;
  reminderTime?: string;
  completed: boolean;
  orderIndex: number;
  labels: string[];
  subtasks: Subtask[];
  subtasksCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  ownerId: string;
  noteId?: string;
  title: string;
  reminderDate: string;
  reminderTime: string;
  repeatType: RepeatType;
  status: 'pending' | 'completed';
  createdAt: string;
  updatedAt: string;
}

export interface InboxItem {
  id: string;
  ownerId: string;
  content: string;
  itemType: InboxItemType;
  suggestedCategory: string;
  suggestedTags: string[];
  linkUrl?: string;
  mediaKey?: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  ownerId: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  date: string;
  description?: string;
  receiptMediaKey?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Habit {
  id: string;
  ownerId: string;
  title: string;
  frequency: HabitFrequency;
  reminderTime?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HabitRecord {
  id: string;
  ownerId: string;
  habitId: string;
  date: string;
  completed: boolean;
  updatedAt: string;
}

export interface ActivityItem {
  id: string;
  ownerId: string;
  activityType: ActivityType;
  referenceId: string;
  title: string;
  timestamp: string;
}

export interface TemplateItem {
  id: string;
  ownerId?: string;
  title: string;
  category: TemplateCategory;
  description: string;
  content: string;
  isCustom?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ClipItem {
  id: string;
  ownerId: string;
  title?: string;
  content: string;
  clipType: 'text' | 'link' | 'snippet';
  labels: string[];
  createdAt: string;
}

export type WidgetId =
  | 'clock'
  | 'reminder'
  | 'todayTasks'
  | 'quickNote'
  | 'recentNotes'
  | 'quickActions'
  | 'habitTracker'
  | 'expenseSummary'
  | 'calendar';

export type WidgetSize = 'small' | 'medium' | 'large';

export interface WidgetConfig {
  id: WidgetId;
  pinnedToHome: boolean;
  size: WidgetSize;
  style: 'dark' | 'light';
}

export interface DashboardSections {
  quickCapture: boolean;
  recentNotes: boolean;
  upcomingReminders: boolean;
  pendingTasks: boolean;
  quickWidgets: boolean;
  allNotes: boolean;
}

export interface UserPrefs {
  name: string;
  email?: string;
  photoUrl?: string;
  theme: 'dark' | 'light';
  viewMode: 'grid' | 'list';
  monthlyBudget: number;
  currencySymbol: string;
  retentionDays: number;
  pinEnabled: boolean;
  pinHash?: string;
  biometricEnabled: boolean;
  reminderSound?: boolean;
  quickNoteId?: string;
  dashboardSections: DashboardSections;
  widgets: WidgetConfig[];
}

export type MainTab = 'home' | 'notes' | 'tasks' | 'reminders' | 'more';

export type MoreSection =
  | 'hub'
  | 'calendar'
  | 'expenses'
  | 'templates'
  | 'voice'
  | 'scanner'
  | 'drawing'
  | 'clipboard'
  | 'widgets'
  | 'archive'
  | 'trash'
  | 'search'
  | 'settings';
