/**
 * Core AdGuard + ABPVN filter rules ported from YMusic desktopRust/crates/ymusic/src/adblock.rs.
 * Pure functions usable on both Express server and browser client (and unit tests).
 */

export const SAFE_HOSTS: readonly string[] = [
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'youtube-nocookie.com',
  'google.com',
  'www.google.com',
  'accounts.google.com',
  'apis.google.com',
  'play.google.com',
  'lh3.googleusercontent.com',
  'ogs.google.com',
  'ssl.gstatic.com',
  'www.gstatic.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'ajax.googleapis.com',
  'www.recaptcha.net',
  'googlevideo.com',
  'i.ytimg.com',
  'yt3.ggpht.com',
  'github.com',
  'sponsor.ajay.app',
];

export const AD_PATH_MARKERS: readonly string[] = [
  '/ads/ga-audiences',
  '/adservice/',
  '/doubleclick/',
  '/pagead/js/',
  '/pagead/id',
  '/gpt/pubads',
  '/pubads_impl',
  '/prebid',
  '/vast.xml',
  '/vmap.xml',
  '/popunder',
  '/popunder7.',
  '/adserver/',
  '/banner_ads/',
  '/banner-ads.',
  '/ads/popup_',
  '/admicro',
  '/eclick/',
  '/adtima',
  '/blueserving.',
  '/polyad.',
  '/quangcao.',
  '/script/oneads.js',
  '/storage.adpia.vn',
  '/siropu/am/core.min.js',
  '/assets/js/vast.js',
  '/jwplayer/vast.js',
  '/player/vast.js',
  '/disable-devtool.min.js',
];

export const YT_AD_PATHS: readonly string[] = [
  '/api/stats/ads',
  '/pagead/interaction',
  '/pagead/adview',
  '/pagead/conversion',
  '/ptracking',
  '/get_midroll_info',
  '/youtubei/v1/player/ad_break',
];

const BUILTIN_AD_DOMAINS = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'googletagservices.com',
  'google-analytics.com',
  'googletagmanager.com',
  'admicro.vn',
  'eclick.vn',
  'adtima.vn',
  'adpia.vn',
  'ants.vn',
  'polyad.net',
  'blueserving.com',
  'mgid.com',
  'taboola.com',
  'outbrain.com',
  'popads.net',
  'popcash.net',
  'propellerads.com',
  'criteo.com',
  'scorecardresearch.com',
  'amazon-adsystem.com',
  'hotjar.com',
  'mixpanel.com',
  'segment.io',
  'connect.facebook.net',
  'pixel.advertising.com',
];

export interface AdCheckResult {
  url: string;
  host: string;
  blocked: boolean;
  reason: string;
  ruleType: 'allowlist' | 'domain' | 'path' | 'youtube-ad' | 'custom' | 'clean' | 'invalid';
}

export function matchesDomainSuffix(host: string, list: readonly string[] | Set<string>): boolean {
  if (list instanceof Set) {
    let candidate = host;
    while (candidate) {
      if (list.has(candidate)) return true;
      const dot = candidate.indexOf('.');
      if (dot < 0) break;
      candidate = candidate.slice(dot + 1);
    }
    return false;
  }
  return list.some((domain) => host === domain || host.endsWith('.' + domain));
}

function normalizeUrlInput(raw: string): { host: string; pathAndQuery: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  let candidate = trimmed;
  if (candidate.startsWith('//')) {
    candidate = 'https:' + candidate;
  } else if (!/^https?:\/\//i.test(candidate)) {
    candidate = 'https://' + candidate;
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return {
      host: parsed.hostname.toLowerCase(),
      pathAndQuery: (parsed.pathname + parsed.search).toLowerCase(),
    };
  } catch {
    return null;
  }
}

export function evaluateAdUrl(
  raw: string,
  extraDomains?: Set<string>,
  customDomains?: readonly string[]
): AdCheckResult {
  const parsed = normalizeUrlInput(raw);
  if (!parsed) {
    return {
      url: raw,
      host: '',
      blocked: false,
      reason: 'Địa chỉ URL không hợp lệ',
      ruleType: 'invalid',
    };
  }

  const { host, pathAndQuery } = parsed;

  // AdGuard YouTube anti-adblock bait rule: allow ad_status.js
  if (host === 'static.doubleclick.net' && pathAndQuery.startsWith('/instream/ad_status.js')) {
    return {
      url: raw,
      host,
      blocked: false,
      reason: 'Ngoại lệ chống phát hiện chặn quảng cáo YouTube (AdGuard bait rule)',
      ruleType: 'allowlist',
    };
  }

  if (customDomains && customDomains.length > 0) {
    const cleaned = customDomains.map((d) => d.trim().toLowerCase()).filter(Boolean);
    if (matchesDomainSuffix(host, cleaned)) {
      return {
        url: raw,
        host,
        blocked: true,
        reason: 'Khớp danh sách chặn tùy chỉnh của người dùng',
        ruleType: 'custom',
      };
    }
  }

  if (matchesDomainSuffix(host, SAFE_HOSTS)) {
    if ((host === 'youtube.com' || host.endsWith('.youtube.com')) && YT_AD_PATHS.some((m) => pathAndQuery.includes(m))) {
      return {
        url: raw,
        host,
        blocked: true,
        reason: 'Đường dẫn quảng cáo / đo lường nội bộ YouTube',
        ruleType: 'youtube-ad',
      };
    }
    return {
      url: raw,
      host,
      blocked: false,
      reason: 'Thuộc danh sách an toàn (SAFE_HOSTS)',
      ruleType: 'allowlist',
    };
  }

  if (host.startsWith('adservice.google.')) {
    return {
      url: raw,
      host,
      blocked: true,
      reason: 'Dịch vụ quảng cáo Google (adservice.google.*)',
      ruleType: 'domain',
    };
  }

  if (matchesDomainSuffix(host, BUILTIN_AD_DOMAINS) || (extraDomains && matchesDomainSuffix(host, extraDomains))) {
    return {
      url: raw,
      host,
      blocked: true,
      reason: 'Khớp bộ lọc tên miền AdGuard / ABPVN',
      ruleType: 'domain',
    };
  }

  const matchedMarker = AD_PATH_MARKERS.find((marker) => pathAndQuery.includes(marker));
  if (matchedMarker) {
    return {
      url: raw,
      host,
      blocked: true,
      reason: `Khớp dấu hiệu đường dẫn quảng cáo (${matchedMarker})`,
      ruleType: 'path',
    };
  }

  return {
    url: raw,
    host,
    blocked: false,
    reason: 'Không phát hiện mã quảng cáo hay theo dõi',
    ruleType: 'clean',
  };
}

export function isAdUrl(raw: string, extraDomains?: Set<string>, customDomains?: readonly string[]): boolean {
  return evaluateAdUrl(raw, extraDomains, customDomains).blocked;
}
