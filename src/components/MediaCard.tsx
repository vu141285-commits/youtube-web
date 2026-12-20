import { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Download,
  Heart,
  ListEnd,
  ListPlus,
  MoreVertical,
  Play,
  SkipForward,
} from 'lucide-react';
import type { MediaItem } from '../types/media';
import type { TranslationDict } from '../utils/i18n';
import { ChannelAvatar } from './ChannelAvatar';
import { MediaThumbnail } from './MediaThumbnail';

interface MediaCardProps {
  item: MediaItem;
  t: TranslationDict;
  isCurrent: boolean;
  isLiked: boolean;
  isWatchLater: boolean;
  onPlay: (item: MediaItem) => void;
  onPlayNext: (item: MediaItem) => void;
  onAddToQueue: (item: MediaItem) => void;
  onToggleLike: (item: MediaItem) => void;
  onToggleWatchLater: (item: MediaItem) => void;
  onAddToPlaylist: (item: MediaItem) => void;
  onOpenDownload: (item: MediaItem) => void;
}

export function MediaCard({
  item,
  t,
  isCurrent,
  isLiked,
  isWatchLater,
  onPlay,
  onPlayNext,
  onAddToQueue,
  onToggleLike,
  onToggleWatchLater,
  onAddToPlaylist,
  onOpenDownload,
}: MediaCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  return (
    <article className="group flex min-w-0 flex-col gap-3">
      <button
        type="button"
        onClick={() => onPlay(item)}
        aria-label={`${t.play} ${item.title}`}
        className={`relative block w-full overflow-hidden rounded-xl text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-accent ${
          isCurrent ? 'ring-2 ring-app-accent' : ''
        }`}
      >
        <MediaThumbnail item={item} className="aspect-video w-full" />
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-200 group-hover:bg-black/25 group-hover:opacity-100"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/75 text-white shadow-lg transition-transform duration-200 group-hover:scale-105">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </span>
        </span>
      </button>

      <div className="flex min-w-0 items-start gap-3">
        <ChannelAvatar name={item.channel} size={36} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onPlay(item)}
            className="line-clamp-2 w-full text-left font-display text-[15px] font-semibold leading-[1.35] text-app-ink-strong transition-colors hover:opacity-80 focus-visible:outline-2 focus-visible:outline-app-accent"
          >
            {item.title}
          </button>
          <p className="mt-1 flex flex-wrap items-center gap-x-1 text-[12.5px] font-normal leading-snug text-app-ink-muted">
            <span className="truncate max-w-full">{item.channel}</span>
            {item.viewsLabel && (
              <>
                <span aria-hidden="true" className="opacity-60">
                  ·
                </span>
                <span className="whitespace-nowrap">{item.viewsLabel}</span>
              </>
            )}
            {item.publishedLabel && (
              <>
                <span aria-hidden="true" className="opacity-60">
                  ·
                </span>
                <span className="whitespace-nowrap">{item.publishedLabel}</span>
              </>
            )}
          </p>
        </div>

        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            aria-label={`${t.addToPlaylist} — ${item.title}`}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-app-ink-soft transition-colors hover:bg-app-card hover:text-app-ink-strong focus-visible:outline-2 focus-visible:outline-app-accent"
          >
            <MoreVertical className="h-4 w-4" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 z-30 mt-1 w-52 overflow-hidden rounded-xl border border-app-outline bg-app-elevated py-1 shadow-xl"
            >
              <MenuAction
                icon={<Play className="h-4 w-4" />}
                label={t.play}
                onClick={() => {
                  onPlay(item);
                  setMenuOpen(false);
                }}
              />
              <MenuAction
                icon={<SkipForward className="h-4 w-4" />}
                label={t.queueNext}
                onClick={() => {
                  onPlayNext(item);
                  setMenuOpen(false);
                }}
              />
              <MenuAction
                icon={<ListEnd className="h-4 w-4" />}
                label={t.queueLast}
                onClick={() => {
                  onAddToQueue(item);
                  setMenuOpen(false);
                }}
              />
              <div className="my-1 border-t border-app-divider" />
              <MenuAction
                icon={<Heart className={`h-4 w-4 ${isLiked ? 'fill-app-accent text-app-accent' : ''}`} />}
                label={isLiked ? t.liked : t.like}
                onClick={() => {
                  onToggleLike(item);
                  setMenuOpen(false);
                }}
              />
              <MenuAction
                icon={<Clock className={`h-4 w-4 ${isWatchLater ? 'text-app-accent' : ''}`} />}
                label={isWatchLater ? t.savedWatchLater : t.watchLater}
                onClick={() => {
                  onToggleWatchLater(item);
                  setMenuOpen(false);
                }}
              />
              <MenuAction
                icon={<ListPlus className="h-4 w-4" />}
                label={t.addToPlaylist}
                onClick={() => {
                  onAddToPlaylist(item);
                  setMenuOpen(false);
                }}
              />
              <div className="my-1 border-t border-app-divider" />
              <MenuAction
                icon={<Download className="h-4 w-4" />}
                label={t.download}
                onClick={() => {
                  onOpenDownload(item);
                  setMenuOpen(false);
                }}
              />
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function MenuAction({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] font-medium text-app-ink transition-colors hover:bg-app-card hover:text-app-ink-strong"
    >
      <span className="text-app-ink-soft">{icon}</span>
      <span className="truncate">{label}</span>
    </button>
  );
}
