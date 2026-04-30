export interface UserProfile {
  displayName: string;
  voicePreference: string;
  isAudioEnabled?: boolean;
  createdAt: Date;
}

export interface Struggle {
  id?: string;
  userId: string;
  content: string;
  aiResponse: string;
  voicePersona: string;
  createdAt: Date;
}

export interface Goal {
  id?: string;
  userId: string;
  title: string;
  category: string;
  isCompleted: boolean;
  createdAt: Date;
}

export interface JournalEntry {
  id?: string;
  userId: string;
  content: string;
  createdAt: Date;
}

export interface Affirmation {
  id?: string;
  userId: string;
  content: string;
  isCustom: boolean;
  createdAt: Date;
}
