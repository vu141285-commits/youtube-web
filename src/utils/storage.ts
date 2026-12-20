import type {
  AdBlockConfig,
  AppSettings,
  DownloadTask,
  EqSettings,
  HistoryEntry,
  MediaItem,
  UserPlaylist,
} from '../types/media';
import { DEFAULT_SPONSOR_CATEGORIES, INITIAL_CUSTOM_AD_DOMAINS } from '../data/catalog';

const STORAGE_KEYS = {
  settings: 'ym_pro_settings_v1',
  eq: 'ym_pro_eq_v1',
  adblock: 'ym_pro_adblock_v1',
  playlists: 'ym_pro_playlists_v1',
  liked: 'ym_pro_liked_v1',
  watchLater: 'ym_pro_watch_later_v1',
  history: 'ym_pro_history_v1',
  downloads: 'ym_pro_downloads_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'vi',
  region: 'VN',
  theme: 'dark',
  accentHex: '#FF0033',
  audioOnlyDefault: false,
  stableVolume: true,
  autoplayNext: true,
};

export const DEFAULT_EQ: EqSettings = {
  enabled: true,
  preampDb: 0,
  bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  bassBoostDb: 0,
  virtualizer: 1,
  presetName: 'event_speaker',
  dsp: {
    clarity: 100,
    ambience: 0,
    surround: 10,
    stereoMotion: 100,
    dynamicBoost: 100,
    bassBoost: 0,
  },
};

export const DEFAULT_ADBLOCK: AdBlockConfig = {
  enabled: true,
  blockYouTubeAds: true,
  blockTrackers: true,
  blockVietnameseAbpvn: true,
  blockPopups: true,
  cosmeticCss: true,
  sponsorBlockEnabled: true,
  sponsorCategories: [...DEFAULT_SPONSOR_CATEGORIES],
  customBlockedDomains: [...INITIAL_CUSTOM_AD_DOMAINS],
  totalBlockedCount: 0,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSettings(): AppSettings {
  return { ...DEFAULT_SETTINGS, ...readJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {}) };
}

export function saveSettings(settings: AppSettings): void {
  writeJson(STORAGE_KEYS.settings, settings);
}

export function loadEq(): EqSettings {
  const stored = readJson<Partial<EqSettings>>(STORAGE_KEYS.eq, {});
  const bands = Array.isArray(stored.bands) && stored.bands.length === 10 ? stored.bands : DEFAULT_EQ.bands;
  const dsp = {
    ...DEFAULT_EQ.dsp,
    ...(stored.dsp && typeof stored.dsp === 'object' ? stored.dsp : {}),
  };
  return { ...DEFAULT_EQ, ...stored, bands, dsp };
}

export function saveEq(eq: EqSettings): void {
  writeJson(STORAGE_KEYS.eq, eq);
}

export function loadAdBlock(): AdBlockConfig {
  return { ...DEFAULT_ADBLOCK, ...readJson<Partial<AdBlockConfig>>(STORAGE_KEYS.adblock, {}) };
}

export function saveAdBlock(config: AdBlockConfig): void {
  writeJson(STORAGE_KEYS.adblock, config);
}

export function loadPlaylists(): UserPlaylist[] {
  return readJson<UserPlaylist[]>(STORAGE_KEYS.playlists, [
    {
      id: 'pl-favorites-mix',
      name: 'Nhạc làm việc & thư giãn',
      description: 'Danh sách nhạc tập trung ban đêm được tạo sẵn.',
      items: [],
      createdAt: Date.now() - 86400000,
    },
  ]);
}

export function savePlaylists(playlists: UserPlaylist[]): void {
  writeJson(STORAGE_KEYS.playlists, playlists);
}

export function loadLiked(): MediaItem[] {
  return readJson<MediaItem[]>(STORAGE_KEYS.liked, []);
}

export function saveLiked(items: MediaItem[]): void {
  writeJson(STORAGE_KEYS.liked, items);
}

export function loadWatchLater(): MediaItem[] {
  return readJson<MediaItem[]>(STORAGE_KEYS.watchLater, []);
}

export function saveWatchLater(items: MediaItem[]): void {
  writeJson(STORAGE_KEYS.watchLater, items);
}

export function loadHistory(): HistoryEntry[] {
  return readJson<HistoryEntry[]>(STORAGE_KEYS.history, []);
}

export function saveHistory(entries: HistoryEntry[]): void {
  writeJson(STORAGE_KEYS.history, entries.slice(0, 100));
}

export function loadDownloads(): DownloadTask[] {
  return readJson<DownloadTask[]>(STORAGE_KEYS.downloads, []);
}

export function saveDownloads(tasks: DownloadTask[]): void {
  writeJson(STORAGE_KEYS.downloads, tasks);
}

export function clearAllStoredData(): void {
  try {
    Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // ignore
  }
}
