import type { DspSettings, LoopMode, MediaItem, SponsorSegment } from '../types/media';

export const EQ_BAND_LABELS = ['31', '62', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'] as const;
export const EQ_BAND_FREQS = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;

export interface EqPreset {
  id: string;
  labelVi: string;
  labelEn: string;
  bands: number[];
}

export const EQ_PRESETS: EqPreset[] = [
  { id: 'flat', labelVi: 'Phẳng', labelEn: 'Flat', bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'bass', labelVi: 'Bass', labelEn: 'Bass', bands: [6, 5, 3, 1, 0, 0, 0, 0, 0, 0] },
  { id: 'treble', labelVi: 'Treble', labelEn: 'Treble', bands: [0, 0, 0, 0, 0, 0, 1, 3, 5, 6] },
  { id: 'voice', labelVi: 'Giọng', labelEn: 'Voice', bands: [-4, -3, -1, 1, 3, 4, 3, 1, 0, -1] },
  { id: 'jazz', labelVi: 'Jazz', labelEn: 'Jazz', bands: [4, 3, 1, 2, -2, -2, 0, 1, 3, 4] },
  { id: 'rock', labelVi: 'Rock', labelEn: 'Rock', bands: [5, 4, 3, 1, -1, -1, 1, 3, 4, 5] },
  { id: 'pop', labelVi: 'Pop', labelEn: 'Pop', bands: [-1, 2, 4, 4, 1, -1, -2, -2, 1, 2] },
  { id: 'classical', labelVi: 'Cổ điển', labelEn: 'Classical', bands: [5, 4, 3, 2, -1, -1, 0, 2, 3, 4] },
  { id: 'electronic', labelVi: 'Điện tử', labelEn: 'Electronic', bands: [4, 3, 1, 0, -2, 2, 1, 2, 3, 4] },
];

export interface DspPreset {
  id: string;
  labelVi: string;
  labelEn: string;
  shortLabelVi: string;
  shortLabelEn: string;
  values: DspSettings;
}

export const DSP_PRESETS: DspPreset[] = [
  {
    id: 'event_speaker',
    labelVi: 'Test Loa Sự Kiện (Mặc định)',
    labelEn: 'Event Speaker Test (Default)',
    shortLabelVi: 'Test Loa Sự Kiện',
    shortLabelEn: 'Event Speaker',
    values: {
      clarity: 100,
      ambience: 0,
      surround: 10,
      stereoMotion: 100,
      dynamicBoost: 100,
      bassBoost: 0,
    },
  },
  {
    id: 'super_bass',
    labelVi: 'Siêu Trầm Bass Boost',
    labelEn: 'Super Bass Boost',
    shortLabelVi: 'Siêu Trầm',
    shortLabelEn: 'Super Bass',
    values: {
      clarity: 35,
      ambience: 10,
      surround: 25,
      stereoMotion: 0,
      dynamicBoost: 70,
      bassBoost: 100,
    },
  },
  {
    id: 'bolero_vocal',
    labelVi: 'Bolero / Vocal Trong Trẻo',
    labelEn: 'Bolero / Clear Vocal',
    shortLabelVi: 'Bolero / Vocal',
    shortLabelEn: 'Clear Vocal',
    values: {
      clarity: 80,
      ambience: 35,
      surround: 20,
      stereoMotion: 0,
      dynamicBoost: 45,
      bassBoost: 20,
    },
  },
  {
    id: 'stage_3d',
    labelVi: 'Sân Khấu Vòm 3D Rộng',
    labelEn: 'Wide 3D Stage',
    shortLabelVi: 'Vòm 3D Rộng',
    shortLabelEn: '3D Stage',
    values: {
      clarity: 60,
      ambience: 50,
      surround: 100,
      stereoMotion: 80,
      dynamicBoost: 55,
      bassBoost: 30,
    },
  },
  {
    id: 'flat',
    labelVi: 'Mặc định phẳng (Flat 0%)',
    labelEn: 'Flat Default (0%)',
    shortLabelVi: 'Phẳng 0%',
    shortLabelEn: 'Flat 0%',
    values: {
      clarity: 0,
      ambience: 0,
      surround: 0,
      stereoMotion: 0,
      dynamicBoost: 0,
      bassBoost: 0,
    },
  },
];

export interface DspChannelDef {
  key: keyof DspSettings;
  labelVi: string;
  labelEn: string;
}

export const DSP_CHANNELS: DspChannelDef[] = [
  {
    key: 'clarity',
    labelVi: 'Clarity — Độ trong / Treble (6kHz):',
    labelEn: 'Clarity — Crisp / Treble (6kHz):',
  },
  {
    key: 'ambience',
    labelVi: 'Ambience — Độ vang không gian (Echo):',
    labelEn: 'Ambience — Space Reverb (Echo):',
  },
  {
    key: 'surround',
    labelVi: 'Surround Sound — Âm thanh vòm 3D (Extrastereo):',
    labelEn: 'Surround Sound — 3D Width (Extrastereo):',
  },
  {
    key: 'stereoMotion',
    labelVi: 'Stereo Motion — Chạy trái-phải 3D (Pulsator):',
    labelEn: 'Stereo Motion — 3D L/R Sweep (Pulsator):',
  },
  {
    key: 'dynamicBoost',
    labelVi: 'Dynamic Boost — Nén / Tăng độ động (Compressor):',
    labelEn: 'Dynamic Boost — Punch / Leveler (Compressor):',
  },
  {
    key: 'bassBoost',
    labelVi: 'Bass Boost — Tăng dải trầm Sub-Bass (80Hz):',
    labelEn: 'Bass Boost — Sub-Bass Punch (80Hz):',
  },
];

export function matchDspPresetId(dsp: DspSettings): string {
  const keys: Array<keyof DspSettings> = [
    'clarity',
    'ambience',
    'surround',
    'stereoMotion',
    'dynamicBoost',
    'bassBoost',
  ];
  const matched = DSP_PRESETS.find((preset) =>
    keys.every((k) => Math.abs((preset.values[k] ?? 0) - (dsp[k] ?? 0)) < 1)
  );
  return matched ? matched.id : 'custom';
}

export const ACCENT_PRESETS = [
  { hex: '#E8732A', name: 'Cam YMusic' },
  { hex: '#D32F2F', name: 'Đỏ YouTube' },
  { hex: '#C2185B', name: 'Hồng đậm' },
  { hex: '#7B1FA2', name: 'Tím' },
  { hex: '#341C9A', name: 'Chàm' },
  { hex: '#1565C0', name: 'Xanh dương' },
  { hex: '#00796B', name: 'Xanh ngọc' },
  { hex: '#2E7D32', name: 'Xanh lá' },
] as const;

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatDb(db: number): string {
  const rounded = Math.round(db);
  if (rounded > 0) return `+${rounded} dB`;
  if (rounded < 0) return `−${Math.abs(rounded)} dB`;
  return '0 dB';
}

export function matchEqPresetId(bands: readonly number[]): string {
  if (bands.length !== 10) return 'custom';
  const matched = EQ_PRESETS.find((preset) =>
    preset.bands.every((val, i) => Math.abs(val - (bands[i] ?? 0)) < 0.25)
  );
  return matched ? matched.id : 'custom';
}

/**
 * Generates smooth SVG path strings (stroke line and filled area relative to 0 dB center)
 * for a 10-band equalizer gain array clamped to [-12, +12] dB.
 */
export function buildEqCurvePaths(
  bands: readonly number[],
  width: number,
  height: number,
  paddingX = 12,
  paddingY = 12
): { linePath: string; areaPath: string; points: Array<{ x: number; y: number; db: number }> } {
  const safeBands = bands.length > 0 ? bands : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const innerW = Math.max(1, width - paddingX * 2);
  const innerH = Math.max(1, height - paddingY * 2);
  const midY = paddingY + innerH / 2;

  const points = safeBands.map((raw, i) => {
    const db = Math.max(-12, Math.min(12, Number.isFinite(raw) ? raw : 0));
    const ratioX = safeBands.length === 1 ? 0.5 : i / (safeBands.length - 1);
    const x = paddingX + ratioX * innerW;
    const y = midY - (db / 12) * (innerH / 2);
    return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)), db };
  });

  if (points.length === 0) {
    return { linePath: '', areaPath: '', points: [] };
  }

  let linePath = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    const cpX = Number(((curr.x + next.x) / 2).toFixed(2));
    linePath += ` C ${cpX} ${curr.y}, ${cpX} ${next.y}, ${next.x} ${next.y}`;
  }

  const last = points[points.length - 1];
  const areaPath = `${linePath} L ${last.x} ${midY.toFixed(2)} L ${points[0].x} ${midY.toFixed(2)} Z`;

  return { linePath, areaPath, points };
}

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.toLowerCase();
    if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
      const id = parsed.pathname.slice(1).split('/')[0] ?? '';
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
      const v = parsed.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      const markerIdx = parts.findIndex((p) => p === 'shorts' || p === 'embed' || p === 'live' || p === 'v');
      if (markerIdx >= 0) {
        const candidate = parts[markerIdx + 1] ?? '';
        return /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function resolveNextQueueIndex(
  currentIndex: number,
  queueLength: number,
  loopMode: LoopMode,
  shuffle: boolean,
  rng: () => number = Math.random
): number {
  if (queueLength <= 0) return -1;
  if (loopMode === 'one') return currentIndex >= 0 && currentIndex < queueLength ? currentIndex : 0;
  if (shuffle && queueLength > 1) {
    let pick = Math.floor(rng() * queueLength);
    if (pick === currentIndex) {
      pick = (pick + 1) % queueLength;
    }
    return pick;
  }
  const next = currentIndex + 1;
  if (next < queueLength) return next;
  return loopMode === 'all' ? 0 : -1;
}

export function resolvePrevQueueIndex(currentIndex: number, queueLength: number, loopMode: LoopMode): number {
  if (queueLength <= 0) return -1;
  if (loopMode === 'one') return currentIndex >= 0 && currentIndex < queueLength ? currentIndex : 0;
  const prev = currentIndex - 1;
  if (prev >= 0) return prev;
  return loopMode === 'all' ? queueLength - 1 : 0;
}

export function findActiveSponsorSegment(
  segments: readonly SponsorSegment[],
  currentTimeSec: number,
  enabledCategories: readonly string[]
): SponsorSegment | null {
  for (const seg of segments) {
    if (!enabledCategories.includes(seg.category)) continue;
    if (currentTimeSec >= seg.startTime && currentTimeSec < seg.endTime - 0.35) {
      return seg;
    }
  }
  return null;
}

export function cycleLoopMode(mode: LoopMode): LoopMode {
  if (mode === 'none') return 'all';
  if (mode === 'all') return 'one';
  return 'none';
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function buildM3uPlaylist(name: string, items: readonly MediaItem[]): string {
  const lines = ['#EXTM3U', `#PLAYLIST:${name}`];
  for (const item of items) {
    const url =
      item.source === 'youtube' || item.source === 'catalog'
        ? `https://www.youtube.com/watch?v=${item.id}`
        : item.title;
    lines.push(`#EXTINF:${Math.floor(item.durationSec)},${item.channel} - ${item.title}`);
    lines.push(url);
  }
  return lines.join('\n') + '\n';
}

export function normalizeHexAccent(hex: string): string {
  const clean = hex.trim().replace(/^#/, '').toUpperCase();
  if (/^[0-9A-F]{6}$/.test(clean)) return `#${clean}`;
  return '#E8732A';
}

export function sponsorCategoryLabel(category: string, lang: 'vi' | 'en'): string {
  const map: Record<string, { vi: string; en: string }> = {
    sponsor: { vi: 'Tài trợ', en: 'Sponsor' },
    selfpromo: { vi: 'Tự quảng bá', en: 'Self-promo' },
    interaction: { vi: 'Nhắc đăng ký', en: 'Interaction' },
    intro: { vi: 'Mở đầu', en: 'Intro' },
    outro: { vi: 'Kết thúc', en: 'Outro' },
    preview: { vi: 'Tóm tắt / Xem trước', en: 'Preview' },
    music_offtopic: { vi: 'Đoạn không phải nhạc', en: 'Non-music' },
  };
  return map[category]?.[lang] ?? category;
}
