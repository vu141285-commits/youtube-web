import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { evaluateAdUrl, SAFE_HOSTS, AD_PATH_MARKERS, YT_AD_PATHS } from './src/utils/adblock';
import { CURATED_CATALOG } from './src/data/catalog';
import type { MediaItem, SponsorSegment } from './src/types/media';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 3000);

const DESKTOP_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36';
const DEFAULT_CLIENT_VERSION = '2.20250401.01.00';

const ALLOWED_HL = new Set(['vi', 'en', 'ja', 'ko']);
const ALLOWED_GL = new Set(['VN', 'US', 'JP', 'KR', 'GB']);
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

// Load real AdGuard domain lists bundled inside the user's YMusic repository
const adguardDomains = new Set<string>();
let adguardFilesLoaded = 0;

function loadAdGuardLists(): void {
  const baseDir = path.resolve(__dirname, 'ymusic9.9.9.9/desktopRust/crates/ymusic/src');
  const fileNames = ['adguard_fast_domains.txt', 'adguard_third_party_domains.txt'];
  for (const name of fileNames) {
    const resolved = path.resolve(baseDir, name);
    if (!resolved.startsWith(baseDir + path.sep)) continue;
    if (fs.existsSync(resolved)) {
      const content = fs.readFileSync(resolved, 'utf8');
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim().toLowerCase();
        if (trimmed && !trimmed.startsWith('#') && !trimmed.startsWith('!')) {
          adguardDomains.add(trimmed);
        }
      }
      adguardFilesLoaded += 1;
    }
  }
}

loadAdGuardLists();

function sanitizeHl(raw: unknown): string {
  const val = typeof raw === 'string' ? raw.trim().toLowerCase() : 'vi';
  return ALLOWED_HL.has(val) ? val : 'vi';
}

function sanitizeGl(raw: unknown): string {
  const val = typeof raw === 'string' ? raw.trim().toUpperCase() : 'VN';
  return ALLOWED_GL.has(val) ? val : 'VN';
}

function parseDurationToSeconds(text: string): number {
  if (!text) return 0;
  if (/live|trực tiếp/i.test(text)) return 0;
  const parts = text.split(':').map((p) => Number(p.trim()));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 3) return (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0);
  if (parts.length === 2) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  return parts[0] ?? 0;
}

function readRunsText(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const obj = node as Record<string, unknown>;
  if (typeof obj.simpleText === 'string') return obj.simpleText;
  if (Array.isArray(obj.runs)) {
    return obj.runs
      .map((r) => (r && typeof r === 'object' && typeof (r as Record<string, unknown>).text === 'string' ? (r as Record<string, unknown>).text : ''))
      .join('');
  }
  return '';
}

function extractVideoRenderers(root: unknown, out: MediaItem[] = [], limit = 24): MediaItem[] {
  if (!root || typeof root !== 'object' || out.length >= limit) return out;
  if (Array.isArray(root)) {
    for (const item of root) {
      if (out.length >= limit) break;
      extractVideoRenderers(item, out, limit);
    }
    return out;
  }

  const record = root as Record<string, unknown>;
  const vr = record.videoRenderer as Record<string, unknown> | undefined;
  if (vr && typeof vr.videoId === 'string' && VIDEO_ID_RE.test(vr.videoId)) {
    const id = vr.videoId;
    if (!out.some((x) => x.id === id)) {
      const title = readRunsText(vr.title);
      const channel = readRunsText(vr.ownerText) || readRunsText(vr.longBylineText) || 'YouTube';
      const durationLabelRaw = readRunsText(vr.lengthText);
      const badges = Array.isArray(vr.badges) ? vr.badges : [];
      const isLive =
        badges.some((b) => JSON.stringify(b).toLowerCase().includes('live')) ||
        durationLabelRaw.trim() === '' ||
        /live|trực tiếp/i.test(durationLabelRaw);
      const viewsLabel = readRunsText(vr.shortViewCountText) || readRunsText(vr.viewCountText) || '';
      const publishedLabel = readRunsText(vr.publishedTimeText) || '';
      if (title) {
        out.push({
          id,
          title,
          channel,
          durationSec: isLive ? 0 : parseDurationToSeconds(durationLabelRaw),
          durationLabel: isLive ? 'TRỰC TIẾP' : durationLabelRaw || '—',
          viewsLabel,
          publishedLabel,
          thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
          category: 'YouTube',
          source: 'youtube',
          isLive,
          isMusic: /music|official|mv|audio|lyrics|lofi|acoustic|remix|piano|cover|nhạc/i.test(`${title} ${channel}`),
        });
      }
    }
    return out;
  }

  for (const val of Object.values(record)) {
    if (out.length >= limit) break;
    if (val && typeof val === 'object') {
      extractVideoRenderers(val, out, limit);
    }
  }
  return out;
}

async function innertubePost(
  endpoint: 'search' | 'browse' | 'next',
  payload: Record<string, unknown>,
  hl: string,
  gl: string
): Promise<unknown> {
  const url = `https://www.youtube.com/youtubei/v1/${endpoint}?prettyPrint=false`;
  const body = {
    context: {
      client: {
        clientName: 'WEB',
        clientVersion: DEFAULT_CLIENT_VERSION,
        hl,
        gl,
        platform: 'DESKTOP',
        originalUrl: 'https://www.youtube.com/',
        userAgent: `${DESKTOP_UA},gzip(gfe)`,
      },
      request: { useSsl: true },
    },
    ...payload,
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': DESKTOP_UA,
      'X-Youtube-Client-Name': '1',
      'X-Youtube-Client-Version': DEFAULT_CLIENT_VERSION,
      Origin: 'https://www.youtube.com',
      Referer: 'https://www.youtube.com/',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(7000),
  });

  if (!res.ok) {
    throw new Error(`Upstream HTTP ${res.status}`);
  }
  return res.json();
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      adguardDomainsCount: adguardDomains.size,
      adguardFilesLoaded,
    });
  });

  // AdGuard + ABPVN URL checker using the actual domain lists from desktopRust
  app.get('/api/adblock/stats', (_req, res) => {
    res.json({
      domainsLoaded: adguardDomains.size,
      safeHostsCount: SAFE_HOSTS.length,
      pathMarkersCount: AD_PATH_MARKERS.length,
      ytAdPathsCount: YT_AD_PATHS.length,
      filesLoaded: adguardFilesLoaded,
    });
  });

  app.post('/api/adblock/check', (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.slice(0, 1024) : '';
    const customDomains = Array.isArray(req.body?.customDomains)
      ? req.body.customDomains.filter((d: unknown): d is string => typeof d === 'string').slice(0, 200)
      : [];
    if (!rawUrl.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập URL hoặc tên miền cần kiểm tra.' });
      return;
    }
    const result = evaluateAdUrl(rawUrl, adguardDomains, customDomains);
    res.json(result);
  });

  // Live YouTube search via Innertube with curated fallback
  app.get('/api/yt/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
    const hl = sanitizeHl(req.query.hl);
    const gl = sanitizeGl(req.query.gl);
    const musicOnly = req.query.music === '1';

    if (!q) {
      res.json({ items: CURATED_CATALOG, source: 'catalog' });
      return;
    }

    try {
      const data = await innertubePost('search', { query: musicOnly ? `${q} music` : q }, hl, gl);
      const items = extractVideoRenderers(data, [], 24);
      if (items.length > 0) {
        res.json({ items, source: 'youtube' });
        return;
      }
    } catch {
      // Upstream unavailable in restricted environments — fall through to filtered catalog
    }

    const qLower = q.toLowerCase();
    const matched = CURATED_CATALOG.filter(
      (item) =>
        item.title.toLowerCase().includes(qLower) ||
        item.channel.toLowerCase().includes(qLower) ||
        item.category.toLowerCase().includes(qLower)
    );
    res.json({ items: matched, source: 'catalog' });
  });

  // Live YouTube feed by tab (home, trending, recommended, charts, music)
  app.get('/api/yt/feed', async (req, res) => {
    const tab = typeof req.query.tab === 'string' ? req.query.tab : 'home';
    const hl = sanitizeHl(req.query.hl);
    const gl = sanitizeGl(req.query.gl);

    const queryByTab: Record<string, string> = {
      home: gl === 'VN' ? 'test loa sự kiện remix bass căng nhạc việt mới nhất' : 'trending music videos tech 2026',
      shorts: gl === 'VN' ? '#shorts nhạc remix test loa giải trí việt nam' : '#shorts music viral trending',
      music: gl === 'VN' ? 'nhạc remix bolero lofi việt nam hay nhất' : 'top music hits mix',
      mixes: gl === 'VN' ? 'danh sách phát nhạc chill liên khúc hay' : 'nonstop music mix playlist',
      podcast: gl === 'VN' ? 'podcast việt nam hay nhất' : 'popular podcast full episode',
      gaming: gl === 'VN' ? 'chơi game việt nam nổi bật' : 'gaming highlights gameplay',
      live: gl === 'VN' ? 'nhạc live trực tiếp acoustic' : 'live music stream',
      diy: gl === 'VN' ? 'thủ công chế tạo sáng tạo hay' : 'diy craft inventions',
      animation: gl === 'VN' ? 'hoạt hình ngắn 3d hay' : '3d animation short film',
      recent: gl === 'VN' ? 'video mới tải lên hôm nay việt nam' : 'latest videos today',
      trending: gl === 'VN' ? 'nhạc việt thịnh hành mới nhất' : 'trending music videos',
      recommended: gl === 'VN' ? 'đề xuất video hay hôm nay việt nam' : 'recommended popular videos',
      charts: gl === 'VN' ? 'bảng xếp hạng nhạc trẻ việt nam' : 'top music charts 2026',
      music_home: gl === 'VN' ? 'tuyển tập nhạc thư giãn không lời' : 'relaxing instrumental music',
      music_explore: gl === 'VN' ? 'indie việt acoustic chill' : 'indie electronic jazz playlist',
      music_releases: gl === 'VN' ? 'mv nhạc việt mới phát hành' : 'new music releases official',
    };

    const query = queryByTab[tab] ?? queryByTab.home;
    try {
      const data = await innertubePost('search', { query }, hl, gl);
      const items = extractVideoRenderers(data, [], 20);
      if (items.length >= 4) {
        res.json({ items, source: 'youtube' });
        return;
      }
    } catch {
      // Fall back gracefully to curated local catalog
    }

    const fallbackItems =
      tab.startsWith('music') || tab === 'charts'
        ? CURATED_CATALOG.filter((x) => x.isMusic)
        : CURATED_CATALOG;
    res.json({ items: fallbackItems, source: 'catalog' });
  });

  // Live SponsorBlock segments lookup
  app.get('/api/sponsorblock/:videoId', async (req, res) => {
    const videoId = req.params.videoId ?? '';
    if (!VIDEO_ID_RE.test(videoId)) {
      res.status(400).json({ error: 'videoId không hợp lệ' });
      return;
    }

    try {
      const categories = encodeURIComponent(
        JSON.stringify(['sponsor', 'selfpromo', 'interaction', 'intro', 'outro', 'preview', 'music_offtopic'])
      );
      const url = `https://sponsor.ajay.app/api/skipSegments?videoID=${videoId}&categories=${categories}`;
      const upstream = await fetch(url, {
        headers: { 'User-Agent': 'youtube-pro-web/1.0' },
        signal: AbortSignal.timeout(5000),
      });
      if (upstream.status === 404) {
        res.json({ segments: [] });
        return;
      }
      if (!upstream.ok) {
        res.json({ segments: [] });
        return;
      }
      const raw = (await upstream.json()) as Array<{
        UUID?: string;
        segment?: [number, number];
        category?: string;
        videoDuration?: number;
      }>;
      const segments: SponsorSegment[] = Array.isArray(raw)
        ? raw
            .filter((s) => Array.isArray(s.segment) && s.segment.length === 2)
            .map((s) => ({
              UUID: s.UUID,
              startTime: Number(s.segment?.[0] ?? 0),
              endTime: Number(s.segment?.[1] ?? 0),
              category: typeof s.category === 'string' ? s.category : 'sponsor',
              videoDuration: Number(s.videoDuration ?? 0),
            }))
        : [];
      res.json({ segments });
    } catch {
      res.json({ segments: [] });
    }
  });

  // YouTube search autocomplete suggestions
  app.get('/api/yt/suggestions', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const hl = sanitizeHl(req.query.hl);
    if (!q) {
      res.json({ suggestions: [] });
      return;
    }
    try {
      const url = `https://suggestqueries-clients6.youtube.com/complete/search?client=youtube&ds=yt&hl=${hl}&q=${encodeURIComponent(q)}`;
      const upstream = await fetch(url, {
        headers: { 'User-Agent': DESKTOP_UA },
        signal: AbortSignal.timeout(4000),
      });
      if (!upstream.ok) {
        res.json({ suggestions: [] });
        return;
      }
      const text = await upstream.text();
      const match = text.match(/\[.*\]/s);
      if (!match) {
        res.json({ suggestions: [] });
        return;
      }
      const parsed = JSON.parse(match[0]) as [string, Array<[string, ...unknown[]]>];
      const suggestions = Array.isArray(parsed?.[1])
        ? parsed[1].map((entry) => (Array.isArray(entry) ? String(entry[0]) : '')).filter(Boolean).slice(0, 8)
        : [];
      res.json({ suggestions });
    } catch {
      res.json({ suggestions: [] });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`youtube pro server listening on http://localhost:${PORT} (adguard domains: ${adguardDomains.size})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
