import { MoreVertical } from 'lucide-react';
import type { MediaItem } from '../types/media';

interface ShortsShelfProps {
  items: MediaItem[];
  title?: string;
  onPlay: (item: MediaItem) => void;
  onOpenMenu?: (item: MediaItem) => void;
}

export function ShortsIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#FF0033"
        d="M17.77 10.32l-1.2-.5L18 9.06a3.74 3.74 0 0 0-3.5-6.62L6 6.94a3.74 3.74 0 0 0 .23 6.74l1.2.49L6 14.93a3.75 3.75 0 0 0 3.5 6.63l8.5-4.5a3.74 3.74 0 0 0-.23-6.74z"
      />
      <path fill="#FFFFFF" d="M10 14.65v-5.3L15 12l-5 2.65z" />
    </svg>
  );
}

export function ShortsShelf({ items, title = 'Shorts', onPlay, onOpenMenu }: ShortsShelfProps) {
  if (items.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ShortsIcon className="h-6 w-6 shrink-0" />
          <h2 className="font-display text-[20px] font-bold tracking-tight text-app-ink-strong">
            {title}
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {items.slice(0, 5).map((item) => (
          <article key={item.id} className="group flex min-w-0 flex-col gap-2">
            <button
              type="button"
              onClick={() => onPlay(item)}
              className="relative aspect-[9/16] w-full overflow-hidden rounded-xl bg-app-card text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-accent"
            >
              <img
                src={item.thumbnail}
                alt={item.title}
                referrerPolicy="no-referrer"
                loading="lazy"
                className="h-full w-full scale-[1.36] object-cover transition-transform duration-300 group-hover:scale-[1.42]"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/65 to-transparent" />
            </button>

            <div className="flex min-w-0 items-start gap-1">
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onPlay(item)}
                  className="line-clamp-2 w-full text-left text-[13.5px] font-semibold leading-snug text-app-ink-strong transition-opacity hover:opacity-80"
                >
                  {item.title}
                </button>
                <p className="mt-0.5 truncate text-[12px] text-app-ink-soft">
                  {item.viewsLabel || item.channel}
                </p>
              </div>
              {onOpenMenu && (
                <button
                  type="button"
                  onClick={() => onOpenMenu(item)}
                  aria-label={`Thêm ${item.title} vào danh sách phát`}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-app-ink-soft hover:bg-app-card hover:text-app-ink-strong"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
