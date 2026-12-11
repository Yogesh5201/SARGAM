export type TrackType = 'audio' | 'midi' | 'bus' | 'aux' | 'master';

export interface Clip {
  id: string;
  trackId: string;
  source: string; // URL for now, could be File or Object URL
  name: string;
  startTime: number; // in seconds
  duration: number; // in seconds (the visible duration on the timeline)
  offset: number; // in seconds (offset into the source audio file)
  volume: number; // 0.0 to 1.0+ (Clip Gain)
  fadeIn: number; // in seconds
  fadeOut: number; // in seconds
  
  isMidi?: boolean;
  notes?: MidiNote[];
  
  // Phase 7: Takes and Comping
  takes?: VocalTake[]; // Array of takes
  activeTakeId?: string; // If set, this take is the primary source
  compRegions?: CompRegion[]; // If set, defines how takes are comped together
}

export interface CompRegion {
  id: string;
  startTime: number; // relative to clip
  duration: number; // relative to clip
  takeId: string;
}

export interface VocalTake {
  id: string;
  source: string; // The raw audio asset
  name: string;
  detectedNotes?: DetectedNote[];
}

export interface DetectedNote {
  start: number; // seconds
  end: number; // seconds
  pitch: number; // Hz or MIDI pitch depending on how we render
  confidence: number; // 0 to 1
  targetPitch?: number; // the snapped pitch for correction
  deviation?: number; // cents
}

export interface MidiNote {
  id: string;
  pitch: number; // MIDI note number (0-127)
  velocity: number; // (0-127)
  startTick: number; // offset from start of clip in ticks
  durationTicks: number; // duration in ticks
  channel?: number;
}

export interface SingingGenerationJob {
  id: string;
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  provider: string;
  outputAudioUrl?: string;
  error?: string;
}

export interface VoiceModel {
  id: string;
  name: string;
  language: string;
  genderLabel: string;
  style: string;
  capabilities: string[];
  provider: string;
}

export interface AutoTuneSettings {
  enabled: boolean;
  key: string;
  scale: string;
  mode: 'Natural' | 'Classic' | 'Hard';
  retuneSpeed: number; // 0-100
  humanize: number; // 0-100
  correctionStrength: number; // 0-100
}

export interface EQBand {
  type: 'highpass' | 'lowpass' | 'peaking' | 'lowshelf' | 'highshelf';
  frequency: number;
  gain: number;
  Q: number;
}

export interface EQEffect {
  id: string;
  type: 'eq';
  enabled: boolean;
  bands: EQBand[];
}

export interface CompressorEffect {
  id: string;
  type: 'compressor';
  enabled: boolean;
  threshold: number; // -100 to 0 dB
  ratio: number; // 1 to 20
  attack: number; // seconds
  release: number; // seconds
  makeupGain: number; // dB
}

export interface ReverbEffect {
  id: string;
  type: 'reverb';
  enabled: boolean;
  roomSize: number; // 0 to 1
  damping: number; // 0 to 1
  wet: number; // 0 to 1
  dry: number; // 0 to 1
}

export interface DelayEffect {
  id: string;
  type: 'delay';
  enabled: boolean;
  time: number; // seconds
  feedback: number; // 0 to 1
  wet: number; // 0 to 1
  dry: number; // 0 to 1
}

export type Effect = EQEffect | CompressorEffect | ReverbEffect | DelayEffect;

export interface Track {
    routingDestId?: string;
    sends?: TrackSend[];
    automationLanes?: AutomationLane[];
  id: string;
  name: string;
  type: TrackType;
  volume: number;
  pan: number;
  muted: boolean;
  solo: boolean;
  armed: boolean;
  autoTune?: AutoTuneSettings;
  effects: Effect[];
  clips: Clip[];
  stemGroupId?: string;
  instrument?: 'piano' | 'synth' | 'bass' | 'pad';
  
  // Phase 7: Vocal Track Links
  lyricsId?: string; // Reference to a lyric section
  melodyTrackId?: string; // Reference to the target MIDI track
}

export interface ProjectMetadata {
  tempo: number;
  key?: string;
  scale?: string;
}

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

export interface StemGroup {
  id: string;
  sourceAssetId: string;
  provider: string;
  createdAt: string;
  stems: string[]; // track ids
}

export interface Project {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  tracks: Track[];
  
  // Phase 6 - Musical settings
  bpm: number;
  timeSignature: [number, number]; // e.g. [4, 4]
  ppq: number; // pulses per quarter note, usually 96 or 480
  
  // Phase 4 - AI Metadata
  aiMetadata?: SongConcept;
  lyrics?: Lyrics;
  structure?: SongStructure;
  generationHistory?: GenerationJob[];

  // Phase 22 - Infrastructure
  snapshots?: ProjectSnapshot[];
  activityLog?: ActivityEvent[];
  
  // Phase 5 - Stems
  stemGroups?: StemGroup[];
  
  // Phase 8 - Snapshots
  snapshots?: ProjectSnapshot[];
  
  metadata: ProjectMetadata;
}

export interface TimelineState {
  playheadTime: number;
  zoom: number;
  scrollX: number;
  isPlaying: boolean;
}
// Phase 8: Song Intelligence
export interface ProjectSnapshot {
  id: string;
  name: string;
  timestamp: number;
  tracks: Track[]; // Deep copy of tracks at this moment
}

export interface TrackAnalysis {
  id: string; // trackId
  name: string;
  role: 'Lead Vocal' | 'Backing Vocal' | 'Drums' | 'Bass' | 'Harmony' | 'Melody' | 'Pad' | 'Keys' | 'Guitar' | 'FX' | 'Other';
  rmsDb: number;
  peakDb: number;
  dynamicRangeDb: number;
  spectralCentroidHz?: number;
  midiNoteDensity?: number; // notes per second
}

export interface SongAnalysis {
  tempo: number;
  durationSeconds: number;
  tracks: TrackAnalysis[];
  energyCurve: number[]; // Array of 0-100 values mapping to timeline chunks
  masterPeakDb: number;
  masterRmsDb: number;
}

export interface ProductionSuggestion {
  id: string;
  targetTrackId?: string;
  targetTrackName?: string;
  parameter: 'volume' | 'pan' | 'eq_highpass' | 'eq_lowshelf' | 'eq_highshelf' | 'compression_ratio' | 'reverb_wet' | 'mute';
  suggestedValue: number | boolean | string;
  currentValue?: number | boolean | string;
  reason: string;
  confidence: 'High' | 'Medium' | 'Low';
  applied?: boolean;
}

export interface ProductionPlan {
  actions?: ProducerAction[];
  confidence?: number;
  explanation?: string;
  observations: string[];
  suggestions: ProductionSuggestion[];
}

// Phase 9: Song Generation
export interface InstrumentPlan {
  role: 'Drums' | 'Bass' | 'Piano' | 'Pad' | 'Lead Synth' | 'Strings' | 'FX';
  intensity: 'Low' | 'Medium' | 'High';
}

export interface SongSpecification {
  title: string;
  genre: string;
  mood: string;
  tempo: number;
  key: string;
  scale: string;
  duration: number; // in seconds
  instrumentation: InstrumentPlan[];
  vocalStyle: string;
}

export interface AudioAsset {
  id: string;
  duration: number;
  sampleRate: number;
  channels: number;
  format: string;
  source: string; // URL
  provider: string;
  generationJobId: string;
}

export interface SongVersion {
  id: string;
  parentId?: string;
  prompt: string;
  specification: SongSpecification;
  generatedAssets: AudioAsset[];
  createdAt: number;
}

// Phase 10: Advanced Generative Audio Engine
export interface ProviderCapabilities {
  supportsFullSong: boolean;
  supportsInstrumental: boolean;
  supportsVocals: boolean;
  supportsStems: boolean;
  supportsExtension: boolean;
  supportsContinuation: boolean;
  supportsRemix: boolean;
  supportsInpainting: boolean;
  supportsSeed: boolean;
  supportsDuration: boolean;
}

export interface GenerationRequest {
  prompt: string;
  specification?: SongSpecification;
  lyrics?: Lyrics;
  seed?: number;
  duration?: number;
  isInstrumental?: boolean;
}

export interface GenerationResult {
  generationId: string;
  status: 'queued' | 'generating' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  duration: number;
  audioAssets: AudioAsset[];
  stemAssets: AudioAsset[];
  metadata: any;
  provider: string;
  seed?: number;
}

// Phase 11: AI Vocal Identity
export interface SingingProviderCapabilities {
  supportsSinging: boolean;
  supportsLyrics: boolean;
  supportsMelody: boolean;
  supportsHarmony: boolean;
  supportsBackingVocals: boolean;
  supportsVocalTransformation: boolean;
  supportsVoiceSelection: boolean;
  supportsEmotionControl: boolean;
}

export interface VocalProfile {
  id: string;
  name: string;
  range: 'Low' | 'Medium' | 'High';
  timbre: string;
  tone: string;
  delivery: string;
  emotion: string;
  language: string;
  provider: string;
  providerVoiceId: string;
  consentStatus: boolean;
  consentTimestamp?: number;
  createdAt: number;
}

export interface VocalAsset {
  id: string;
  type: 'Lead' | 'Double' | 'Harmony' | 'Backing';
  profileId: string;
  generationId: string;
  audioAssetId: string;
  melodyId?: string;
  lyricId?: string;
  language: string;
  duration: number;
  createdAt: number;
}

export interface VocalDirectionParams {
  emotion: string;
  intensity: number;
  delivery: string;
}

// Phase 12: AI Music Producer
export interface SongSection {
  id: string;
  type: 'Intro' | 'Verse' | 'Pre-Chorus' | 'Chorus' | 'Bridge' | 'Outro' | 'Unknown';
  start: number;
  end: number;
  energy: number;
}

export interface MaskingIssue {
  trackA: string;
  trackB: string;
  severity: 'low' | 'medium' | 'high';
  description: string;
}

export interface ProducerAction {
  type: 'change_gain' | 'change_pan' | 'mute_track' | 'add_harmony' | 'add_double';
  trackId: string;
  value?: number;
  reason: string;
}

export interface ProducerContext {
  tempo: number;
  key: string;
  duration: number;
  sections: SongSection[];
  energyCurve: number[];
  maskingIssues: MaskingIssue[];
  tracks: { id: string, name: string, role: string, volume: number, pan: number, isMuted: boolean }[];
  userPrompt: string;
}

// Phase 13: Mixing & Mastering
export interface TrackSend {
  destinationId: string;
  level: number;
  preFader: boolean;
  enabled: boolean;
}

export interface AutomationPoint {
  time: number;
  value: number;
}

export interface AutomationLane {
  id: string;
  targetParameter: 'volume' | 'pan' | 'send';
  targetSendId?: string; // If targeting a send
  points: AutomationPoint[];
}

// Phase 14: AI Songmaker
export interface LyricSection {
  id: string;
  type: 'Intro' | 'Verse' | 'Pre-Chorus' | 'Chorus' | 'Bridge' | 'Outro';
  text: string;
  isLocked: boolean;
}

export interface SongBrief {
  genre: string;
  mood: string;
  tempo: number;
  key: string;
  language: string;
  vocalDirection: string;
}

export type GenerationJobState = 'idle' | 'running' | 'success' | 'failed';

export interface GenerationOrchestratorState {
  briefState: GenerationJobState;
  lyricsState: GenerationJobState;
  audioState: GenerationJobState;
  error?: string;
}

// Phase 15: Precision Generation
export type GenerationScope = 'song' | 'section' | 'bars' | 'track' | 'clip' | 'phrase';

export interface GenerationRegion {
  scope: GenerationScope;
  startTime: number;
  endTime: number;
  sectionId?: string;
  trackIds?: string[];
}

export interface PreservationMask {
  vocals: 'LOCKED' | 'REGENERATE';
  drums: 'LOCKED' | 'REGENERATE';
  bass: 'LOCKED' | 'REGENERATE';
  chords: 'LOCKED' | 'REGENERATE';
  melody: 'LOCKED' | 'REGENERATE';
  lyrics: 'LOCKED' | 'REGENERATE';
}

export interface InpaintingRequest {
  region: GenerationRegion;
  mask: PreservationMask;
  prompt: string;
  styleStrength?: number;
}

// Phase 16: Vocal Studio
export interface PitchDataPoint {
  time: number;
  frequency: number;
  correctedFrequency: number;
}

export interface VocalTake {
  id: string;
  name: string;
  bufferId: string;
  startTime: number;
  duration: number;
  pitchData: PitchDataPoint[];
}

export interface VocalProcessingState {
  tuneAmount: number;
  tuneSpeed: number;
  humanize: number;
  noiseReduction: number;
  deEsser: number;
  compression: string;
  reverb: number;
  delay: number;
}

export interface VocalTrack extends Track {
  takes: VocalTake[];
  activeCompId: string | null;
  vocalProcessing: VocalProcessingState;
}

// Phase 17: AI Arrangement Engine
export type MusicalRole = 'Lead' | 'Harmony' | 'Bass' | 'Rhythm' | 'Percussion' | 'Pad' | 'Texture' | 'Transition' | 'Vocals';
export type SectionType = 'Intro' | 'Verse' | 'PreChorus' | 'Chorus' | 'Bridge' | 'Outro' | 'Instrumental';

export interface SongSectionMarker {
  id: string;
  type: SectionType;
  startTime: number;
  endTime: number;
}

export interface ArrangementAction {
  type: 'add_track' | 'remove_clips' | 'add_transition';
  sectionId: string;
  role?: MusicalRole;
  description: string;
}

export interface ArrangementPlan {
  summary: string;
  actions: ArrangementAction[];
  warnings: string[];
}

// Phase 18: Advanced AI Music Generation Engine
export interface SongBlueprint {
  genre: string;
  mood: string;
  theme: string;
  bpm: number;
  key: string;
  structure: string[];
  instrumentation: string[];
  energyCurve: string;
  productionNotes: string;
}

export type JobStatus = 'Preparing' | 'Submitting' | 'Generating' | 'Downloading' | 'Validating' | 'Complete' | 'Failed';

export interface GenerationJob {
  id: string;
  projectId: string;
  type: 'FullSong' | 'Section' | 'Continuation' | 'Remix';
  provider: string;
  inputBlueprint: SongBlueprint;
  status: JobStatus;
  progress: number;
  resultProject?: Project;
  error?: string;
}

// Phase 20: Advanced AI Mixing & Mastering
export type MasteringTarget = 'Streaming' | 'Balanced' | 'Loud' | 'Dynamic';

export interface MixAnalysisReport {
  lufs: number;
  truePeak: number;
  dynamicRange: number;
  stereoWidth: number;
  warnings: string[];
}

export interface MixSuggestion {
  trackId: string;
  parameter: 'volume' | 'pan' | 'eq_high' | 'eq_mid' | 'eq_low' | 'compression';
  adjustmentValue: number;
  reason: string;
}

// Phase 21: Audio Intelligence & Smart Assistance
export interface ProjectHealthReport {
  missingAssets: string[];
  emptyTracks: string[];
  overlappingClips: string[];
  clippingNodes: string[];
}

export interface SongAnalysisReport {
  estimatedBpm: number;
  estimatedKey: string;
  totalDuration: number;
  overallEnergy: number; // 0-100
  smartWarnings: string[];
}

// Phase 22: Collaboration & Project Infrastructure
export interface ProjectSnapshot {
  id: string;
  name: string;
  timestamp: number;
  projectState: any; // The full serialized project
}

export interface ActivityEvent {
  id: string;
  type: 'Generated' | 'Edited' | 'Exported' | 'Snapshotted';
  timestamp: number;
  description: string;
}

// Phase 23: Performance, Optimization & Scaling
export interface SystemMetrics {
  cpuUsage: number;
  memoryUsageMb: number;
  activeWorkers: number;
}
