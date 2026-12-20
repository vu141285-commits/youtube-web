import { useState } from 'react';
import { Disc3, Music2 } from 'lucide-react';
import type { MediaItem } from '../types/media';

interface MediaThumbnailProps {
  item: MediaItem;
  className?: string;
  showDuration?: boolean;
}

export function MediaThumbnail({ item, className = '', showDuration = true }: MediaThumbnailProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-app-card ${className}`}>
      {!failed && item.thumbnail ? (
        <img
          src={item.thumbnail}
          alt={item.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-neutral-800 via-neutral-900 to-black text-neutral-400">
          {item.isMusic ? <Music2 className="h-7 w-7 opacity-75" /> : <Disc3 className="h-7 w-7 opacity-75" />}
          <span className="max-w-[85%] truncate px-2 text-xs font-medium text-neutral-300">
            {item.channel}
          </span>
        </div>
      )}

      {showDuration && item.durationLabel && (
        <span
          className={`pointer-events-none absolute right-2 bottom-2 rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-none tabular-nums ${
            item.isLive
              ? 'bg-[#d32f2f] text-white'
              : 'bg-black/80 text-white backdrop-blur-[2px]'
          }`}
        >
          {item.durationLabel}
        </span>
      )}
    </div>
  );
}
