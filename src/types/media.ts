export type AppSection =
  | 'discover'
  | 'ytmusic'
  | 'library'
  | 'history'
  | 'downloads'
  | 'adblock'
  | 'settings';

export type DiscoverTab = 'home' | 'trending' | 'recommended' | 'charts';
export type YtMusicTab = 'home' | 'explore' | 'releases' | 'charts';
export type LibraryTab = 'playlists' | 'liked' | 'watchLater' | 'local';
export type ThemeMode = 'dark' | 'light' | 'amoled';
export type LoopMode = 'none' | 'all' | 'one';
export type UiLanguage = 'vi' | 'en';
export type ContentRegion = 'VN' | 'US' | 'JP' | 'KR' | 'GB';

export interface MediaItem {
  id: string;
  title: string;
  channel: string;
  channelId?: string;
  durationSec: number;
  durationLabel: string;
  viewsLabel: string;
  publishedLabel: string;
  thumbnail: string;
  category: string;
  source: 'youtube' | 'local' | 'catalog';
  isLive?: boolean;
  isMusic?: boolean;
  localUrl?: string;
  mimeType?: string;
  fileSize?: number;
}

export interface SponsorSegment {
  UUID?: string;
  startTime: number;
  endTime: number;
  category: string;
  videoDuration: number;
}

export interface UserPlaylist {
  id: string;
  name: string;
  description: string;
  items: MediaItem[];
  createdAt: number;
}

export interface HistoryEntry {
  item: MediaItem;
  playedAt: number;
  playCount: number;
}

export type DownloadStatus = 'queued' | 'ready' | 'paused' | 'completed' | 'error';

export interface DownloadTask {
  id: string;
  item: MediaItem;
  mode: 'audio' | 'video';
  format: 'm4a' | 'mp3' | 'opus' | 'mp4' | 'webm';
  quality: string;
  estimatedSizeLabel: string;
  progress: number;
  status: DownloadStatus;
  createdAt: number;
  note?: string;
}

export interface DspSettings {
  clarity: number;       // 0-100%: Treble / Clarity (6kHz)
  ambience: number;      // 0-100%: Echo / Ambience
  surround: number;      // 0-100%: 3D Surround (Extrastereo)
  stereoMotion: number;  // 0-100%: 3D Left-Right Pulsator
  dynamicBoost: number;  // 0-100%: Compressor / Dynamic Boost
  bassBoost: number;     // 0-100%: Sub-Bass (80Hz)
}

export interface EqSettings {
  enabled: boolean;
  preampDb: number;
  bands: number[]; // 10 bands: 31, 62, 125, 250, 500, 1k, 2k, 4k, 8k, 16k
  bassBoostDb: number;
  virtualizer: number; // 0.5 to 2.0
  presetName: string;
  dsp: DspSettings;
}

export interface AdBlockConfig {
  enabled: boolean;
  blockYouTubeAds: boolean;
  blockTrackers: boolean;
  blockVietnameseAbpvn: boolean;
  blockPopups: boolean;
  cosmeticCss: boolean;
  sponsorBlockEnabled: boolean;
  sponsorCategories: string[];
  customBlockedDomains: string[];
  totalBlockedCount: number;
}

export interface AppSettings {
  language: UiLanguage;
  region: ContentRegion;
  theme: ThemeMode;
  accentHex: string;
  audioOnlyDefault: boolean;
  stableVolume: boolean;
  autoplayNext: boolean;
}
