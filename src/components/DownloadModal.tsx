import { useState } from 'react';
import { Download, ExternalLink, Headphones, Video, X } from 'lucide-react';
import type { DownloadTask, MediaItem } from '../types/media';
import type { TranslationDict } from '../utils/i18n';
import { MediaThumbnail } from './MediaThumbnail';

interface DownloadModalProps {
  item: MediaItem;
  t: TranslationDict;
  onAddTask: (task: DownloadTask) => void;
  onClose: () => void;
}

const AUDIO_FORMATS = [
  { format: 'm4a' as const, label: 'M4A (AAC)', quality: '256 kbps', est: '6,4 MB', note: 'Luồng âm thanh gốc' },
  { format: 'opus' as const, label: 'WebM (Opus)', quality: '160 kbps', est: '4,2 MB', note: 'Tối ưu băng thông' },
  { format: 'mp3' as const, label: 'MP3', quality: '320 kbps', est: '8,1 MB', note: 'Phát được trên mọi thiết bị' },
];

const VIDEO_FORMATS = [
  { format: 'mp4' as const, label: 'MP4', quality: '1080p HD', est: '68 MB', note: 'Tương thích tối đa' },
  { format: 'mp4' as const, label: 'MP4', quality: '720p', est: '34 MB', note: 'Cân bằng dung lượng' },
  { format: 'webm' as const, label: 'WebM (VP9)', quality: '1440p 2K', est: '112 MB', note: 'Chất lượng cao' },
];

export function DownloadModal({ item, t, onAddTask, onClose }: DownloadModalProps) {
  const [mode, setMode] = useState<'audio' | 'video'>('audio');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const options = mode === 'audio' ? AUDIO_FORMATS : VIDEO_FORMATS;
  const chosen = options[selectedIndex] ?? options[0];

  const handleConfirm = () => {
    const task: DownloadTask = {
      id: `dl-${item.id}-${Date.now()}`,
      item,
      mode,
      format: chosen.format,
      quality: chosen.quality,
      estimatedSizeLabel: chosen.est,
      progress: 100,
      status: 'ready',
      createdAt: Date.now(),
      note: item.source === 'local' ? 'Tệp cục bộ sẵn sàng' : 'Đã lưu cấu hình & liên kết tải',
    };
    onAddTask(task);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="download-modal-title"
    >
      <div className="w-full max-w-[520px] overflow-hidden rounded-2xl border border-app-outline bg-app-elevated shadow-2xl">
        <div className="flex items-center justify-between border-b border-app-divider px-5 py-4">
          <h2 id="download-modal-title" className="font-display text-lg font-bold text-app-ink-strong">
            {t.download} (FetchV)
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

        <div className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            <MediaThumbnail
              item={item}
              className="h-16 w-28 shrink-0 rounded-lg border border-app-divider"
            />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 font-display text-[14px] font-semibold text-app-ink-strong">
                {item.title}
              </p>
              <p className="mt-1 truncate text-[12px] text-app-ink-soft">
                {item.channel}
                <span className="mx-1.5 opacity-60">·</span>
                <span className="font-mono tabular-nums">{item.durationLabel}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-lg bg-app-card p-1">
            <button
              type="button"
              onClick={() => {
                setMode('audio');
                setSelectedIndex(0);
              }}
              className={`flex items-center justify-center gap-2 rounded-md py-2 text-[13px] font-medium transition-colors ${
                mode === 'audio'
                  ? 'bg-app-elevated text-app-ink-strong shadow-xs'
                  : 'text-app-ink-soft hover:text-app-ink-strong'
              }`}
            >
              <Headphones className="h-4 w-4" />
              <span>Chỉ âm thanh</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('video');
                setSelectedIndex(0);
              }}
              className={`flex items-center justify-center gap-2 rounded-md py-2 text-[13px] font-medium transition-colors ${
                mode === 'video'
                  ? 'bg-app-elevated text-app-ink-strong shadow-xs'
                  : 'text-app-ink-soft hover:text-app-ink-strong'
              }`}
            >
              <Video className="h-4 w-4" />
              <span>Video</span>
            </button>
          </div>

          <div className="space-y-1.5">
            {options.map((opt, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={`${opt.format}-${opt.quality}`}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-app-accent bg-[var(--ym-accent-soft)]'
                      : 'border-app-divider bg-app-card hover:border-app-outline'
                  }`}
                >
                  <div>
                    <p className="text-[13.5px] font-semibold text-app-ink-strong">
                      {opt.label} · {opt.quality}
                    </p>
                    <p className="text-[12px] text-app-ink-soft">{opt.note}</p>
                  </div>
                  <span className="font-mono text-[12px] tabular-nums text-app-ink-muted">
                    ~{opt.est}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-[12px] leading-relaxed text-app-ink-soft">
            Trên trình duyệt web, hệ thống lưu hàng đợi định dạng để bạn quản lý, xuất danh sách M3U/JSON hoặc mở bằng công cụ tải cục bộ YMusic Windows/Android (có FFmpeg).
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-app-divider px-5 py-3">
          {item.source !== 'local' ? (
            <a
              href={`https://www.youtube.com/watch?v=${encodeURIComponent(item.id)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-medium text-app-ink-muted hover:bg-app-card hover:text-app-ink-strong"
            >
              <ExternalLink className="h-4 w-4" />
              <span>{t.openOnYouTube}</span>
            </a>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3.5 py-2 text-[13px] font-medium text-app-ink-muted hover:bg-app-card hover:text-app-ink-strong"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex items-center gap-2 rounded-lg bg-app-accent px-4 py-2 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
            >
              <Download className="h-4 w-4" />
              <span>Thêm vào hàng đợi</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
