export type VoiceName = 'Kore' | 'Puck' | 'Fenrir' | 'Zephyr' | 'Charon';

export interface VoiceOption {
  id: VoiceName;
  name: string;
  gender: 'Female' | 'Male' | 'Neutral';
  tone: string;
  description: string;
  hindiDescription: string;
  recommendedFor: string[];
  gradient: string;
  accentColor: string;
  sampleAudioUrl: string;
}

export interface DialogueTurn {
  id: string;
  speaker: string;
  text: string;
  style?: string;
}

export interface GenerationHistoryItem {
  id: string;
  timestamp: number;
  text: string;
  voiceName: string;
  audioUrl: string;
  duration: number;
  model: string;
  style: string;
  type: 'single' | 'dialogue';
  dialogueSpeakers?: { name: string; voice: string }[];
  turns?: DialogueTurn[];
}

export interface StylePreset {
  id: string;
  label: string;
  labelHi: string;
  promptDesc: string;
  emoji: string;
  category: 'content' | 'emotion' | 'narrative';
}

export interface SampleScript {
  id: string;
  title: string;
  category: string;
  language: string;
  text: string;
  recommendedVoice: VoiceName;
  styleDesc: string;
}
