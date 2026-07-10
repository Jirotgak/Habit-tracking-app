export interface Habit {
  id: string;
  name: string;
  description: string;
  category: 'health' | 'mind' | 'work' | 'social' | 'custom';
  frequency: 'daily' | 'weekly';
  reminderTime: string; // "HH:MM"
  reminderEnabled: boolean;
  createdAt: string; // ISO string
  history: Record<string, boolean>; // date string "YYYY-MM-DD" -> completed boolean
  streak: number;
  bestStreak: number;
}

export interface ReminderLog {
  id: string;
  habitId: string;
  habitName: string;
  time: string;
  triggeredAt: string;
  message: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

export interface ReminderSettings {
  globalEnabled: boolean;
  dailyDigestTime: string; // "HH:MM"
  dailyDigestEnabled: boolean;
  customSound: boolean;
  permissionGranted: boolean;
}
