import { useEffect, useRef, useState } from 'react';
import {
  AudioWaveform,
  FolderOpen,
  Headphones,
  Mic2,
  RotateCcw,
  Sliders,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { DspSettings, EqSettings, UiLanguage } from '../types/media';
import { audioEqEngine } from '../utils/audioEngine';
import type { TranslationDict } from '../utils/i18n';
import { DSP_CHANNELS, DSP_PRESETS, matchDspPresetId } from '../utils/player';

interface EqualizerModalProps {
  eq: EqSettings;
  stableVolume: boolean;
  lang: UiLanguage;
  t: TranslationDict;
  isLocalActive: boolean;
  onChange: (next: EqSettings) => void;
  onImportLocalFiles: (files: FileList) => void;
  onClose: () => void;
}

const PRESET_ICON: Record<string, React.ReactNode> = {
  event_speaker: <Volume2 className="h-4 w-4 shrink-0" />,
  super_bass: <AudioWaveform className="h-4 w-4 shrink-0" />,
  bolero_vocal: <Mic2 className="h-4 w-4 shrink-0" />,
  stage_3d: <Headphones className="h-4 w-4 shrink-0" />,
  flat: <RotateCcw className="h-4 w-4 shrink-0" />,
};

export function EqualizerModal({
  eq,
  stableVolume,
  lang,
  t,
  onChange,
  onImportLocalFiles,
  onClose,
}: EqualizerModalProps) {
  const [previewOn, setPreviewOn] = useState(() => audioEqEngine.isPreviewPlaying());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const dsp: DspSettings = eq.dsp ?? DSP_PRESETS[0].values;
  const matchedPreset = matchDspPresetId(dsp);

  useEffect(() => {
    return () => {
      audioEqEngine.stopPreview();
    };
  }, []);

  const handleClose = () => {
    audioEqEngine.stopPreview();
    setPreviewOn(false);
    onClose();
  };

  const togglePreview = () => {
    if (previewOn) {
      audioEqEngine.stopPreview();
      setPreviewOn(false);
    } else {
      audioEqEngine.startPreview(eq, stableVolume);
      setPreviewOn(true);
    }
  };

  const applyPreset = (id: string) => {
    const preset = DSP_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    onChange({
      ...eq,
      enabled: true,
      presetName: id,
      dsp: { ...preset.values },
    });
  };

  const updateChannel = (key: keyof DspSettings, value: number) => {
    const nextDsp: DspSettings = {
      ...dsp,
      [key]: Math.max(0, Math.min(100, Math.round(value))),
    };
    onChange({
      ...eq,
      dsp: nextDsp,
      presetName: matchDspPresetId(nextDsp),
    });
  };

  const handleReset = () => {
    const defaultPreset = DSP_PRESETS[0]; // Test Loa Sự Kiện (Mặc định)
    onChange({
      ...eq,
      enabled: true,
      presetName: defaultPreset.id,
      dsp: { ...defaultPreset.values },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="eq-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-[920px] flex-col overflow-hidden rounded-2xl border border-[#2c2c32] bg-[#16161a] text-[#ededf0] shadow-2xl">
        {/* Title Bar */}
        <div className="flex items-center justify-between border-b border-[#26262c] px-5 py-4 sm:px-7">
          <h2 id="eq-modal-title" className="font-display text-lg font-bold text-white">
            {t.equalizer}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label={t.close}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 overflow-y-auto px-5 py-5 sm:px-7">
          {/* DSP Section Header & Enable Switch */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Sliders className="h-4 w-4 shrink-0 text-[#ff2250]" />
              <span className="font-display text-[13.5px] font-bold tracking-wide text-[#ff2250] uppercase sm:text-[14.5px]">
                {lang === 'en'
                  ? 'DSP AUDIO EFFECTS ENGINE (FFMPEG REAL-TIME & EXPORT)'
                  : 'BỘ TỰ CHỈNH HIỆU ỨNG ÂM THANH DSP (FFMPEG REAL-TIME & EXPORT)'}
              </span>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2.5 text-[13.5px] font-medium text-neutral-200 select-none">
              <input
                type="checkbox"
                checked={eq.enabled}
                onChange={(e) => onChange({ ...eq, enabled: e.target.checked })}
                className="h-4 w-4 rounded accent-[#e51943]"
              />
              <span>{lang === 'en' ? 'Enable DSP Filter' : 'Kích hoạt bộ lọc DSP'}</span>
            </label>
          </div>

          {/* Presets Row */}
          <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
            <span className="text-[13px] font-medium text-neutral-300">
              {lang === 'en' ? 'Presets:' : 'Cấu hình mẫu (Presets):'}
            </span>
            {DSP_PRESETS.map((preset) => {
              const active = matchedPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#e51943] ${
                    active
                      ? 'border-[#e51943] bg-[#e51943]/15 text-white'
                      : 'border-[#32323a] bg-[#1e1e23] text-neutral-300 hover:border-[#474752] hover:text-white'
                  }`}
                >
                  <span className={active ? 'text-[#ff335c]' : 'text-neutral-400'}>
                    {PRESET_ICON[preset.id]}
                  </span>
                  <span>{lang === 'en' ? preset.labelEn : preset.labelVi}</span>
                </button>
              );
            })}
          </div>

          {/* 6-Channel Horizontal DSP Sliders */}
          <div className={`space-y-3 pt-1 transition-opacity ${eq.enabled ? 'opacity-100' : 'opacity-45'}`}>
            {DSP_CHANNELS.map((ch) => {
              const value = dsp[ch.key] ?? 0;
              const label = lang === 'en' ? ch.labelEn : ch.labelVi;
              return (
                <div
                  key={ch.key}
                  className="flex flex-col gap-2 rounded-xl border border-[#2a2a31] bg-[#1b1b20] px-4 py-3 sm:flex-row sm:items-center sm:gap-5"
                >
                  <label
                    htmlFor={`dsp-${ch.key}`}
                    className="shrink-0 text-[13.5px] font-semibold text-neutral-100 sm:w-[360px]"
                  >
                    {label}
                  </label>

                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <input
                      id={`dsp-${ch.key}`}
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      disabled={!eq.enabled}
                      value={value}
                      onChange={(e) => updateChannel(ch.key, Number(e.target.value))}
                      className="ym-dsp-slider min-w-0 flex-1"
                      style={{
                        backgroundImage: `linear-gradient(to right, #e51943 ${value}%, #36363f ${value}%)`,
                        backgroundSize: '100% 6px',
                        backgroundRepeat: 'no-repeat',
                        backgroundPosition: 'center',
                      }}
                    />
                    <span
                      className={`w-12 shrink-0 text-right font-mono text-[13.5px] font-semibold tabular-nums ${
                        value > 0 ? 'text-[#ff2a55]' : 'text-neutral-300'
                      }`}
                    >
                      {value}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tip */}
          <p className="pt-1 text-[12.5px] text-neutral-400">
            {lang === 'en'
              ? 'Tip: DSP configuration is synchronized between the live player and the 6-channel DSP download queue.'
              : 'Mẹo: Cấu hình DSP được đồng bộ giữa trình phát trực tiếp và tính năng tải về kèm DSP 6 kênh.'}
          </p>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#26262c] bg-[#141418] px-5 py-3.5 sm:px-7">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePreview}
              aria-pressed={previewOn}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors ${
                previewOn
                  ? 'border-[#e51943] bg-[#e51943] text-white'
                  : 'border-[#34343d] bg-[#1f1f25] text-neutral-200 hover:text-white'
              }`}
            >
              {previewOn ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span>
                {previewOn
                  ? lang === 'en'
                    ? 'Stop test'
                    : 'Dừng nghe thử'
                  : lang === 'en'
                    ? 'Test DSP'
                    : 'Nghe thử DSP'}
              </span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,video/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onImportLocalFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#34343d] bg-[#1f1f25] px-3 py-1.5 text-[12.5px] font-medium text-neutral-200 whitespace-nowrap hover:text-white"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>{lang === 'en' ? 'Open audio' : 'Mở tệp nhạc'}</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg px-4 py-2 text-[13.5px] font-medium text-neutral-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              {t.reset}
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg px-5 py-2 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#e51943]"
            >
              {t.ok}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
