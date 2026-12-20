import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Download,
  FolderOpen,
  History,
  Home,
  ListVideo,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  ThumbsUp,
  UserSquare2,
  X,
} from 'lucide-react';
import type { AppSection, LibraryTab } from '../types/media';
import type { TranslationDict } from '../utils/i18n';
import { ChannelAvatar } from './ChannelAvatar';
import { ShortsIcon } from './ShortsShelf';

interface SidebarProps {
  active: AppSection;
  activeLibraryTab?: LibraryTab;
  shortsActive?: boolean;
  onSelect: (section: AppSection, libraryTab?: LibraryTab) => void;
  onSelectShorts: () => void;
  onSelectChannel: (channelName: string) => void;
  onOpenEq: () => void;
  t: TranslationDict;
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  downloadCount: number;
  adBlockEnabled: boolean;
  regionLabel?: string;
}

const SUBSCRIBED_CHANNELS = [
  'POPS Kids',
  'Lofi Girl',
  'NTD Audio',
  'Vũ Sỹ Trường',
  'BTL_MUSIC',
  'Studio Sessions',
  'Analog Waves',
];

export function BrandLogo({
  compact = false,
  regionLabel = 'VN',
}: {
  compact?: boolean;
  regionLabel?: string;
}) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
      <svg viewBox="0 0 28 20" className="h-[20px] w-[28px] shrink-0" aria-hidden="true">
        <rect x="0" y="0" width="28" height="20" rx="5" fill="#FF0033" />
        <path d="M11.2 5.6 L19.2 10 L11.2 14.4 Z" fill="#FFFFFF" />
      </svg>
      {!compact && (
        <span className="inline-flex items-start gap-0.5 font-display text-[19px] font-bold tracking-tighter text-app-ink-strong leading-none">
          <span>YouTube</span>
          <span className="ml-0.5 mt-[1px] font-sans text-[10px] font-medium text-app-ink-soft">
            {regionLabel}
          </span>
        </span>
      )}
    </span>
  );
}

export function Sidebar({
  active,
  activeLibraryTab,
  shortsActive = false,
  onSelect,
  onSelectShorts,
  onSelectChannel,
  onOpenEq,
  t,
  collapsed,
  mobileOpen,
  onCloseMobile,
  downloadCount,
  adBlockEnabled,
  regionLabel = 'VN',
}: SidebarProps) {
  const [showAllSubs, setShowAllSubs] = useState(false);
  const visibleSubs = showAllSubs ? SUBSCRIBED_CHANNELS : SUBSCRIBED_CHANNELS.slice(0, 6);

  const youItems: Array<{
    key: string;
    label: string;
    section: AppSection;
    libraryTab?: LibraryTab;
    icon: React.ReactNode;
    badge?: string;
  }> = [
    {
      key: 'channel',
      label: 'Kênh của bạn',
      section: 'library',
      libraryTab: 'playlists',
      icon: <UserSquare2 className="h-[19px] w-[19px]" />,
    },
    {
      key: 'history',
      label: 'Video đã xem',
      section: 'history',
      icon: <History className="h-[19px] w-[19px]" />,
    },
    {
      key: 'playlists',
      label: 'Danh sách phát',
      section: 'library',
      libraryTab: 'playlists',
      icon: <ListVideo className="h-[19px] w-[19px]" />,
    },
    {
      key: 'watchLater',
      label: 'Xem sau',
      section: 'library',
      libraryTab: 'watchLater',
      icon: <Clock className="h-[19px] w-[19px]" />,
    },
    {
      key: 'liked',
      label: 'Video đã thích',
      section: 'library',
      libraryTab: 'liked',
      icon: <ThumbsUp className="h-[19px] w-[19px]" />,
    },
    {
      key: 'downloads',
      label: 'Nội dung tải xuống',
      section: 'downloads',
      icon: <Download className="h-[19px] w-[19px]" />,
      badge: downloadCount > 0 ? String(downloadCount) : undefined,
    },
    {
      key: 'local',
      label: 'Tệp nhạc cục bộ',
      section: 'library',
      libraryTab: 'local',
      icon: <FolderOpen className="h-[19px] w-[19px]" />,
    },
  ];

  const renderRow = ({
    rowKey,
    label,
    icon,
    isActive,
    onClick,
    trailing,
  }: {
    rowKey?: string;
    label: string;
    icon: React.ReactNode;
    isActive?: boolean;
    onClick: () => void;
    trailing?: React.ReactNode;
  }) => (
    <button
      key={rowKey}
      type="button"
      onClick={() => {
        onClick();
        onCloseMobile();
      }}
      aria-current={isActive ? 'page' : undefined}
      className={`flex w-full items-center gap-4 rounded-xl px-3 py-2.5 text-[14px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-app-accent ${
        isActive
          ? 'bg-app-card font-semibold text-app-ink-strong'
          : 'font-normal text-app-ink hover:bg-app-card/70'
      }`}
    >
      <span className="shrink-0">{icon}</span>
      <span className="flex-1 truncate text-left">{label}</span>
      {trailing}
    </button>
  );

  const renderMiniRail = () => (
    <nav className="flex h-full flex-col items-center gap-1.5 bg-app-surface px-1 py-2" aria-label="Điều hướng rút gọn">
      {[
        {
          label: 'Trang chủ',
          icon: <Home className="h-5 w-5" />,
          isActive: active === 'discover' && !shortsActive,
          onClick: () => onSelect('discover'),
        },
        {
          label: 'Shorts',
          icon: <ShortsIcon className="h-5 w-5" />,
          isActive: shortsActive,
          onClick: onSelectShorts,
        },
        {
          label: 'Bạn',
          icon: <UserSquare2 className="h-5 w-5" />,
          isActive: active === 'library',
          onClick: () => onSelect('library', 'playlists'),
        },
        {
          label: 'Tải xuống',
          icon: <Download className="h-5 w-5" />,
          isActive: active === 'downloads',
          onClick: () => onSelect('downloads'),
        },
        {
          label: 'Equalizer',
          icon: <SlidersHorizontal className="h-5 w-5 text-[#ff2250]" />,
          isActive: false,
          onClick: onOpenEq,
        },
        {
          label: 'AdGuard',
          icon: <ShieldCheck className={`h-5 w-5 ${adBlockEnabled ? 'text-app-green' : ''}`} />,
          isActive: active === 'adblock',
          onClick: () => onSelect('adblock'),
        },
      ].map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={item.onClick}
          aria-current={item.isActive ? 'page' : undefined}
          className={`flex w-full flex-col items-center justify-center gap-1 rounded-xl py-3 text-[10px] font-medium transition-colors ${
            item.isActive ? 'bg-app-card text-app-ink-strong' : 'text-app-ink-muted hover:bg-app-card/70'
          }`}
        >
          {item.icon}
          <span className="truncate">{item.label}</span>
        </button>
      ))}
    </nav>
  );

  const renderFullNav = (showHeader = false) => (
    <div className="flex h-full flex-col bg-app-surface">
      {showHeader && (
        <div className="flex h-14 shrink-0 items-center justify-between px-4">
          <button
            type="button"
            onClick={() => {
              onSelect('discover');
              onCloseMobile();
            }}
            aria-label={t.appName}
          >
            <BrandLogo regionLabel={regionLabel} />
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={t.close}
            className="flex h-9 w-9 items-center justify-center rounded-full text-app-ink hover:bg-app-card"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-2" aria-label="Điều hướng chính">
        {/* Top group: Trang chủ & Shorts */}
        <div className="space-y-0.5">
          {renderRow({
            label: 'Trang chủ',
            icon: <Home className={`h-[19px] w-[19px] ${active === 'discover' && !shortsActive ? 'fill-current' : ''}`} />,
            isActive: active === 'discover' && !shortsActive,
            onClick: () => onSelect('discover'),
          })}
          {renderRow({
            label: 'Shorts',
            icon: <ShortsIcon className="h-[19px] w-[19px]" />,
            isActive: shortsActive,
            onClick: onSelectShorts,
          })}
        </div>

        <div className="my-3 border-t border-app-divider" />

        {/* Subscriptions section */}
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => {
              onSelect('discover');
              onCloseMobile();
            }}
            className="flex w-full items-center gap-1 rounded-xl px-3 py-2 text-[15px] font-semibold text-app-ink-strong hover:bg-app-card/60"
          >
            <span>Kênh đăng ký</span>
            <ChevronRight className="h-4 w-4 text-app-ink-muted" />
          </button>

          {visibleSubs.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => {
                onSelectChannel(ch);
                onCloseMobile();
              }}
              className="flex w-full items-center gap-3.5 rounded-xl px-3 py-2 text-[14px] text-app-ink transition-colors hover:bg-app-card/70"
            >
              <ChannelAvatar name={ch} size={24} />
              <span className="flex-1 truncate text-left">{ch}</span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => setShowAllSubs((p) => !p)}
            className="flex w-full items-center gap-4 rounded-xl px-3 py-2 text-[14px] text-app-ink hover:bg-app-card/70"
          >
            {showAllSubs ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            <span>{showAllSubs ? 'Ẩn bớt' : 'Thêm'}</span>
          </button>
        </div>

        <div className="my-3 border-t border-app-divider" />

        {/* You section */}
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => {
              onSelect('library', 'playlists');
              onCloseMobile();
            }}
            className="flex w-full items-center gap-1 rounded-xl px-3 py-2 text-[15px] font-semibold text-app-ink-strong hover:bg-app-card/60"
          >
            <span>Bạn</span>
            <ChevronRight className="h-4 w-4 text-app-ink-muted" />
          </button>

          {youItems.map((item) =>
            renderRow({
              rowKey: item.key,
              label: item.label,
              icon: item.icon,
              isActive: item.libraryTab
                ? active === 'library' &&
                  item.key !== 'channel' &&
                  activeLibraryTab === item.libraryTab
                : active === item.section,
              onClick: () => onSelect(item.section, item.libraryTab),
              trailing: item.badge ? (
                <span className="font-mono text-[11px] tabular-nums text-app-ink-soft">
                  {item.badge}
                </span>
              ) : undefined,
            })
          )}
        </div>

        <div className="my-3 border-t border-app-divider" />

        {/* Pro tools */}
        <div className="space-y-0.5 pb-4">
          {renderRow({
            label: 'Equalizer DSP',
            icon: <SlidersHorizontal className="h-[19px] w-[19px] text-[#ff2250]" />,
            isActive: false,
            onClick: onOpenEq,
          })}
          {renderRow({
            label: 'Chặn quảng cáo',
            icon: <ShieldCheck className="h-[19px] w-[19px]" />,
            isActive: active === 'adblock',
            onClick: () => onSelect('adblock'),
            trailing: (
              <span
                className={`text-[11px] font-medium ${
                  adBlockEnabled ? 'text-app-green' : 'text-app-ink-soft'
                }`}
              >
                {adBlockEnabled ? 'Bật' : 'Tắt'}
              </span>
            ),
          })}
          {renderRow({
            label: t.navSettings,
            icon: <Settings className="h-[19px] w-[19px]" />,
            isActive: active === 'settings',
            onClick: () => onSelect('settings'),
          })}
        </div>
      </nav>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden shrink-0 transition-[width] duration-200 md:block ${
          collapsed ? 'w-[72px]' : 'w-[240px]'
        }`}
      >
        {collapsed ? renderMiniRail() : renderFullNav(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[264px] border-r border-app-divider bg-app-surface shadow-2xl">
            {renderFullNav(true)}
          </aside>
        </div>
      )}
    </>
  );
}
