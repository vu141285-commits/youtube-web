import { useEffect, useState } from 'react';
import { CheckCircle2, Plus, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import type { AdBlockConfig } from '../types/media';
import type { AdCheckResult } from '../utils/adblock';
import { evaluateAdUrl } from '../utils/adblock';
import type { TranslationDict } from '../utils/i18n';
import { sponsorCategoryLabel } from '../utils/player';

interface AdBlockPanelProps {
  config: AdBlockConfig;
  lang: 'vi' | 'en';
  t: TranslationDict;
  onChange: (next: AdBlockConfig) => void;
}

interface FilterStats {
  domainsLoaded: number;
  safeHostsCount: number;
  pathMarkersCount: number;
  ytAdPathsCount: number;
  filesLoaded: number;
}

const ALL_SPONSOR_CATS = [
  'sponsor',
  'selfpromo',
  'interaction',
  'intro',
  'outro',
  'preview',
  'music_offtopic',
];

export function AdBlockPanel({ config, lang, t, onChange }: AdBlockPanelProps) {
  const [stats, setStats] = useState<FilterStats | null>(null);
  const [testUrl, setTestUrl] = useState('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js');
  const [checkResult, setCheckResult] = useState<AdCheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [customDomain, setCustomDomain] = useState('');

  useEffect(() => {
    fetch('/api/adblock/stats')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setStats(data as FilterStats);
      })
      .catch(() => {
        // ignore
      });
  }, []);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testUrl.trim()) return;
    setChecking(true);
    try {
      const res = await fetch('/api/adblock/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: testUrl,
          customDomains: config.customBlockedDomains,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as AdCheckResult;
        setCheckResult(data);
        if (data.blocked) {
          onChange({ ...config, totalBlockedCount: config.totalBlockedCount + 1 });
        }
      } else {
        setCheckResult(evaluateAdUrl(testUrl, undefined, config.customBlockedDomains));
      }
    } catch {
      setCheckResult(evaluateAdUrl(testUrl, undefined, config.customBlockedDomains));
    } finally {
      setChecking(false);
    }
  };

  const handleAddCustomDomain = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customDomain.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0] ?? '';
    if (!cleaned || config.customBlockedDomains.includes(cleaned)) return;
    onChange({
      ...config,
      customBlockedDomains: [cleaned, ...config.customBlockedDomains],
    });
    setCustomDomain('');
  };

  const toggleSponsorCategory = (cat: string) => {
    const exists = config.sponsorCategories.includes(cat);
    const next = exists
      ? config.sponsorCategories.filter((c) => c !== cat)
      : [...config.sponsorCategories, cat];
    onChange({ ...config, sponsorCategories: next });
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-app-ink-strong">{t.adblockTitle}</h1>
          <p className="mt-1 max-w-2xl text-[13.5px] text-app-ink-soft">{t.adblockSubtitle}</p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-3 rounded-xl border border-app-divider bg-app-elevated px-4 py-2.5">
          <input
            type="checkbox"
            checked={config.enabled}
            onChange={(e) => onChange({ ...config, enabled: e.target.checked })}
            className="h-4 w-4 accent-[var(--ym-accent)]"
          />
          <span className="text-[13.5px] font-semibold text-app-ink-strong">
            {config.enabled ? 'Đang bảo vệ' : 'Đã tạm tắt'}
          </span>
        </label>
      </div>

      {/* Stats Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-app-divider bg-app-elevated p-4">
          <p className="text-[12.5px] text-app-ink-soft">Tên miền AdGuard + ABPVN</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-app-ink-strong">
            {stats ? stats.domainsLoaded.toLocaleString('vi-VN') : '2.193'}
          </p>
        </div>
        <div className="rounded-xl border border-app-divider bg-app-elevated p-4">
          <p className="text-[12.5px] text-app-ink-soft">Mẫu đường dẫn &amp; YouTube Ads</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-app-ink-strong">
            {stats ? stats.pathMarkersCount + stats.ytAdPathsCount : 36}
          </p>
        </div>
        <div className="rounded-xl border border-app-divider bg-app-elevated p-4">
          <p className="text-[12.5px] text-app-ink-soft">Tên miền ngoại lệ an toàn</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-app-ink-strong">
            {stats ? stats.safeHostsCount : 24}
          </p>
        </div>
      </div>

      {/* URL Checker */}
      <div className="rounded-xl border border-app-divider bg-app-elevated p-5">
        <form onSubmit={handleCheck} className="space-y-3">
          <label
            htmlFor="adblock-url-check"
            className="block font-display text-[15px] font-semibold text-app-ink-strong"
          >
            {t.adblockCheckLabel}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="adblock-url-check"
              type="text"
              value={testUrl}
              onChange={(e) => setTestUrl(e.target.value)}
              placeholder={t.adblockCheckPlaceholder}
              className="min-w-0 flex-1 rounded-lg border border-app-outline bg-app-field px-3.5 py-2 font-mono text-[13px] text-app-ink-strong placeholder:text-app-ink-soft focus-visible:outline-2 focus-visible:outline-app-accent"
            />
            <button
              type="submit"
              disabled={checking}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-app-accent px-5 py-2 text-[13px] font-semibold text-white whitespace-nowrap hover:opacity-90"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{t.adblockCheckBtn}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-app-ink-soft">
            <span>Thử nhanh:</span>
            {[
              'https://media1.admicro.vn/core/adm_tracking.js',
              'https://www.youtube.com/watch?v=M7lc1UVf-VE',
              'https://static.doubleclick.net/instream/ad_status.js',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setTestUrl(sample)}
                className="font-mono text-app-accent underline-offset-2 hover:underline"
              >
                {sample.replace('https://', '').slice(0, 32)}…
              </button>
            ))}
          </div>
        </form>

        {checkResult && (
          <div
            className={`mt-4 flex items-start gap-3 rounded-xl border p-3.5 ${
              checkResult.blocked
                ? 'border-[#ef5350]/40 bg-[#ef5350]/10'
                : 'border-app-green/40 bg-app-green/10'
            }`}
          >
            {checkResult.blocked ? (
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#ef5350]" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-app-green" />
            )}
            <div className="min-w-0">
              <p className="text-[13.5px] font-semibold text-app-ink-strong">
                {checkResult.blocked ? 'ĐÃ CHẶN' : 'CHO PHÉP'} ·{' '}
                <span className="font-mono">{checkResult.host || 'URL'}</span>
              </p>
              <p className="mt-0.5 text-[12.5px] text-app-ink-muted">{checkResult.reason}</p>
            </div>
          </div>
        )}
      </div>

      {/* Protection Modules */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-app-divider bg-app-elevated p-5">
          <h2 className="font-display text-[15px] font-semibold text-app-ink-strong">
            Mô-đun bảo vệ
          </h2>
          <div className="divide-y divide-app-divider">
            <ToggleLine
              label="Chặn quảng cáo &amp; JSON pruner YouTube"
              hint="Loại bỏ adSlots, playerAds và dùng trình phát youtube-nocookie.com"
              checked={config.blockYouTubeAds}
              onChange={(v) => onChange({ ...config, blockYouTubeAds: v })}
            />
            <ToggleLine
              label="Bộ lọc ABPVN (Việt Nam)"
              hint="Chặn admicro, eclick, adtima, popunder và banner tiếng Việt"
              checked={config.blockVietnameseAbpvn}
              onChange={(v) => onChange({ ...config, blockVietnameseAbpvn: v })}
            />
            <ToggleLine
              label="Chặn trình theo dõi &amp; phân tích"
              hint="Ngăn beacon đo lường, doubleclick và công cụ theo dõi bên thứ ba"
              checked={config.blockTrackers}
              onChange={(v) => onChange({ ...config, blockTrackers: v })}
            />
            <ToggleLine
              label="Chặn cửa sổ bật lên (Popups)"
              hint="Giữ an toàn trước quảng cáo chuyển hướng trong trình duyệt"
              checked={config.blockPopups}
              onChange={(v) => onChange({ ...config, blockPopups: v })}
            />
          </div>
        </div>

        {/* SponsorBlock */}
        <div className="space-y-3 rounded-xl border border-app-divider bg-app-elevated p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] font-semibold text-app-ink-strong">
              SponsorBlock (Tự động phát hiện đoạn tài trợ)
            </h2>
            <input
              type="checkbox"
              checked={config.sponsorBlockEnabled}
              onChange={(e) => onChange({ ...config, sponsorBlockEnabled: e.target.checked })}
              className="h-4 w-4 accent-[var(--ym-accent)]"
              aria-label="Bật SponsorBlock"
            />
          </div>
          <p className="text-[12.5px] text-app-ink-soft">
            Chọn loại phân đoạn muốn bỏ qua hoặc đánh dấu khi mở video:
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            {ALL_SPONSOR_CATS.map((cat) => (
              <label
                key={cat}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-app-divider bg-app-card px-3 py-2 text-[12.5px] text-app-ink"
              >
                <input
                  type="checkbox"
                  checked={config.sponsorCategories.includes(cat)}
                  onChange={() => toggleSponsorCategory(cat)}
                  className="h-3.5 w-3.5 accent-[var(--ym-accent)]"
                />
                <span>{sponsorCategoryLabel(cat, lang)}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Custom Domains */}
      <div className="space-y-3 rounded-xl border border-app-divider bg-app-elevated p-5">
        <h2 className="font-display text-[15px] font-semibold text-app-ink-strong">
          Danh sách tên miền chặn tùy chỉnh
        </h2>
        <form onSubmit={handleAddCustomDomain} className="flex gap-2">
          <input
            type="text"
            value={customDomain}
            onChange={(e) => setCustomDomain(e.target.value)}
            placeholder="Ví dụ: ads.example.com"
            className="min-w-0 flex-1 rounded-lg border border-app-outline bg-app-field px-3.5 py-2 font-mono text-[13px] text-app-ink-strong placeholder:text-app-ink-soft focus-visible:outline-2 focus-visible:outline-app-accent"
          />
          <button
            type="submit"
            disabled={!customDomain.trim()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-app-accent px-4 py-2 text-[13px] font-semibold text-white whitespace-nowrap disabled:opacity-45"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm</span>
          </button>
        </form>
        <ul className="divide-y divide-app-divider rounded-lg border border-app-divider bg-app-card">
          {config.customBlockedDomains.map((domain) => (
            <li key={domain} className="flex items-center justify-between px-3.5 py-2">
              <span className="font-mono text-[12.5px] text-app-ink">{domain}</span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...config,
                    customBlockedDomains: config.customBlockedDomains.filter((d) => d !== domain),
                  })
                }
                aria-label={`Xóa ${domain}`}
                className="rounded p-1 text-app-ink-soft hover:text-[#ef5350]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ToggleLine({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
      <div>
        <p className="text-[13.5px] font-medium text-app-ink-strong">{label}</p>
        <p className="text-[12px] text-app-ink-soft">{hint}</p>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 shrink-0 accent-[var(--ym-accent)]"
      />
    </label>
  );
}
