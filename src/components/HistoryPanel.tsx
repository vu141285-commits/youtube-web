import { Play, Trash2 } from 'lucide-react';
import type { HistoryEntry, MediaItem } from '../types/media';
import type { TranslationDict } from '../utils/i18n';
import { MediaThumbnail } from './MediaThumbnail';

interface HistoryPanelProps {
  entries: HistoryEntry[];
  t: TranslationDict;
  onPlay: (item: MediaItem) => void;
  onRemoveEntry: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryPanel({
  entries,
  t,
  onPlay,
  onRemoveEntry,
  onClearAll,
}: HistoryPanelProps) {
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-app-ink-strong">{t.navHistory}</h1>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-app-outline px-3.5 py-2 text-[13px] font-medium text-app-ink-muted hover:bg-app-card hover:text-[#ef5350]"
          >
            <Trash2 className="h-4 w-4" />
            <span>{t.clearHistory}</span>
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-app-divider bg-app-elevated p-10 text-center text-[13.5px] text-app-ink-soft">
          {t.emptyHistory}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-app-divider bg-app-elevated">
          <ul className="divide-y divide-app-divider">
            {entries.map((entry) => (
              <li
                key={entry.item.id}
                className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-app-card/60"
              >
                <button
                  type="button"
                  onClick={() => onPlay(entry.item)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <MediaThumbnail
                    item={entry.item}
                    className="h-14 w-24 shrink-0 rounded-lg border border-app-divider"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[14px] font-semibold text-app-ink-strong">
                      {entry.item.title}
                    </p>
                    <p className="mt-0.5 truncate text-[12.5px] text-app-ink-soft">
                      {entry.item.channel}
                      <span className="mx-1.5 opacity-60">·</span>
                      <span className="font-mono tabular-nums">{entry.playCount} lượt phát</span>
                      <span className="mx-1.5 opacity-60">·</span>
                      <span className="font-mono tabular-nums">
                        {new Date(entry.playedAt).toLocaleString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          day: '2-digit',
                          month: '2-digit',
                        })}
                      </span>
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onPlay(entry.item)}
                  aria-label={`${t.play} ${entry.item.title}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-app-ink-muted hover:bg-app-card hover:text-app-accent"
                >
                  <Play className="h-4 w-4 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveEntry(entry.item.id)}
                  aria-label={`Xóa ${entry.item.title} khỏi lịch sử`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-app-ink-soft hover:bg-app-card hover:text-[#ef5350]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
