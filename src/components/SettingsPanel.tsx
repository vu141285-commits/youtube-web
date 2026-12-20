import { useState } from 'react';
import { Monitor, Moon, Sun, Trash2 } from 'lucide-react';
import type { AppSettings, ContentRegion, ThemeMode, UiLanguage } from '../types/media';
import type { TranslationDict } from '../utils/i18n';
import { ACCENT_PRESETS, normalizeHexAccent } from '../utils/player';

interface SettingsPanelProps {
  settings: AppSettings;
  t: TranslationDict;
  onChange: (next: AppSettings) => void;
  onResetAllData: () => void;
}

export function SettingsPanel({
  settings,
  t,
  onChange,
  onResetAllData,
}: SettingsPanelProps) {
  const [hexInput, setHexInput] = useState(settings.accentHex);

  const themes: Array<{ id: ThemeMode; label: string; icon: React.ReactNode }> = [
    { id: 'dark', label: t.settingsThemeDark, icon: <Moon className="h-4 w-4" /> },
    { id: 'light', label: t.settingsThemeLight, icon: <Sun className="h-4 w-4" /> },
    { id: 'amoled', label: t.settingsThemeAmoled, icon: <Monitor className="h-4 w-4" /> },
  ];

  const handleHexChange = (val: string) => {
    setHexInput(val);
    const cleaned = val.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
      onChange({ ...settings, accentHex: normalizeHexAccent(cleaned) });
    }
  };

  return (
    <section className="mx-auto max-w-[760px] space-y-6">
      <h1 className="font-display text-2xl font-bold text-app-ink-strong">{t.navSettings}</h1>

      {/* Appearance */}
      <div className="space-y-5 rounded-xl border border-app-divider bg-app-elevated p-5">
        <div>
          <h2 className="font-display text-[15px] font-semibold text-app-ink-strong">
            {t.settingsTheme}
          </h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {themes.map((th) => {
              const active = settings.theme === th.id;
              return (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => onChange({ ...settings, theme: th.id })}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'border-app-accent bg-[var(--ym-accent-soft)] text-app-accent font-semibold'
                      : 'border-app-divider bg-app-card text-app-ink hover:border-app-outline'
                  }`}
                >
                  {th.icon}
                  <span>{th.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-app-divider pt-5">
          <h2 className="font-display text-[15px] font-semibold text-app-ink-strong">
            {t.settingsAccent}
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            {ACCENT_PRESETS.map((preset) => {
              const selected = settings.accentHex.toUpperCase() === preset.hex.toUpperCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  title={preset.name}
                  aria-label={`${t.settingsAccent} ${preset.name}`}
                  onClick={() => {
                    onChange({ ...settings, accentHex: preset.hex });
                    setHexInput(preset.hex);
                  }}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform hover:scale-105 ${
                    selected ? 'border-app-ink-strong scale-105' : 'border-transparent'
                  }`}
                >
                  <span
                    className="h-6 w-6 rounded-full"
                    style={{ backgroundColor: preset.hex }}
                  />
                </button>
              );
            })}

            <input
              type="text"
              value={hexInput}
              onChange={(e) => handleHexChange(e.target.value)}
              aria-label="Mã màu hex"
              className="ml-2 w-28 rounded-lg border border-app-outline bg-app-field px-3 py-1.5 font-mono text-[13px] text-app-ink-strong uppercase focus-visible:outline-2 focus-visible:outline-app-accent"
            />
          </div>
        </div>
      </div>

      {/* Locale */}
      <div className="grid gap-4 rounded-xl border border-app-divider bg-app-elevated p-5 sm:grid-cols-2">
        <label className="space-y-2">
          <span className="block font-display text-[14px] font-semibold text-app-ink-strong">
            {t.settingsLanguage}
          </span>
          <select
            value={settings.language}
            onChange={(e) => onChange({ ...settings, language: e.target.value as UiLanguage })}
            className="w-full rounded-lg border border-app-outline bg-app-field px-3 py-2 text-[13.5px] text-app-ink-strong focus-visible:outline-2 focus-visible:outline-app-accent"
          >
            <option value="vi">Tiếng Việt</option>
            <option value="en">English</option>
          </select>
        </label>

        <label className="space-y-2">
          <span className="block font-display text-[14px] font-semibold text-app-ink-strong">
            {t.settingsRegion}
          </span>
          <select
            value={settings.region}
            onChange={(e) => onChange({ ...settings, region: e.target.value as ContentRegion })}
            className="w-full rounded-lg border border-app-outline bg-app-field px-3 py-2 text-[13.5px] text-app-ink-strong focus-visible:outline-2 focus-visible:outline-app-accent"
          >
            <option value="VN">Việt Nam (VN)</option>
            <option value="US">United States (US)</option>
            <option value="JP">Japan (JP)</option>
            <option value="KR">South Korea (KR)</option>
            <option value="GB">United Kingdom (GB)</option>
          </select>
        </label>
      </div>

      {/* Playback */}
      <div className="divide-y divide-app-divider rounded-xl border border-app-divider bg-app-elevated px-5">
        <label className="flex cursor-pointer items-center justify-between gap-4 py-4">
          <div>
            <p className="text-[14px] font-semibold text-app-ink-strong">
              {t.settingsAudioOnlyDefault}
            </p>
            <p className="text-[12.5px] text-app-ink-soft">
              Tiết kiệm băng thông khi nghe nhạc nền trong trình duyệt
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.audioOnlyDefault}
            onChange={(e) => onChange({ ...settings, audioOnlyDefault: e.target.checked })}
            className="h-4 w-4 accent-[var(--ym-accent)]"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-4 py-4">
          <div>
            <p className="text-[14px] font-semibold text-app-ink-strong">
              {t.settingsAutoplay}
            </p>
            <p className="text-[12.5px] text-app-ink-soft">
              Tự động chuyển sang bài kế tiếp khi tệp cục bộ kết thúc
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.autoplayNext}
            onChange={(e) => onChange({ ...settings, autoplayNext: e.target.checked })}
            className="h-4 w-4 accent-[var(--ym-accent)]"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-4 py-4">
          <div>
            <p className="text-[14px] font-semibold text-app-ink-strong">
              {t.settingsStableVolume}
            </p>
            <p className="text-[12.5px] text-app-ink-soft">
              Cân bằng âm lượng giữa đoạn nhỏ và lớn qua bộ nén Web Audio (tệp cục bộ)
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.stableVolume}
            onChange={(e) => onChange({ ...settings, stableVolume: e.target.checked })}
            className="h-4 w-4 accent-[var(--ym-accent)]"
          />
        </label>
      </div>

      {/* Data */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-app-divider bg-app-elevated p-5">
        <div>
          <h2 className="font-display text-[15px] font-semibold text-app-ink-strong">
            {t.settingsData}
          </h2>
          <p className="mt-0.5 text-[12.5px] text-app-ink-soft">
            Xóa toàn bộ playlist, lịch sử, cài đặt và đặt lại về mặc định.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetAllData}
          className="inline-flex items-center gap-2 rounded-lg border border-[#ef5350]/50 px-4 py-2 text-[13px] font-semibold text-[#ef5350] whitespace-nowrap hover:bg-[#ef5350]/10"
        >
          <Trash2 className="h-4 w-4" />
          <span>{t.clearAllData}</span>
        </button>
      </div>
    </section>
  );
}
