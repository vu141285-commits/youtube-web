import { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Download,
  FolderOpen,
  Heart,
  ListMusic,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import type { LibraryTab, MediaItem, UserPlaylist } from '../types/media';
import type { TranslationDict } from '../utils/i18n';
import { buildM3uPlaylist } from '../utils/player';
import { MediaThumbnail } from './MediaThumbnail';

interface LibraryPanelProps {
  t: TranslationDict;
  playlists: UserPlaylist[];
  liked: MediaItem[];
  watchLater: MediaItem[];
  localFiles: MediaItem[];
  currentItemId?: string;
  initialTab?: LibraryTab;
  onPlayList: (items: MediaItem[], startIndex?: number) => void;
  onCreatePlaylist: (name: string) => void;
  onDeletePlaylist: (id: string) => void;
  onRemoveFromPlaylist: (playlistId: string, itemId: string) => void;
  onToggleLike: (item: MediaItem) => void;
  onToggleWatchLater: (item: MediaItem) => void;
  onImportLocalFiles: (files: FileList) => void;
}

function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'audio/x-mpegurl;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function LibraryPanel({
  t,
  playlists,
  liked,
  watchLater,
  localFiles,
  currentItemId,
  initialTab,
  onPlayList,
  onCreatePlaylist,
  onDeletePlaylist,
  onRemoveFromPlaylist,
  onToggleLike,
  onToggleWatchLater,
  onImportLocalFiles,
}: LibraryPanelProps) {
  const [tab, setTab] = useState<LibraryTab>(initialTab ?? 'playlists');
  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedPlaylist = playlists.find((p) => p.id === selectedPlaylistId) ?? null;

  const tabs: Array<{ id: LibraryTab; label: string; count: number; icon: React.ReactNode }> = [
    { id: 'playlists', label: t.libPlaylists, count: playlists.length, icon: <ListMusic className="h-4 w-4" /> },
    { id: 'liked', label: t.libLiked, count: liked.length, icon: <Heart className="h-4 w-4" /> },
    { id: 'watchLater', label: t.libWatchLater, count: watchLater.length, icon: <Clock className="h-4 w-4" /> },
    { id: 'local', label: t.libLocal, count: localFiles.length, icon: <FolderOpen className="h-4 w-4" /> },
  ];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed);
    setNewPlaylistName('');
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold text-app-ink-strong">{t.navLibrary}</h1>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,video/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onImportLocalFiles(e.target.files);
                setTab('local');
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-app-accent px-4 py-2 text-[13px] font-semibold text-white whitespace-nowrap transition-opacity hover:opacity-90"
          >
            <FolderOpen className="h-4 w-4" />
            <span>{t.importLocal}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-app-divider pb-3">
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                if (item.id !== 'playlists') setSelectedPlaylistId(null);
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[var(--ym-accent-soft)] text-app-accent font-semibold'
                  : 'text-app-ink-muted hover:bg-app-card hover:text-app-ink-strong'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              <span className="font-mono text-[11.5px] tabular-nums opacity-75">
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === 'playlists' && (
        <div className="space-y-5">
          {selectedPlaylist ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <button
                    type="button"
                    onClick={() => setSelectedPlaylistId(null)}
                    className="text-[12.5px] font-medium text-app-accent hover:underline"
                  >
                    ← Quay lại danh sách phát
                  </button>
                  <h2 className="mt-1 font-display text-xl font-bold text-app-ink-strong">
                    {selectedPlaylist.name}
                  </h2>
                  <p className="text-[13px] text-app-ink-soft">
                    {selectedPlaylist.items.length} mục
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {selectedPlaylist.items.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => onPlayList(selectedPlaylist.items, 0)}
                        className="inline-flex items-center gap-2 rounded-lg bg-app-accent px-4 py-2 text-[13px] font-semibold text-white whitespace-nowrap"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        <span>{t.playAll}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            `${selectedPlaylist.name.replace(/[^\w\d-_]+/g, '_')}.m3u`,
                            buildM3uPlaylist(selectedPlaylist.name, selectedPlaylist.items)
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-app-outline px-3.5 py-2 text-[13px] font-medium text-app-ink whitespace-nowrap hover:bg-app-card"
                      >
                        <Download className="h-4 w-4" />
                        <span>{t.exportM3u}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {selectedPlaylist.items.length === 0 ? (
                <p className="rounded-xl border border-app-divider bg-app-elevated p-8 text-center text-[13.5px] text-app-ink-soft">
                  Danh sách phát này đang trống. Dùng menu ⋮ trên bất kỳ video nào để thêm bài.
                </p>
              ) : (
                <TrackTable
                  items={selectedPlaylist.items}
                  currentItemId={currentItemId}
                  onPlay={(idx) => onPlayList(selectedPlaylist.items, idx)}
                  onRemove={(item) => onRemoveFromPlaylist(selectedPlaylist.id, item.id)}
                />
              )}
            </div>
          ) : (
            <>
              <form onSubmit={handleCreate} className="flex max-w-md gap-2">
                <input
                  type="text"
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                  placeholder="Nhập tên danh sách phát mới…"
                  className="min-w-0 flex-1 rounded-lg border border-app-outline bg-app-field px-3.5 py-2 text-[13.5px] text-app-ink-strong placeholder:text-app-ink-soft focus-visible:outline-2 focus-visible:outline-app-accent"
                />
                <button
                  type="submit"
                  disabled={!newPlaylistName.trim()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-app-accent px-4 py-2 text-[13px] font-semibold text-white whitespace-nowrap disabled:opacity-45"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t.create}</span>
                </button>
              </form>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {playlists.map((pl) => (
                  <div
                    key={pl.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-app-divider bg-app-elevated p-4 transition-colors hover:border-app-outline"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedPlaylistId(pl.id)}
                      className="text-left"
                    >
                      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--ym-accent-soft)] text-app-accent">
                        <ListMusic className="h-6 w-6" />
                      </div>
                      <h3 className="truncate font-display text-[15px] font-semibold text-app-ink-strong">
                        {pl.name}
                      </h3>
                      <p className="mt-1 font-mono text-[12px] tabular-nums text-app-ink-soft">
                        {pl.items.length} mục
                      </p>
                    </button>

                    <div className="flex items-center justify-between border-t border-app-divider pt-3">
                      <button
                        type="button"
                        disabled={pl.items.length === 0}
                        onClick={() => onPlayList(pl.items, 0)}
                        className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-app-accent hover:underline disabled:opacity-40"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>{t.playAll}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePlaylist(pl.id)}
                        aria-label={`Xóa danh sách phát ${pl.name}`}
                        className="rounded-lg p-1.5 text-app-ink-soft hover:bg-app-card hover:text-[#ef5350]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'liked' &&
        (liked.length === 0 ? (
          <EmptyBox text={t.emptyLibraryLiked} />
        ) : (
          <TrackTable
            items={liked}
            currentItemId={currentItemId}
            onPlay={(idx) => onPlayList(liked, idx)}
            onRemove={onToggleLike}
          />
        ))}

      {tab === 'watchLater' &&
        (watchLater.length === 0 ? (
          <EmptyBox text={t.emptyLibraryWatchLater} />
        ) : (
          <TrackTable
            items={watchLater}
            currentItemId={currentItemId}
            onPlay={(idx) => onPlayList(watchLater, idx)}
            onRemove={onToggleWatchLater}
          />
        ))}

      {tab === 'local' &&
        (localFiles.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-xl border border-app-divider bg-app-elevated p-10 text-center">
            <FolderOpen className="h-10 w-10 text-app-ink-soft" />
            <p className="max-w-md text-[13.5px] leading-relaxed text-app-ink-soft">
              {t.emptyLibraryLocal}
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg bg-app-accent px-4 py-2 text-[13px] font-semibold text-white"
            >
              {t.importLocal}
            </button>
          </div>
        ) : (
          <TrackTable
            items={localFiles}
            currentItemId={currentItemId}
            onPlay={(idx) => onPlayList(localFiles, idx)}
          />
        ))}
    </section>
  );
}

function TrackTable({
  items,
  currentItemId,
  onPlay,
  onRemove,
}: {
  items: MediaItem[];
  currentItemId?: string;
  onPlay: (index: number) => void;
  onRemove?: (item: MediaItem) => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-app-divider bg-app-elevated">
      <ul className="divide-y divide-app-divider">
        {items.map((item, idx) => {
          const active = item.id === currentItemId;
          return (
            <li
              key={`${item.id}-${idx}`}
              className={`flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-app-card/70 ${
                active ? 'bg-[var(--ym-accent-soft)]' : ''
              }`}
            >
              <span className="w-6 text-right font-mono text-[12px] tabular-nums text-app-ink-soft">
                {idx + 1}
              </span>
              <button
                type="button"
                onClick={() => onPlay(idx)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <MediaThumbnail
                  item={item}
                  showDuration={false}
                  className="h-11 w-20 shrink-0 rounded-md border border-app-divider"
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-[13.5px] font-semibold ${
                      active ? 'text-app-accent' : 'text-app-ink-strong'
                    }`}
                  >
                    {item.title}
                  </p>
                  <p className="truncate text-[12px] text-app-ink-soft">{item.channel}</p>
                </div>
              </button>
              <span className="hidden font-mono text-[12px] tabular-nums text-app-ink-soft sm:inline">
                {item.durationLabel}
              </span>
              {onRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(item)}
                  aria-label={`Xóa ${item.title}`}
                  className="rounded-lg p-1.5 text-app-ink-soft hover:bg-app-card hover:text-[#ef5350]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function EmptyBox({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-app-divider bg-app-elevated p-10 text-center text-[13.5px] text-app-ink-soft">
      {text}
    </div>
  );
}
