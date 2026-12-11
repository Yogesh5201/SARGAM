export interface SongConcept {
  title: string;
  genre: string;
  mood: string;
  theme: string;
  language: string;
  tempo: number;
  key: string;
  vocalStyle: string;
  instrumentation: string;
}

export interface LyricSection {
  type: string;
  text: string;
  order: number;
}

export interface Lyrics {
  sections: LyricSection[];
}

export interface SongSection {
  id: string;
  type: string;
  startTime: number;
  estimatedDuration: number;
  energy: string;
  notes: string;
}

export interface SongStructure {
  sections: SongSection[];
}

export interface GenerationJob {
  id: string;
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  provider: string;
  createdAt: string;
  outputs: string[];
  error?: string;
}

export interface StemSeparationJob {
  id: string;
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  provider: string;
  inputAsset: string;
  outputs: Record<string, string>;
  createdAt: string;
  error?: string;
}
