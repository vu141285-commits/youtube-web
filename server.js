// server.ts
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";

// src/utils/adblock.ts
var SAFE_HOSTS = [
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "youtube-nocookie.com",
  "google.com",
  "www.google.com",
  "accounts.google.com",
  "apis.google.com",
  "play.google.com",
  "lh3.googleusercontent.com",
  "ogs.google.com",
  "ssl.gstatic.com",
  "www.gstatic.com",
  "fonts.googleapis.com",
  "fonts.gstatic.com",
  "ajax.googleapis.com",
  "www.recaptcha.net",
  "googlevideo.com",
  "i.ytimg.com",
  "yt3.ggpht.com",
  "github.com",
  "sponsor.ajay.app"
];
var AD_PATH_MARKERS = [
  "/ads/ga-audiences",
  "/adservice/",
  "/doubleclick/",
  "/pagead/js/",
  "/pagead/id",
  "/gpt/pubads",
  "/pubads_impl",
  "/prebid",
  "/vast.xml",
  "/vmap.xml",
  "/popunder",
  "/popunder7.",
  "/adserver/",
  "/banner_ads/",
  "/banner-ads.",
  "/ads/popup_",
  "/admicro",
  "/eclick/",
  "/adtima",
  "/blueserving.",
  "/polyad.",
  "/quangcao.",
  "/script/oneads.js",
  "/storage.adpia.vn",
  "/siropu/am/core.min.js",
  "/assets/js/vast.js",
  "/jwplayer/vast.js",
  "/player/vast.js",
  "/disable-devtool.min.js"
];
var YT_AD_PATHS = [
  "/api/stats/ads",
  "/pagead/interaction",
  "/pagead/adview",
  "/pagead/conversion",
  "/ptracking",
  "/get_midroll_info",
  "/youtubei/v1/player/ad_break"
];
var BUILTIN_AD_DOMAINS = [
  "doubleclick.net",
  "googlesyndication.com",
  "googleadservices.com",
  "googletagservices.com",
  "google-analytics.com",
  "googletagmanager.com",
  "admicro.vn",
  "eclick.vn",
  "adtima.vn",
  "adpia.vn",
  "ants.vn",
  "polyad.net",
  "blueserving.com",
  "mgid.com",
  "taboola.com",
  "outbrain.com",
  "popads.net",
  "popcash.net",
  "propellerads.com",
  "criteo.com",
  "scorecardresearch.com",
  "amazon-adsystem.com",
  "hotjar.com",
  "mixpanel.com",
  "segment.io",
  "connect.facebook.net",
  "pixel.advertising.com"
];
function matchesDomainSuffix(host, list) {
  if (list instanceof Set) {
    let candidate = host;
    while (candidate) {
      if (list.has(candidate)) return true;
      const dot = candidate.indexOf(".");
      if (dot < 0) break;
      candidate = candidate.slice(dot + 1);
    }
    return false;
  }
  return list.some((domain) => host === domain || host.endsWith("." + domain));
}
function normalizeUrlInput(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  let candidate = trimmed;
  if (candidate.startsWith("//")) {
    candidate = "https:" + candidate;
  } else if (!/^https?:\/\//i.test(candidate)) {
    candidate = "https://" + candidate;
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return {
      host: parsed.hostname.toLowerCase(),
      pathAndQuery: (parsed.pathname + parsed.search).toLowerCase()
    };
  } catch {
    return null;
  }
}
function evaluateAdUrl(raw, extraDomains, customDomains) {
  const parsed = normalizeUrlInput(raw);
  if (!parsed) {
    return {
      url: raw,
      host: "",
      blocked: false,
      reason: "\u0110\u1ECBa ch\u1EC9 URL kh\xF4ng h\u1EE3p l\u1EC7",
      ruleType: "invalid"
    };
  }
  const { host, pathAndQuery } = parsed;
  if (host === "static.doubleclick.net" && pathAndQuery.startsWith("/instream/ad_status.js")) {
    return {
      url: raw,
      host,
      blocked: false,
      reason: "Ngo\u1EA1i l\u1EC7 ch\u1ED1ng ph\xE1t hi\u1EC7n ch\u1EB7n qu\u1EA3ng c\xE1o YouTube (AdGuard bait rule)",
      ruleType: "allowlist"
    };
  }
  if (customDomains && customDomains.length > 0) {
    const cleaned = customDomains.map((d) => d.trim().toLowerCase()).filter(Boolean);
    if (matchesDomainSuffix(host, cleaned)) {
      return {
        url: raw,
        host,
        blocked: true,
        reason: "Kh\u1EDBp danh s\xE1ch ch\u1EB7n t\xF9y ch\u1EC9nh c\u1EE7a ng\u01B0\u1EDDi d\xF9ng",
        ruleType: "custom"
      };
    }
  }
  if (matchesDomainSuffix(host, SAFE_HOSTS)) {
    if ((host === "youtube.com" || host.endsWith(".youtube.com")) && YT_AD_PATHS.some((m) => pathAndQuery.includes(m))) {
      return {
        url: raw,
        host,
        blocked: true,
        reason: "\u0110\u01B0\u1EDDng d\u1EABn qu\u1EA3ng c\xE1o / \u0111o l\u01B0\u1EDDng n\u1ED9i b\u1ED9 YouTube",
        ruleType: "youtube-ad"
      };
    }
    return {
      url: raw,
      host,
      blocked: false,
      reason: "Thu\u1ED9c danh s\xE1ch an to\xE0n (SAFE_HOSTS)",
      ruleType: "allowlist"
    };
  }
  if (host.startsWith("adservice.google.")) {
    return {
      url: raw,
      host,
      blocked: true,
      reason: "D\u1ECBch v\u1EE5 qu\u1EA3ng c\xE1o Google (adservice.google.*)",
      ruleType: "domain"
    };
  }
  if (matchesDomainSuffix(host, BUILTIN_AD_DOMAINS) || extraDomains && matchesDomainSuffix(host, extraDomains)) {
    return {
      url: raw,
      host,
      blocked: true,
      reason: "Kh\u1EDBp b\u1ED9 l\u1ECDc t\xEAn mi\u1EC1n AdGuard / ABPVN",
      ruleType: "domain"
    };
  }
  const matchedMarker = AD_PATH_MARKERS.find((marker) => pathAndQuery.includes(marker));
  if (matchedMarker) {
    return {
      url: raw,
      host,
      blocked: true,
      reason: `Kh\u1EDBp d\u1EA5u hi\u1EC7u \u0111\u01B0\u1EDDng d\u1EABn qu\u1EA3ng c\xE1o (${matchedMarker})`,
      ruleType: "path"
    };
  }
  return {
    url: raw,
    host,
    blocked: false,
    reason: "Kh\xF4ng ph\xE1t hi\u1EC7n m\xE3 qu\u1EA3ng c\xE1o hay theo d\xF5i",
    ruleType: "clean"
  };
}

// src/data/catalog.ts
var CURATED_CATALOG = [
  {
    id: "jfKfPfyJRdk",
    title: "Lofi Hip Hop Radio \u2014 Nh\u1EA1c th\u01B0 gi\xE3n h\u1ECDc t\u1EADp v\xE0 l\xE0m vi\u1EC7c ban \u0111\xEAm",
    channel: "Lofi Girl",
    durationSec: 0,
    durationLabel: "TR\u1EF0C TI\u1EBEP",
    viewsLabel: "24K \u0111ang nghe",
    publishedLabel: "Ph\xE1t tr\u1EF1c ti\u1EBFp",
    thumbnail: "/src/assets/images/thumb_lofi_studio_1797728361294.jpg",
    category: "Lo-fi",
    source: "catalog",
    isLive: true,
    isMusic: true
  },
  {
    id: "5qap5aO4i9A",
    title: "Acoustic Session \u2014 Tuy\u1EC3n t\u1EADp guitar m\u1ED9c nh\u1EB9 nh\xE0ng bu\u1ED5i t\u1ED1i",
    channel: "Studio Sessions",
    durationSec: 3642,
    durationLabel: "1:00:42",
    viewsLabel: "18,4 Tr l\u01B0\u1EE3t xem",
    publishedLabel: "2 th\xE1ng tr\u01B0\u1EDBc",
    thumbnail: "/src/assets/images/thumb_acoustic_live_1797728362086.jpg",
    category: "Acoustic",
    source: "catalog",
    isMusic: true
  },
  {
    id: "4xDzrJKXOOY",
    title: "Synthwave Radio \u2014 \xC2m thanh \u0111i\u1EC7n t\u1EED vinyl t\u1EADp trung l\u1EADp tr\xECnh",
    channel: "Analog Waves",
    durationSec: 5410,
    durationLabel: "1:30:10",
    viewsLabel: "9,2 Tr l\u01B0\u1EE3t xem",
    publishedLabel: "3 tu\u1EA7n tr\u01B0\u1EDBc",
    thumbnail: "/src/assets/images/thumb_electronic_deck_1797728362018.jpg",
    category: "\u0110i\u1EC7n t\u1EED",
    source: "catalog",
    isMusic: true
  },
  {
    id: "M7lc1UVf-VE",
    title: "S\xE0i G\xF2n \u0111\xEAm sau m\u01B0a \u2014 H\xE0nh tr\xECnh \xE2m thanh & ph\u1ED1 x\xE1 4K",
    channel: "Saigon Visuals",
    durationSec: 1845,
    durationLabel: "30:45",
    viewsLabel: "1,3 Tr l\u01B0\u1EE3t xem",
    publishedLabel: "5 ng\xE0y tr\u01B0\u1EDBc",
    thumbnail: "/src/assets/images/thumb_saigon_night_1797728362867.jpg",
    category: "Chill",
    source: "catalog",
    isMusic: false
  },
  {
    id: "aqz-KE-bpKQ",
    title: "Big Buck Bunny 60fps \u2014 Demo h\xECnh \u1EA3nh & \xE2m thanh chu\u1EA9n HD",
    channel: "Blender Foundation",
    durationSec: 596,
    durationLabel: "9:56",
    viewsLabel: "21,6 Tr l\u01B0\u1EE3t xem",
    publishedLabel: "1 n\u0103m tr\u01B0\u1EDBc",
    thumbnail: "https://i.ytimg.com/vi/aqz-KE-bpKQ/hqdefault.jpg",
    category: "Video HD",
    source: "catalog",
    isMusic: false
  },
  {
    id: "LXb3EKWsInQ",
    title: "Costa Rica in 4K 60fps HDR \u2014 Kh\xE1m ph\xE1 thi\xEAn nhi\xEAn si\xEAu n\xE9t",
    channel: "Jacob + Katie Schwarz",
    durationSec: 313,
    durationLabel: "5:13",
    viewsLabel: "134 Tr l\u01B0\u1EE3t xem",
    publishedLabel: "2 n\u0103m tr\u01B0\u1EDBc",
    thumbnail: "https://i.ytimg.com/vi/LXb3EKWsInQ/hqdefault.jpg",
    category: "Video HD",
    source: "catalog",
    isMusic: false
  },
  {
    id: "ScMzIvxBSi4",
    title: "Cinematic Ambient Piano \u2014 Nh\u1EA1c n\u1EC1n t\u1EADp trung s\xE2u kh\xF4ng l\u1EDDi",
    channel: "Calm Soundlab",
    durationSec: 2715,
    durationLabel: "45:15",
    viewsLabel: "4,8 Tr l\u01B0\u1EE3t xem",
    publishedLabel: "4 th\xE1ng tr\u01B0\u1EDBc",
    thumbnail: "/src/assets/images/thumb_lofi_studio_1797728361294.jpg",
    category: "Piano",
    source: "catalog",
    isMusic: true
  },
  {
    id: "tgbNymZ7vqY",
    title: "Bohemian Rhapsody \u2014 Live Performance Studio Classic",
    channel: "Classic Stage",
    durationSec: 287,
    durationLabel: "4:47",
    viewsLabel: "175 Tr l\u01B0\u1EE3t xem",
    publishedLabel: "3 n\u0103m tr\u01B0\u1EDBc",
    thumbnail: "/src/assets/images/thumb_acoustic_live_1797728362086.jpg",
    category: "Rock",
    source: "catalog",
    isMusic: true
  },
  {
    id: "jNQXAC9IVRw",
    title: "Nh\u1EEFng kho\u1EA3nh kh\u1EAFc \u0111\u1EA7u ti\xEAn tr\xEAn YouTube \u2014 L\u01B0u tr\u1EEF l\u1ECBch s\u1EED",
    channel: "jawed",
    durationSec: 19,
    durationLabel: "0:19",
    viewsLabel: "342 Tr l\u01B0\u1EE3t xem",
    publishedLabel: "19 n\u0103m tr\u01B0\u1EDBc",
    thumbnail: "https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg",
    category: "Kh\xE1m ph\xE1",
    source: "catalog",
    isMusic: false
  },
  {
    id: "YE7VzlLtp-4",
    title: "\u0110\xEAm nh\u1EA1c Vinyl Lounge \u2014 Tuy\u1EC3n t\u1EADp jazz & bossa nova \u1EA5m \xE1p",
    channel: "Vinyl Corner",
    durationSec: 2298,
    durationLabel: "38:18",
    viewsLabel: "2,9 Tr l\u01B0\u1EE3t xem",
    publishedLabel: "1 th\xE1ng tr\u01B0\u1EDBc",
    thumbnail: "/src/assets/images/thumb_electronic_deck_1797728362018.jpg",
    category: "Jazz",
    source: "catalog",
    isMusic: true
  },
  {
    id: "eRsGyueVLvQ",
    title: "Sintel \u2014 Phim ng\u1EAFn ho\u1EA1t h\xECnh m\xE3 ngu\u1ED3n m\u1EDF (Open Movie)",
    channel: "Blender Open Movies",
    durationSec: 888,
    durationLabel: "14:48",
    viewsLabel: "11,1 Tr l\u01B0\u1EE3t xem",
    publishedLabel: "1 n\u0103m tr\u01B0\u1EDBc",
    thumbnail: "https://i.ytimg.com/vi/eRsGyueVLvQ/hqdefault.jpg",
    category: "Video HD",
    source: "catalog",
    isMusic: false
  },
  {
    id: "kJQP7kiw5Fk",
    title: "Giai \u0111i\u1EC7u Latin Pop th\u1ECBnh h\xE0nh \u2014 Top b\u1EA3ng x\u1EBFp h\u1EA1ng \xE2m nh\u1EA1c",
    channel: "Global Charts",
    durationSec: 281,
    durationLabel: "4:41",
    viewsLabel: "8,5 T\u1EF7 l\u01B0\u1EE3t xem",
    publishedLabel: "B\u1EA3ng x\u1EBFp h\u1EA1ng",
    thumbnail: "/src/assets/images/thumb_saigon_night_1797728362867.jpg",
    category: "Pop",
    source: "catalog",
    isMusic: true
  }
];

// server.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var isProduction = process.env.NODE_ENV === "production";
var PORT = Number(process.env.PORT || 3e3);
var DESKTOP_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36";
var DEFAULT_CLIENT_VERSION = "2.20250401.01.00";
var ALLOWED_HL = /* @__PURE__ */ new Set(["vi", "en", "ja", "ko"]);
var ALLOWED_GL = /* @__PURE__ */ new Set(["VN", "US", "JP", "KR", "GB"]);
var VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
var adguardDomains = /* @__PURE__ */ new Set();
var adguardFilesLoaded = 0;
function loadAdGuardLists() {
  const baseDir = path.resolve(__dirname, "ymusic9.9.9.9/desktopRust/crates/ymusic/src");
  const fileNames = ["adguard_fast_domains.txt", "adguard_third_party_domains.txt"];
  for (const name of fileNames) {
    const resolved = path.resolve(baseDir, name);
    if (!resolved.startsWith(baseDir + path.sep)) continue;
    if (fs.existsSync(resolved)) {
      const content = fs.readFileSync(resolved, "utf8");
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim().toLowerCase();
        if (trimmed && !trimmed.startsWith("#") && !trimmed.startsWith("!")) {
          adguardDomains.add(trimmed);
        }
      }
      adguardFilesLoaded += 1;
    }
  }
}
loadAdGuardLists();
function sanitizeHl(raw) {
  const val = typeof raw === "string" ? raw.trim().toLowerCase() : "vi";
  return ALLOWED_HL.has(val) ? val : "vi";
}
function sanitizeGl(raw) {
  const val = typeof raw === "string" ? raw.trim().toUpperCase() : "VN";
  return ALLOWED_GL.has(val) ? val : "VN";
}
function parseDurationToSeconds(text) {
  if (!text) return 0;
  if (/live|trực tiếp/i.test(text)) return 0;
  const parts = text.split(":").map((p) => Number(p.trim()));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 3) return (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0);
  if (parts.length === 2) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  return parts[0] ?? 0;
}
function readRunsText(node) {
  if (!node || typeof node !== "object") return "";
  const obj = node;
  if (typeof obj.simpleText === "string") return obj.simpleText;
  if (Array.isArray(obj.runs)) {
    return obj.runs.map((r) => r && typeof r === "object" && typeof r.text === "string" ? r.text : "").join("");
  }
  return "";
}
function extractVideoRenderers(root, out = [], limit = 24) {
  if (!root || typeof root !== "object" || out.length >= limit) return out;
  if (Array.isArray(root)) {
    for (const item of root) {
      if (out.length >= limit) break;
      extractVideoRenderers(item, out, limit);
    }
    return out;
  }
  const record = root;
  const vr = record.videoRenderer;
  if (vr && typeof vr.videoId === "string" && VIDEO_ID_RE.test(vr.videoId)) {
    const id = vr.videoId;
    if (!out.some((x) => x.id === id)) {
      const title = readRunsText(vr.title);
      const channel = readRunsText(vr.ownerText) || readRunsText(vr.longBylineText) || "YouTube";
      const durationLabelRaw = readRunsText(vr.lengthText);
      const badges = Array.isArray(vr.badges) ? vr.badges : [];
      const isLive = badges.some((b) => JSON.stringify(b).toLowerCase().includes("live")) || durationLabelRaw.trim() === "" || /live|trực tiếp/i.test(durationLabelRaw);
      const viewsLabel = readRunsText(vr.shortViewCountText) || readRunsText(vr.viewCountText) || "";
      const publishedLabel = readRunsText(vr.publishedTimeText) || "";
      if (title) {
        out.push({
          id,
          title,
          channel,
          durationSec: isLive ? 0 : parseDurationToSeconds(durationLabelRaw),
          durationLabel: isLive ? "TR\u1EF0C TI\u1EBEP" : durationLabelRaw || "\u2014",
          viewsLabel,
          publishedLabel,
          thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
          category: "YouTube",
          source: "youtube",
          isLive,
          isMusic: /music|official|mv|audio|lyrics|lofi|acoustic|remix|piano|cover|nhạc/i.test(`${title} ${channel}`)
        });
      }
    }
    return out;
  }
  for (const val of Object.values(record)) {
    if (out.length >= limit) break;
    if (val && typeof val === "object") {
      extractVideoRenderers(val, out, limit);
    }
  }
  return out;
}
async function innertubePost(endpoint, payload, hl, gl) {
  const url = `https://www.youtube.com/youtubei/v1/${endpoint}?prettyPrint=false`;
  const body = {
    context: {
      client: {
        clientName: "WEB",
        clientVersion: DEFAULT_CLIENT_VERSION,
        hl,
        gl,
        platform: "DESKTOP",
        originalUrl: "https://www.youtube.com/",
        userAgent: `${DESKTOP_UA},gzip(gfe)`
      },
      request: { useSsl: true }
    },
    ...payload
  };
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": DESKTOP_UA,
      "X-Youtube-Client-Name": "1",
      "X-Youtube-Client-Version": DEFAULT_CLIENT_VERSION,
      Origin: "https://www.youtube.com",
      Referer: "https://www.youtube.com/"
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(7e3)
  });
  if (!res.ok) {
    throw new Error(`Upstream HTTP ${res.status}`);
  }
  return res.json();
}
async function startServer() {
  const app = express();
  app.use(express.json({ limit: "64kb" }));
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      adguardDomainsCount: adguardDomains.size,
      adguardFilesLoaded
    });
  });
  app.get("/api/adblock/stats", (_req, res) => {
    res.json({
      domainsLoaded: adguardDomains.size,
      safeHostsCount: SAFE_HOSTS.length,
      pathMarkersCount: AD_PATH_MARKERS.length,
      ytAdPathsCount: YT_AD_PATHS.length,
      filesLoaded: adguardFilesLoaded
    });
  });
  app.post("/api/adblock/check", (req, res) => {
    const rawUrl = typeof req.body?.url === "string" ? req.body.url.slice(0, 1024) : "";
    const customDomains = Array.isArray(req.body?.customDomains) ? req.body.customDomains.filter((d) => typeof d === "string").slice(0, 200) : [];
    if (!rawUrl.trim()) {
      res.status(400).json({ error: "Vui l\xF2ng nh\u1EADp URL ho\u1EB7c t\xEAn mi\u1EC1n c\u1EA7n ki\u1EC3m tra." });
      return;
    }
    const result = evaluateAdUrl(rawUrl, adguardDomains, customDomains);
    res.json(result);
  });
  app.get("/api/yt/search", async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 120) : "";
    const hl = sanitizeHl(req.query.hl);
    const gl = sanitizeGl(req.query.gl);
    const musicOnly = req.query.music === "1";
    if (!q) {
      res.json({ items: CURATED_CATALOG, source: "catalog" });
      return;
    }
    try {
      const data = await innertubePost("search", { query: musicOnly ? `${q} music` : q }, hl, gl);
      const items = extractVideoRenderers(data, [], 24);
      if (items.length > 0) {
        res.json({ items, source: "youtube" });
        return;
      }
    } catch {
    }
    const qLower = q.toLowerCase();
    const matched = CURATED_CATALOG.filter(
      (item) => item.title.toLowerCase().includes(qLower) || item.channel.toLowerCase().includes(qLower) || item.category.toLowerCase().includes(qLower)
    );
    res.json({ items: matched, source: "catalog" });
  });
  app.get("/api/yt/feed", async (req, res) => {
    const tab = typeof req.query.tab === "string" ? req.query.tab : "home";
    const hl = sanitizeHl(req.query.hl);
    const gl = sanitizeGl(req.query.gl);
    const queryByTab = {
      home: gl === "VN" ? "test loa s\u1EF1 ki\u1EC7n remix bass c\u0103ng nh\u1EA1c vi\u1EC7t m\u1EDBi nh\u1EA5t" : "trending music videos tech 2026",
      shorts: gl === "VN" ? "#shorts nh\u1EA1c remix test loa gi\u1EA3i tr\xED vi\u1EC7t nam" : "#shorts music viral trending",
      music: gl === "VN" ? "nh\u1EA1c remix bolero lofi vi\u1EC7t nam hay nh\u1EA5t" : "top music hits mix",
      mixes: gl === "VN" ? "danh s\xE1ch ph\xE1t nh\u1EA1c chill li\xEAn kh\xFAc hay" : "nonstop music mix playlist",
      podcast: gl === "VN" ? "podcast vi\u1EC7t nam hay nh\u1EA5t" : "popular podcast full episode",
      gaming: gl === "VN" ? "ch\u01A1i game vi\u1EC7t nam n\u1ED5i b\u1EADt" : "gaming highlights gameplay",
      live: gl === "VN" ? "nh\u1EA1c live tr\u1EF1c ti\u1EBFp acoustic" : "live music stream",
      diy: gl === "VN" ? "th\u1EE7 c\xF4ng ch\u1EBF t\u1EA1o s\xE1ng t\u1EA1o hay" : "diy craft inventions",
      animation: gl === "VN" ? "ho\u1EA1t h\xECnh ng\u1EAFn 3d hay" : "3d animation short film",
      recent: gl === "VN" ? "video m\u1EDBi t\u1EA3i l\xEAn h\xF4m nay vi\u1EC7t nam" : "latest videos today",
      trending: gl === "VN" ? "nh\u1EA1c vi\u1EC7t th\u1ECBnh h\xE0nh m\u1EDBi nh\u1EA5t" : "trending music videos",
      recommended: gl === "VN" ? "\u0111\u1EC1 xu\u1EA5t video hay h\xF4m nay vi\u1EC7t nam" : "recommended popular videos",
      charts: gl === "VN" ? "b\u1EA3ng x\u1EBFp h\u1EA1ng nh\u1EA1c tr\u1EBB vi\u1EC7t nam" : "top music charts 2026",
      music_home: gl === "VN" ? "tuy\u1EC3n t\u1EADp nh\u1EA1c th\u01B0 gi\xE3n kh\xF4ng l\u1EDDi" : "relaxing instrumental music",
      music_explore: gl === "VN" ? "indie vi\u1EC7t acoustic chill" : "indie electronic jazz playlist",
      music_releases: gl === "VN" ? "mv nh\u1EA1c vi\u1EC7t m\u1EDBi ph\xE1t h\xE0nh" : "new music releases official"
    };
    const query = queryByTab[tab] ?? queryByTab.home;
    try {
      const data = await innertubePost("search", { query }, hl, gl);
      const items = extractVideoRenderers(data, [], 20);
      if (items.length >= 4) {
        res.json({ items, source: "youtube" });
        return;
      }
    } catch {
    }
    const fallbackItems = tab.startsWith("music") || tab === "charts" ? CURATED_CATALOG.filter((x) => x.isMusic) : CURATED_CATALOG;
    res.json({ items: fallbackItems, source: "catalog" });
  });
  app.get("/api/sponsorblock/:videoId", async (req, res) => {
    const videoId = req.params.videoId ?? "";
    if (!VIDEO_ID_RE.test(videoId)) {
      res.status(400).json({ error: "videoId kh\xF4ng h\u1EE3p l\u1EC7" });
      return;
    }
    try {
      const categories = encodeURIComponent(
        JSON.stringify(["sponsor", "selfpromo", "interaction", "intro", "outro", "preview", "music_offtopic"])
      );
      const url = `https://sponsor.ajay.app/api/skipSegments?videoID=${videoId}&categories=${categories}`;
      const upstream = await fetch(url, {
        headers: { "User-Agent": "youtube-pro-web/1.0" },
        signal: AbortSignal.timeout(5e3)
      });
      if (upstream.status === 404) {
        res.json({ segments: [] });
        return;
      }
      if (!upstream.ok) {
        res.json({ segments: [] });
        return;
      }
      const raw = await upstream.json();
      const segments = Array.isArray(raw) ? raw.filter((s) => Array.isArray(s.segment) && s.segment.length === 2).map((s) => ({
        UUID: s.UUID,
        startTime: Number(s.segment?.[0] ?? 0),
        endTime: Number(s.segment?.[1] ?? 0),
        category: typeof s.category === "string" ? s.category : "sponsor",
        videoDuration: Number(s.videoDuration ?? 0)
      })) : [];
      res.json({ segments });
    } catch {
      res.json({ segments: [] });
    }
  });
  app.get("/api/yt/suggestions", async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 80) : "";
    const hl = sanitizeHl(req.query.hl);
    if (!q) {
      res.json({ suggestions: [] });
      return;
    }
    try {
      const url = `https://suggestqueries-clients6.youtube.com/complete/search?client=youtube&ds=yt&hl=${hl}&q=${encodeURIComponent(q)}`;
      const upstream = await fetch(url, {
        headers: { "User-Agent": DESKTOP_UA },
        signal: AbortSignal.timeout(4e3)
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
      const parsed = JSON.parse(match[0]);
      const suggestions = Array.isArray(parsed?.[1]) ? parsed[1].map((entry) => Array.isArray(entry) ? String(entry[0]) : "").filter(Boolean).slice(0, 8) : [];
      res.json({ suggestions });
    } catch {
      res.json({ suggestions: [] });
    }
  });
  if (isProduction) {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`youtube pro server listening on http://localhost:${PORT} (adguard domains: ${adguardDomains.size})`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
