import { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import type { MediaItem, UserPlaylist } from '../types/media';
import type { TranslationDict } from '../utils/i18n';

interface PlaylistModalProps {
  item: MediaItem;
  playlists: UserPlaylist[];
  t: TranslationDict;
  onToggleItemInPlaylist: (playlistId: string, item: MediaItem) => void;
  onCreatePlaylist: (name: string, firstItem?: MediaItem) => void;
  onClose: () => void;
}

export function PlaylistModal({
  item,
  playlists,
  t,
  onToggleItemInPlaylist,
  onCreatePlaylist,
  onClose,
}: PlaylistModalProps) {
  const [newName, setNewName] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed, item);
    setNewName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="playlist-modal-title"
    >
      <div className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-app-outline bg-app-elevated shadow-2xl">
        <div className="flex items-center justify-between border-b border-app-divider px-5 py-4">
          <h2 id="playlist-modal-title" className="font-display text-lg font-bold text-app-ink-strong">
            {t.addToPlaylist}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-app-ink-soft hover:bg-app-card hover:text-app-ink-strong"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-72 space-y-1.5 overflow-y-auto p-4">
          {playlists.length === 0 ? (
            <p className="py-4 text-center text-[13px] text-app-ink-soft">
              Chưa có danh sách phát nào. Hãy tạo mới bên dưới.
            </p>
          ) : (
            playlists.map((pl) => {
              const exists = pl.items.some((x) => x.id === item.id);
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onToggleItemInPlaylist(pl.id, item)}
                  className="flex w-full items-center justify-between rounded-xl border border-app-divider bg-app-card px-3.5 py-2.5 text-left transition-colors hover:border-app-outline"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-app-ink-strong">
                      {pl.name}
                    </p>
                    <p className="font-mono text-[11.5px] tabular-nums text-app-ink-soft">
                      {pl.items.length} mục
                    </p>
                  </div>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                      exists
                        ? 'border-app-accent bg-app-accent text-white'
                        : 'border-app-outline text-transparent'
                    }`}
                  >
                    <Check className="h-4 w-4" />
                  </span>
                </button>
              );
            })
          )}
        </div>

        <form onSubmit={handleCreate} className="flex gap-2 border-t border-app-divider p-4">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Tên danh sách phát mới…"
            className="min-w-0 flex-1 rounded-lg border border-app-outline bg-app-field px-3 py-2 text-[13.5px] text-app-ink-strong placeholder:text-app-ink-soft focus-visible:outline-2 focus-visible:outline-app-accent"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-app-accent px-3.5 py-2 text-[13px] font-semibold text-white whitespace-nowrap disabled:opacity-45"
          >
            <Plus className="h-4 w-4" />
            <span>{t.create}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
