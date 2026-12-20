import { useEffect, useRef, useState } from 'react';
import {
  ChevronUp,
  Gauge,
  Moon,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { LoopMode, MediaItem } from '../types/media';
import type { TranslationDict } from '../utils/i18n';
import { formatDuration } from '../utils/player';
import { MediaThumbnail } from './MediaThumbnail';

interface PlayerBarProps {
  item: MediaItem;
  t: TranslationDict;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  loopMode: LoopMode;
  speed: number;
  sleepRemainingSec: number | null;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleShuffle: () => void;
  onCycleLoop: () => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onOpenEq: () => void;
  onSpeedChange: (speed: number) => void;
  onSetSleepTimer: (minutes: number | null) => void;
  onExpand: () => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 1.75, 2];
const SLEEP_OPTIONS = [15, 30, 45, 60];

export function PlayerBar({
  item,
  t,
  isPlaying,
  currentTime,
  duration,
  volume,
  muted,
  shuffle,
  loopMode,
  speed,
  sleepRemainingSec,
  onTogglePlay,
  onPrev,
  onNext,
  onToggleShuffle,
  onCycleLoop,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onOpenEq,
  onSpeedChange,
  onSetSleepTimer,
  onExpand,
}: PlayerBarProps) {
  const [speedOpen, setSpeedOpen] = useState(false);
  const [sleepOpen, setSleepOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!speedOpen && !sleepOpen) return;
    const close = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setSpeedOpen(false);
        setSleepOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [speedOpen, sleepOpen]);

  const effectiveDuration = duration > 0 ? duration : item.durationSec;
  const loopLabel =
    loopMode === 'one' ? t.repeatOne : loopMode === 'all' ? t.repeatAll : t.repeatOff;

  return (
    <footer
      aria-label={t.expandPlayer}
      className="z-30 shrink-0 border-t border-app-divider bg-app-dim px-3 py-2 sm:px-4"
    >
      <div className="mx-auto flex items-center gap-3 md:gap-4">
        {/* Left: Track Info */}
        <button
          type="button"
          onClick={onExpand}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1 text-left transition-colors hover:bg-app-card focus-visible:outline-2 focus-visible:outline-app-accent md:w-[280px] md:flex-none lg:w-[320px]"
        >
          <MediaThumbnail
            item={item}
            showDuration={false}
            className="h-11 w-16 shrink-0 rounded-md border border-app-divider"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[13.5px] font-semibold text-app-ink-strong">
              {item.title}
            </p>
            <p className="truncate text-[12px] text-app-ink-soft">{item.channel}</p>
          </div>
          <ChevronUp className="hidden h-4 w-4 shrink-0 text-app-ink-soft sm:block" />
        </button>

        {/* Center: Transport & Seek */}
        <div className="flex flex-col items-center gap-1 md:flex-1">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label={t.shuffle}
              aria-pressed={shuffle}
              className={`hidden h-8 w-8 items-center justify-center rounded-lg transition-colors sm:flex focus-visible:outline-2 focus-visible:outline-app-accent ${
                shuffle ? 'text-app-accent' : 'text-app-ink-muted hover:text-app-ink-strong'
              }`}
            >
              <Shuffle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onPrev}
              aria-label={t.previous}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-app-ink-muted transition-colors hover:text-app-ink-strong focus-visible:outline-2 focus-visible:outline-app-accent"
            >
              <SkipBack className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? t.pause : t.play}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-app-ink-strong text-[var(--ym-on-ink)] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-accent"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label={t.next}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-app-ink-muted transition-colors hover:text-app-ink-strong focus-visible:outline-2 focus-visible:outline-app-accent"
            >
              <SkipForward className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={onCycleLoop}
              aria-label={loopLabel}
              className={`hidden h-8 w-8 items-center justify-center rounded-lg transition-colors sm:flex focus-visible:outline-2 focus-visible:outline-app-accent ${
                loopMode !== 'none'
                  ? 'text-app-accent'
                  : 'text-app-ink-muted hover:text-app-ink-strong'
              }`}
            >
              {loopMode === 'one' ? (
                <Repeat1 className="h-4 w-4" />
              ) : (
                <Repeat className="h-4 w-4" />
              )}
            </button>
          </div>

          <div className="hidden w-full max-w-[520px] items-center gap-2 md:flex">
            <span className="w-10 text-right font-mono text-[11px] text-app-ink-soft tabular-nums">
              {formatDuration(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={effectiveDuration > 0 ? effectiveDuration : 100}
              step={1}
              value={effectiveDuration > 0 ? Math.min(currentTime, effectiveDuration) : 0}
              disabled={effectiveDuration <= 0 || item.isLive}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Thanh thời gian phát"
              className="ym-slider h-4 flex-1 disabled:opacity-40"
              style={{
                backgroundImage:
                  effectiveDuration > 0
                    ? `linear-gradient(to right, var(--ym-accent) ${(Math.min(currentTime, effectiveDuration) / effectiveDuration) * 100}%, var(--ym-outline) ${(Math.min(currentTime, effectiveDuration) / effectiveDuration) * 100}%)`
                    : 'linear-gradient(to right, var(--ym-outline), var(--ym-outline))',
                backgroundSize: '100% 4px',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
              }}
            />
            <span className="w-10 font-mono text-[11px] text-app-ink-soft tabular-nums">
              {item.isLive ? 'LIVE' : formatDuration(effectiveDuration)}
            </span>
          </div>
        </div>

        {/* Right: Audio FX, Sleep Timer, Volume */}
        <div
          ref={popoverRef}
          className="relative hidden items-center justify-end gap-1 lg:flex lg:w-[290px]"
        >
          <button
            type="button"
            onClick={onOpenEq}
            aria-label={t.equalizer}
            title={t.equalizer}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-app-ink-muted transition-colors hover:bg-app-card hover:text-app-ink-strong focus-visible:outline-2 focus-visible:outline-app-accent"
          >
            <SlidersHorizontal className="h-[17px] w-[17px]" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setSpeedOpen((p) => !p);
                setSleepOpen(false);
              }}
              aria-label={t.speed}
              title={t.speed}
              className={`flex h-8 items-center gap-1 rounded-lg px-2 text-[12px] font-mono tabular-nums transition-colors hover:bg-app-card focus-visible:outline-2 focus-visible:outline-app-accent ${
                speed !== 1 ? 'text-app-accent font-semibold' : 'text-app-ink-muted hover:text-app-ink-strong'
              }`}
            >
              <Gauge className="h-4 w-4" />
              <span>{speed}×</span>
            </button>
            {speedOpen && (
              <div className="absolute right-0 bottom-10 z-40 w-32 rounded-xl border border-app-outline bg-app-elevated p-1 shadow-xl">
                {SPEED_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      onSpeedChange(opt);
                      setSpeedOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-mono text-[12.5px] tabular-nums ${
                      speed === opt
                        ? 'bg-[var(--ym-accent-soft)] text-app-accent font-semibold'
                        : 'text-app-ink hover:bg-app-card'
                    }`}
                  >
                    <span>{opt}×</span>
                    {opt === 1 && <span className="font-sans text-[11px] opacity-70">Chuẩn</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setSleepOpen((p) => !p);
                setSpeedOpen(false);
              }}
              aria-label={t.sleepTimer}
              title={t.sleepTimer}
              className={`flex h-8 items-center gap-1 rounded-lg px-2 text-[12px] font-mono tabular-nums transition-colors hover:bg-app-card focus-visible:outline-2 focus-visible:outline-app-accent ${
                sleepRemainingSec !== null
                  ? 'text-app-accent font-semibold'
                  : 'text-app-ink-muted hover:text-app-ink-strong'
              }`}
            >
              <Moon className="h-4 w-4" />
              {sleepRemainingSec !== null && (
                <span>{Math.ceil(sleepRemainingSec / 60)}p</span>
              )}
            </button>
            {sleepOpen && (
              <div className="absolute right-0 bottom-10 z-40 w-40 rounded-xl border border-app-outline bg-app-elevated p-1.5 shadow-xl">
                <p className="px-2 py-1 text-[11.5px] font-semibold text-app-ink-soft">
                  {t.sleepTimer}
                </p>
                {SLEEP_OPTIONS.map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => {
                      onSetSleepTimer(min);
                      setSleepOpen(false);
                    }}
                    className="flex w-full rounded-lg px-2.5 py-1.5 text-left text-[13px] text-app-ink hover:bg-app-card"
                  >
                    {min} phút
                  </button>
                ))}
                {sleepRemainingSec !== null && (
                  <>
                    <div className="my-1 border-t border-app-divider" />
                    <button
                      type="button"
                      onClick={() => {
                        onSetSleepTimer(null);
                        setSleepOpen(false);
                      }}
                      className="flex w-full rounded-lg px-2.5 py-1.5 text-left text-[13px] text-[#ef5350] hover:bg-app-card"
                    >
                      Tắt hẹn giờ
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted || volume === 0 ? t.unmute : t.mute}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-app-ink-muted transition-colors hover:bg-app-card hover:text-app-ink-strong focus-visible:outline-2 focus-visible:outline-app-accent"
          >
            {muted || volume === 0 ? (
              <VolumeX className="h-[17px] w-[17px]" />
            ) : (
              <Volume2 className="h-[17px] w-[17px]" />
            )}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={muted ? 0 : volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            aria-label="Âm lượng"
            className="ym-slider h-4 w-24"
            style={{
              backgroundImage: `linear-gradient(to right, var(--ym-accent) ${(muted ? 0 : volume) * 100}%, var(--ym-outline) ${(muted ? 0 : volume) * 100}%)`,
              backgroundSize: '100% 4px',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center',
            }}
          />
        </div>
      </div>
    </footer>
  );
}
