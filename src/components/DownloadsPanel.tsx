import { useState } from 'react';
import { Download, ExternalLink, FileJson, Trash2 } from 'lucide-react';
import type { DownloadTask, MediaItem } from '../types/media';
import type { TranslationDict } from '../utils/i18n';
import { extractYouTubeVideoId } from '../utils/player';
import { MediaThumbnail } from './MediaThumbnail';

interface DownloadsPanelProps {
  tasks: DownloadTask[];
  t: TranslationDict;
  onInspectItem: (item: MediaItem) => void;
  onRemoveTask: (id: string) => void;
  onClearAll: () => void;
}

export function DownloadsPanel({
  tasks,
  t,
  onInspectItem,
  onRemoveTask,
  onClearAll,
}: DownloadsPanelProps) {
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleInspect = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeVideoId(urlInput);
    if (!id) {
      setError('Liên kết YouTube không hợp lệ. Vui lòng dán dạng youtube.com/watch?v=... hoặc youtu.be/...');
      return;
    }
    setError(null);
    onInspectItem({
      id,
      title: `Video YouTube (${id})`,
      channel: 'YouTube',
      durationSec: 0,
      durationLabel: '—',
      viewsLabel: '',
      publishedLabel: '',
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      category: 'YouTube',
      source: 'youtube',
    });
    setUrlInput('');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'youtube-pro-download-queue.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-app-ink-strong">
            {t.navDownloads} (FetchV)
          </h1>
          <p className="mt-1 text-[13.5px] text-app-ink-soft">
            Quản lý định dạng M4A, MP3, Opus, MP4 và xuất danh sách cho công cụ FFmpeg / YMusic.
          </p>
        </div>
        {tasks.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-app-outline px-3.5 py-2 text-[13px] font-medium text-app-ink hover:bg-app-card"
            >
              <FileJson className="h-4 w-4" />
              <span>Xuất JSON</span>
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-app-outline px-3.5 py-2 text-[13px] font-medium text-app-ink-muted hover:bg-app-card hover:text-[#ef5350]"
            >
              <Trash2 className="h-4 w-4" />
              <span>Xóa tất cả</span>
            </button>
          </div>
        )}
      </div>

      {/* URL Inspector Form */}
      <form
        onSubmit={handleInspect}
        className="rounded-xl border border-app-divider bg-app-elevated p-4"
      >
        <label
          htmlFor="fetchv-url-input"
          className="mb-2 block text-[13px] font-semibold text-app-ink-strong"
        >
          {t.downloadsPasteLabel}
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="fetchv-url-input"
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={t.downloadsPastePlaceholder}
            className="min-w-0 flex-1 rounded-lg border border-app-outline bg-app-field px-3.5 py-2 text-[13.5px] text-app-ink-strong placeholder:text-app-ink-soft focus-visible:outline-2 focus-visible:outline-app-accent"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-app-accent px-4 py-2 text-[13px] font-semibold text-white whitespace-nowrap hover:opacity-90"
          >
            <Download className="h-4 w-4" />
            <span>{t.prepareDownload}</span>
          </button>
        </div>
        {error && <p className="mt-2 text-[12.5px] text-[#ef5350]">{error}</p>}
      </form>

      {tasks.length === 0 ? (
        <div className="rounded-xl border border-app-divider bg-app-elevated p-10 text-center text-[13.5px] text-app-ink-soft">
          {t.emptyDownloads}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-app-divider bg-app-elevated">
          <ul className="divide-y divide-app-divider">
            {tasks.map((task) => (
              <li key={task.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap">
                <MediaThumbnail
                  item={task.item}
                  showDuration={false}
                  className="h-14 w-24 shrink-0 rounded-lg border border-app-divider"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-[14px] font-semibold text-app-ink-strong">
                    {task.item.title}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-app-ink-soft">
                    <span className="font-mono uppercase">{task.format}</span>
                    <span className="mx-1.5 opacity-60">·</span>
                    <span className="font-mono tabular-nums">{task.quality}</span>
                    <span className="mx-1.5 opacity-60">·</span>
                    <span className="font-mono tabular-nums">~{task.estimatedSizeLabel}</span>
                  </p>
                  <p className="mt-0.5 text-[12px] text-app-green">
                    {task.note ?? 'Sẵn sàng'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {task.item.source !== 'local' && (
                    <a
                      href={`https://www.youtube.com/watch?v=${encodeURIComponent(task.item.id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t.openOnYouTube}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-app-ink-muted hover:bg-app-card hover:text-app-ink-strong"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemoveTask(task.id)}
                    aria-label={`Xóa ${task.item.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-app-ink-soft hover:bg-app-card hover:text-[#ef5350]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
