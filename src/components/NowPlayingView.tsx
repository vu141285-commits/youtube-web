import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Headphones,
  Heart,
  ListPlus,
  Pause,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Video,
} from 'lucide-react';
import type { MediaItem, SponsorSegment } from '../types/media';
import type { TranslationDict } from '../utils/i18n';
import { formatDuration, sponsorCategoryLabel } from '../utils/player';
import { MediaThumbnail } from './MediaThumbnail';

interface NowPlayingViewProps {
  item: MediaItem;
  queue: MediaItem[];
  currentIndex: number;
  sponsorSegments: SponsorSegment[];
  sponsorBlockEnabled: boolean;
  isPlaying: boolean;
  audioOnly: boolean;
  isLiked: boolean;
  isWatchLater: boolean;
  eqPresetName: string;
  speed: number;
  lang: 'vi' | 'en';
  t: TranslationDict;
  onMinimize: () => void;
  onTogglePlay: () => void;
  onToggleAudioOnly: () => void;
  onToggleLike: (item: MediaItem) => void;
  onToggleWatchLater: (item: MediaItem) => void;
  onAddToPlaylist: (item: MediaItem) => void;
  onOpenDownload: (item: MediaItem) => void;
  onOpenEq: () => void;
  onSelectQueueIndex: (index: number) => void;
  onRemoveQueueIndex: (index: number) => void;
  onMoveQueueItem: (from: number, to: number) => void;
  localMediaSlot?: React.ReactNode;
}

export function NowPlayingView({
  item,
  queue,
  currentIndex,
  sponsorSegments,
  sponsorBlockEnabled,
  isPlaying,
  audioOnly,
  isLiked,
  isWatchLater,
  eqPresetName,
  speed,
  lang,
  t,
  onMinimize,
  onTogglePlay,
  onToggleAudioOnly,
  onToggleLike,
  onToggleWatchLater,
  onAddToPlaylist,
  onOpenDownload,
  onOpenEq,
  onSelectQueueIndex,
  onRemoveQueueIndex,
  onMoveQueueItem,
  localMediaSlot,
}: NowPlayingViewProps) {
  const [copied, setCopied] = useState(false);

  const isLocal = item.source === 'local';
  const ytEmbedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.id)}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1&playsinline=1`;

  const handleCopy = async () => {
    const url = isLocal ? item.title : `https://www.youtube.com/watch?v=${item.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col bg-app-surface"
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
    >
      {/* Header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-app-divider px-4 sm:px-6">
        <button
          type="button"
          onClick={onMinimize}
          className="inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13.5px] font-medium text-app-ink transition-colors hover:bg-app-card hover:text-app-ink-strong focus-visible:outline-2 focus-visible:outline-app-accent"
        >
          <ChevronDown className="h-5 w-5" />
          <span>{t.minimizePlayer}</span>
        </button>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-app-card p-0.5">
            <button
              type="button"
              onClick={() => audioOnly && onToggleAudioOnly()}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                !audioOnly
                  ? 'bg-app-elevated text-app-ink-strong shadow-xs'
                  : 'text-app-ink-soft hover:text-app-ink-strong'
              }`}
            >
              <Video className="h-3.5 w-3.5" />
              <span>{t.videoMode}</span>
            </button>
            <button
              type="button"
              onClick={() => !audioOnly && onToggleAudioOnly()}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                audioOnly
                  ? 'bg-app-elevated text-app-ink-strong shadow-xs'
                  : 'text-app-ink-soft hover:text-app-ink-strong'
              }`}
            >
              <Headphones className="h-3.5 w-3.5" />
              <span>{t.audioOnly}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        {/* Stage */}
        <div className="flex min-w-0 flex-1 flex-col gap-5 p-4 sm:p-6 lg:overflow-y-auto">
          <div className="relative mx-auto aspect-video w-full max-w-[960px] overflow-hidden rounded-2xl border border-app-divider bg-black">
            {isLocal ? (
              <div className="flex h-full w-full flex-col items-center justify-center p-6">
                {!audioOnly && localMediaSlot}
                {audioOnly && (
                  <div className="flex flex-col items-center gap-4 text-center">
                    <MediaThumbnail
                      item={item}
                      showDuration={false}
                      className="h-44 w-72 rounded-xl border border-white/10 shadow-2xl"
                    />
                    <button
                      type="button"
                      onClick={onTogglePlay}
                      className="inline-flex items-center gap-2 rounded-full bg-app-accent px-5 py-2.5 text-sm font-semibold text-white"
                    >
                      {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      <span>{isPlaying ? t.pause : t.play}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : audioOnly ? (
              <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-neutral-900 to-black p-6 text-center">
                {/* Keep iframe hidden-mounted for continuous audio playback */}
                <iframe
                  src={ytEmbedUrl}
                  title={item.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="pointer-events-none absolute h-1 w-1 opacity-0"
                />
                <MediaThumbnail
                  item={item}
                  showDuration={false}
                  className="aspect-video w-full max-w-[380px] rounded-xl border border-white/10 shadow-2xl"
                />
                <p className="mt-4 max-w-lg text-sm font-medium text-neutral-300">
                  Chế độ chỉ phát âm thanh qua YouTube Privacy Embed (youtube-nocookie.com)
                </p>
              </div>
            ) : (
              <iframe
                src={ytEmbedUrl}
                title={item.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="h-full w-full border-0"
              />
            )}
          </div>

          {/* Info & Action Row */}
          <div className="mx-auto flex w-full max-w-[960px] flex-col gap-4">
            <div>
              <h2 className="font-display text-xl font-bold leading-tight text-app-ink-strong sm:text-2xl [text-wrap:balance]">
                {item.title}
              </h2>
              <p className="mt-1.5 text-[13.5px] text-app-ink-soft">
                <span>{item.channel}</span>
                {item.viewsLabel && (
                  <>
                    <span className="mx-2 opacity-60">·</span>
                    <span>{item.viewsLabel}</span>
                  </>
                )}
                {item.publishedLabel && (
                  <>
                    <span className="mx-2 opacity-60">·</span>
                    <span>{item.publishedLabel}</span>
                  </>
                )}
                {speed !== 1 && (
                  <>
                    <span className="mx-2 opacity-60">·</span>
                    <span className="font-mono tabular-nums text-app-accent">{speed}×</span>
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-y border-app-divider py-3">
              <ActionBtn
                active={isLiked}
                onClick={() => onToggleLike(item)}
                icon={<Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />}
                label={isLiked ? t.liked : t.like}
              />
              <ActionBtn
                active={isWatchLater}
                onClick={() => onToggleWatchLater(item)}
                icon={<Clock className="h-4 w-4" />}
                label={isWatchLater ? t.savedWatchLater : t.watchLater}
              />
              <ActionBtn
                onClick={() => onAddToPlaylist(item)}
                icon={<ListPlus className="h-4 w-4" />}
                label={t.addToPlaylist}
              />
              <ActionBtn
                onClick={() => onOpenDownload(item)}
                icon={<Download className="h-4 w-4" />}
                label={t.download}
              />
              <ActionBtn
                onClick={onOpenEq}
                icon={<SlidersHorizontal className="h-4 w-4" />}
                label={`EQ · ${eqPresetName}`}
              />
              <ActionBtn
                onClick={handleCopy}
                icon={copied ? <Check className="h-4 w-4 text-app-green" /> : <Copy className="h-4 w-4" />}
                label={copied ? t.copied : t.copyLink}
              />
              {!isLocal && (
                <a
                  href={`https://www.youtube.com/watch?v=${encodeURIComponent(item.id)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-app-divider bg-app-elevated px-3.5 py-2 text-[13px] font-medium text-app-ink whitespace-nowrap transition-colors hover:bg-app-card hover:text-app-ink-strong"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>{t.openOnYouTube}</span>
                </a>
              )}
            </div>

            {/* SponsorBlock Segments Summary */}
            {!isLocal && (
              <div className="rounded-xl border border-app-divider bg-app-elevated p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[13.5px] font-semibold text-app-ink-strong">
                    <ShieldCheck className={`h-4 w-4 ${sponsorBlockEnabled ? 'text-app-green' : 'text-app-ink-soft'}`} />
                    <span>SponsorBlock</span>
                  </div>
                  <span className="text-[12px] text-app-ink-soft">
                    {sponsorBlockEnabled
                      ? sponsorSegments.length > 0
                        ? `${sponsorSegments.length} đoạn tài trợ / mở đầu được phát hiện`
                        : 'Không có đoạn tài trợ được báo cáo cho video này'
                      : 'Đang tắt trong mục Chặn quảng cáo'}
                  </span>
                </div>
                {sponsorBlockEnabled && sponsorSegments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] text-app-ink-muted">
                    {sponsorSegments.map((seg, i) => (
                      <div key={`${seg.UUID ?? seg.startTime}-${i}`} className="font-mono tabular-nums">
                        <span className="font-sans font-medium text-app-accent">
                          {sponsorCategoryLabel(seg.category, lang)}
                        </span>
                        <span className="mx-1.5 opacity-60">·</span>
                        <span>
                          {formatDuration(seg.startTime)}–{formatDuration(seg.endTime)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Up Next Queue Sidebar */}
        <aside className="flex w-full shrink-0 flex-col border-t border-app-divider bg-app-dim lg:w-[360px] lg:border-t-0 lg:border-l">
          <div className="flex items-center justify-between border-b border-app-divider px-4 py-3">
            <h2 className="font-display text-[15px] font-semibold text-app-ink-strong">
              {t.upNext}
            </h2>
            <span className="font-mono text-[12px] tabular-nums text-app-ink-soft">
              {currentIndex + 1} / {queue.length}
            </span>
          </div>

          <ul className="flex-1 divide-y divide-app-divider overflow-y-auto">
            {queue.map((qItem, idx) => {
              const active = idx === currentIndex;
              return (
                <li
                  key={`${qItem.id}-${idx}`}
                  className={`flex items-center gap-2.5 p-3 transition-colors ${
                    active ? 'bg-[var(--ym-accent-soft)]' : 'hover:bg-app-card/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectQueueIndex(idx)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <MediaThumbnail
                      item={qItem}
                      showDuration={false}
                      className="h-12 w-20 shrink-0 rounded-md border border-app-divider"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`line-clamp-2 text-[13px] font-semibold leading-snug ${
                          active ? 'text-app-accent' : 'text-app-ink-strong'
                        }`}
                      >
                        {qItem.title}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-app-ink-soft">
                        {qItem.channel}
                        <span className="mx-1 opacity-60">·</span>
                        <span className="font-mono tabular-nums">{qItem.durationLabel}</span>
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 flex-col gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveQueueItem(idx, idx - 1)}
                      aria-label="Di chuyển lên"
                      className="rounded p-1 text-app-ink-soft hover:bg-app-card hover:text-app-ink-strong disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === queue.length - 1}
                      onClick={() => onMoveQueueItem(idx, idx + 1)}
                      aria-label="Di chuyển xuống"
                      className="rounded p-1 text-app-ink-soft hover:bg-app-card hover:text-app-ink-strong disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveQueueIndex(idx)}
                    aria-label={`Xóa ${qItem.title} khỏi hàng đợi`}
                    className="rounded p-1.5 text-app-ink-soft hover:bg-app-card hover:text-[#ef5350]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </div>
  );
}

function ActionBtn({
  icon,
  label,
  active = false,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-app-accent ${
        active
          ? 'border-app-accent bg-[var(--ym-accent-soft)] text-app-accent'
          : 'border-app-divider bg-app-elevated text-app-ink hover:bg-app-card hover:text-app-ink-strong'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
