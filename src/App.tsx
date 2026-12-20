import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  FolderOpen,
  ListPlus,
  Menu,
  Mic,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AdBlockPanel } from './components/AdBlockPanel';
import { ChannelAvatar } from './components/ChannelAvatar';
import { DownloadModal } from './components/DownloadModal';
import { DownloadsPanel } from './components/DownloadsPanel';
import { EqualizerModal } from './components/EqualizerModal';
import { HistoryPanel } from './components/HistoryPanel';
import { LibraryPanel } from './components/LibraryPanel';
import { MediaCard } from './components/MediaCard';
import { NowPlayingView } from './components/NowPlayingView';
import { PlayerBar } from './components/PlayerBar';
import { PlaylistModal } from './components/PlaylistModal';
import { SettingsPanel } from './components/SettingsPanel';
import { ShortsIcon, ShortsShelf } from './components/ShortsShelf';
import { BrandLogo, Sidebar } from './components/Sidebar';
import { CURATED_CATALOG } from './data/catalog';
import type {
  AdBlockConfig,
  AppSection,
  AppSettings,
  DownloadTask,
  EqSettings,
  HistoryEntry,
  LibraryTab,
  LoopMode,
  MediaItem,
  SponsorSegment,
  UserPlaylist,
  YtMusicTab,
} from './types/media';
import { audioEqEngine } from './utils/audioEngine';
import { getTranslations } from './utils/i18n';
import {
  cycleLoopMode,
  DSP_PRESETS,
  extractYouTubeVideoId,
  formatDuration,
  matchDspPresetId,
  resolveNextQueueIndex,
  resolvePrevQueueIndex,
} from './utils/player';
import {
  clearAllStoredData,
  DEFAULT_ADBLOCK,
  DEFAULT_EQ,
  DEFAULT_SETTINGS,
  loadAdBlock,
  loadDownloads,
  loadEq,
  loadHistory,
  loadLiked,
  loadPlaylists,
  loadSettings,
  loadWatchLater,
  saveAdBlock,
  saveDownloads,
  saveEq,
  saveHistory,
  saveLiked,
  savePlaylists,
  saveSettings,
  saveWatchLater,
} from './utils/storage';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [eq, setEq] = useState<EqSettings>(() => loadEq());
  const [adblock, setAdblock] = useState<AdBlockConfig>(() => loadAdBlock());
  const [playlists, setPlaylists] = useState<UserPlaylist[]>(() => loadPlaylists());
  const [liked, setLiked] = useState<MediaItem[]>(() => loadLiked());
  const [watchLater, setWatchLater] = useState<MediaItem[]>(() => loadWatchLater());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [downloads, setDownloads] = useState<DownloadTask[]>(() => loadDownloads());
  const [localFiles, setLocalFiles] = useState<MediaItem[]>([]);

  // Navigation & layout
  const [section, setSection] = useState<AppSection>('discover');
  const [activeChip, setActiveChip] = useState<string>('home');
  const [shortsActive, setShortsActive] = useState(false);
  const [libraryTab, setLibraryTab] = useState<LibraryTab>('playlists');
  const [musicTab] = useState<YtMusicTab>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [createMenuOpen, setCreateMenuOpen] = useState(false);

  // Feed & search
  const [feedItems, setFeedItems] = useState<MediaItem[]>(CURATED_CATALOG);
  const [shortsItems, setShortsItems] = useState<MediaItem[]>([]);
  const [shortsLoading, setShortsLoading] = useState(true);
  const [feedSource, setFeedSource] = useState<'youtube' | 'catalog'>('catalog');
  const [feedLoading, setFeedLoading] = useState(false);
  const [searchDraft, setSearchDraft] = useState('');
  const [activeSearchQuery, setActiveSearchQuery] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<MediaItem[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Playback
  const [queue, setQueue] = useState<MediaItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playerExpanded, setPlayerExpanded] = useState(false);
  const [audioOnly, setAudioOnly] = useState(settings.audioOnlyDefault);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [loopMode, setLoopMode] = useState<LoopMode>('all');
  const [speed, setSpeed] = useState(1);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);
  const [sponsorSegments, setSponsorSegments] = useState<SponsorSegment[]>([]);

  // Modals & toast
  const [eqOpen, setEqOpen] = useState(
    () => typeof window !== 'undefined' && window.location.hash === '#eq'
  );
  const [playlistModalItem, setPlaylistModalItem] = useState<MediaItem | null>(null);
  const [downloadModalItem, setDownloadModalItem] = useState<MediaItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const localMediaRef = useRef<HTMLVideoElement | null>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const createMenuRef = useRef<HTMLDivElement>(null);
  const quickLocalInputRef = useRef<HTMLInputElement>(null);

  const t = useMemo(() => getTranslations(settings.language), [settings.language]);
  const currentItem = currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;
  const isLocalActive = currentItem?.source === 'local';

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Sync theme & accent CSS variables on <html>
  useEffect(() => {
    const html = document.documentElement;
    html.classList.remove('dark', 'amoled');
    if (settings.theme === 'dark') {
      html.classList.add('dark');
    } else if (settings.theme === 'amoled') {
      html.classList.add('dark', 'amoled');
    }
    html.style.setProperty('--ym-accent', settings.accentHex);
  }, [settings.theme, settings.accentHex]);

  // Persist to localStorage
  useEffect(() => saveSettings(settings), [settings]);
  useEffect(() => saveEq(eq), [eq]);
  useEffect(() => saveAdBlock(adblock), [adblock]);
  useEffect(() => savePlaylists(playlists), [playlists]);
  useEffect(() => saveLiked(liked), [liked]);
  useEffect(() => saveWatchLater(watchLater), [watchLater]);
  useEffect(() => saveHistory(history), [history]);
  useEffect(() => saveDownloads(downloads), [downloads]);

  // Fetch feed whenever section/chip/region changes
  useEffect(() => {
    if (section !== 'discover' && section !== 'ytmusic') return;
    const tabKey = section === 'ytmusic' ? `music_${musicTab}` : activeChip;
    let cancelled = false;
    setFeedLoading(true);

    fetch(`/api/yt/feed?tab=${encodeURIComponent(tabKey)}&hl=${settings.language}&gl=${settings.region}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: MediaItem[]; source?: 'youtube' | 'catalog' } | null) => {
        if (cancelled) return;
        if (data && Array.isArray(data.items) && data.items.length > 0) {
          setFeedItems(data.items);
          setFeedSource(data.source === 'youtube' ? 'youtube' : 'catalog');
        } else {
          setFeedItems(
            section === 'ytmusic' ? CURATED_CATALOG.filter((x) => x.isMusic) : CURATED_CATALOG
          );
          setFeedSource('catalog');
        }
      })
      .catch(() => {
        if (cancelled) return;
        setFeedItems(
          section === 'ytmusic' ? CURATED_CATALOG.filter((x) => x.isMusic) : CURATED_CATALOG
        );
        setFeedSource('catalog');
      })
      .finally(() => {
        if (!cancelled) setFeedLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [section, activeChip, musicTab, settings.language, settings.region]);

  // Fetch Shorts shelf once per language/region
  useEffect(() => {
    let cancelled = false;
    setShortsLoading(true);
    fetch(`/api/yt/feed?tab=shorts&hl=${settings.language}&gl=${settings.region}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: MediaItem[] } | null) => {
        if (cancelled) return;
        if (data && Array.isArray(data.items) && data.items.length > 0) {
          setShortsItems(data.items);
        } else {
          setShortsItems(CURATED_CATALOG.slice(0, 5));
        }
      })
      .catch(() => {
        if (!cancelled) setShortsItems(CURATED_CATALOG.slice(0, 5));
      })
      .finally(() => {
        if (!cancelled) setShortsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [settings.language, settings.region]);

  // Fetch search suggestions
  useEffect(() => {
    const q = searchDraft.trim();
    if (q.length < 2 || extractYouTubeVideoId(q)) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      fetch(`/api/yt/suggestions?q=${encodeURIComponent(q)}&hl=${settings.language}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { suggestions?: string[] } | null) => {
          setSuggestions(Array.isArray(data?.suggestions) ? data.suggestions : []);
        })
        .catch(() => setSuggestions([]));
    }, 240);
    return () => window.clearTimeout(timer);
  }, [searchDraft, settings.language]);

  // Close suggestions and create menu dropdowns on outside click
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchBoxRef.current && !searchBoxRef.current.contains(target)) {
        setShowSuggestions(false);
      }
      if (createMenuRef.current && !createMenuRef.current.contains(target)) {
        setCreateMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  // Fetch SponsorBlock segments for current YouTube track
  useEffect(() => {
    if (!currentItem || currentItem.source === 'local' || !adblock.sponsorBlockEnabled) {
      setSponsorSegments([]);
      return;
    }
    let cancelled = false;
    fetch(`/api/sponsorblock/${encodeURIComponent(currentItem.id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { segments?: SponsorSegment[] } | null) => {
        if (!cancelled && Array.isArray(data?.segments)) {
          setSponsorSegments(data.segments);
        }
      })
      .catch(() => {
        if (!cancelled) setSponsorSegments([]);
      });
    return () => {
      cancelled = true;
    };
  }, [currentItem, adblock.sponsorBlockEnabled]);

  // Apply Web Audio EQ whenever settings change
  useEffect(() => {
    audioEqEngine.apply(eq, settings.stableVolume);
  }, [eq, settings.stableVolume]);

  // Sync volume, mute, speed to local media element
  useEffect(() => {
    const el = localMediaRef.current;
    if (!el) return;
    el.volume = volume;
    el.muted = muted;
    el.playbackRate = speed;
  }, [volume, muted, speed, currentItem]);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepRemainingSec === null) return;
    if (sleepRemainingSec <= 0) {
      setIsPlaying(false);
      localMediaRef.current?.pause();
      setSleepRemainingSec(null);
      showToast('Đã tự động tạm dừng theo hẹn giờ ngủ');
      return;
    }
    const timer = window.setTimeout(() => {
      setSleepRemainingSec((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [sleepRemainingSec, showToast]);

  // Record played item into history
  const recordHistory = useCallback((item: MediaItem) => {
    setHistory((prev) => {
      const existing = prev.find((e) => e.item.id === item.id);
      const nextEntry: HistoryEntry = {
        item,
        playedAt: Date.now(),
        playCount: (existing?.playCount ?? 0) + 1,
      };
      return [nextEntry, ...prev.filter((e) => e.item.id !== item.id)].slice(0, 100);
    });
  }, []);

  const playItem = useCallback(
    (item: MediaItem, sourceList?: MediaItem[], expand = true) => {
      if (sourceList && sourceList.length > 0) {
        const idx = sourceList.findIndex((x) => x.id === item.id);
        setQueue(sourceList);
        setCurrentIndex(idx >= 0 ? idx : 0);
      } else {
        setQueue((prev) => {
          const existingIdx = prev.findIndex((x) => x.id === item.id);
          if (existingIdx >= 0) {
            setCurrentIndex(existingIdx);
            return prev;
          }
          const next = [item, ...prev];
          setCurrentIndex(0);
          return next;
        });
      }
      setAudioOnly(settings.audioOnlyDefault);
      setCurrentTime(0);
      setDuration(item.durationSec || 0);
      setIsPlaying(true);
      if (expand) setPlayerExpanded(true);
      recordHistory(item);
      if (item.source === 'local') {
        audioEqEngine.resume();
      }
    },
    [recordHistory, settings.audioOnlyDefault]
  );

  const playList = useCallback(
    (items: MediaItem[], startIndex = 0) => {
      if (items.length === 0) return;
      const target = items[startIndex] ?? items[0];
      setQueue(items);
      setCurrentIndex(startIndex);
      setAudioOnly(settings.audioOnlyDefault);
      setCurrentTime(0);
      setDuration(target.durationSec || 0);
      setIsPlaying(true);
      setPlayerExpanded(true);
      recordHistory(target);
    },
    [recordHistory, settings.audioOnlyDefault]
  );

  const handleNext = useCallback(() => {
    const nextIdx = resolveNextQueueIndex(currentIndex, queue.length, loopMode, shuffle);
    if (nextIdx >= 0 && queue[nextIdx]) {
      setCurrentIndex(nextIdx);
      setCurrentTime(0);
      setDuration(queue[nextIdx].durationSec || 0);
      setIsPlaying(true);
      recordHistory(queue[nextIdx]);
    } else {
      setIsPlaying(false);
    }
  }, [currentIndex, queue, loopMode, shuffle, recordHistory]);

  const handlePrev = useCallback(() => {
    const prevIdx = resolvePrevQueueIndex(currentIndex, queue.length, loopMode);
    if (prevIdx >= 0 && queue[prevIdx]) {
      setCurrentIndex(prevIdx);
      setCurrentTime(0);
      setDuration(queue[prevIdx].durationSec || 0);
      setIsPlaying(true);
      recordHistory(queue[prevIdx]);
    }
  }, [currentIndex, queue, loopMode, recordHistory]);

  const handleTogglePlay = useCallback(() => {
    if (!currentItem) return;
    if (currentItem.source === 'local' && localMediaRef.current) {
      audioEqEngine.attach(localMediaRef.current);
      audioEqEngine.resume();
      if (isPlaying) {
        localMediaRef.current.pause();
        setIsPlaying(false);
      } else {
        void localMediaRef.current.play();
        setIsPlaying(true);
      }
      return;
    }
    setIsPlaying((p) => !p);
  }, [currentItem, isPlaying]);

  const handleSeek = (sec: number) => {
    setCurrentTime(sec);
    if (localMediaRef.current && isLocalActive) {
      localMediaRef.current.currentTime = sec;
    }
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === '/' && !isInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        if (eqOpen) setEqOpen(false);
        else if (playlistModalItem) setPlaylistModalItem(null);
        else if (downloadModalItem) setDownloadModalItem(null);
        else if (playerExpanded) setPlayerExpanded(false);
      } else if (e.key === ' ' && !isInput && currentItem) {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [eqOpen, playlistModalItem, downloadModalItem, playerExpanded, currentItem, handleTogglePlay]);

  const runSearch = async (rawQuery: string) => {
    const q = rawQuery.trim();
    if (!q) return;
    setShowSuggestions(false);

    // Direct YouTube URL detection -> play immediately
    const directId = extractYouTubeVideoId(q);
    if (directId && (q.includes('youtube.com') || q.includes('youtu.be'))) {
      const directItem: MediaItem = {
        id: directId,
        title: `Video YouTube (${directId})`,
        channel: 'YouTube',
        durationSec: 0,
        durationLabel: '—',
        viewsLabel: '',
        publishedLabel: '',
        thumbnail: `https://i.ytimg.com/vi/${directId}/hqdefault.jpg`,
        category: 'YouTube',
        source: 'youtube',
      };
      playItem(directItem, undefined, true);
      setSearchDraft('');
      return;
    }

    setActiveSearchQuery(q);
    setSection('discover');
    setSearchLoading(true);
    try {
      const res = await fetch(
        `/api/yt/search?q=${encodeURIComponent(q)}&hl=${settings.language}&gl=${settings.region}`
      );
      if (res.ok) {
        const data = (await res.json()) as { items?: MediaItem[]; source?: 'youtube' | 'catalog' };
        setSearchResults(Array.isArray(data.items) ? data.items : []);
        setFeedSource(data.source === 'youtube' ? 'youtube' : 'catalog');
      } else {
        setSearchResults([]);
      }
    } catch {
      const qLow = q.toLowerCase();
      setSearchResults(
        CURATED_CATALOG.filter(
          (i) =>
            i.title.toLowerCase().includes(qLow) ||
            i.channel.toLowerCase().includes(qLow) ||
            i.category.toLowerCase().includes(qLow)
        )
      );
    } finally {
      setSearchLoading(false);
    }
  };

  const toggleLike = (item: MediaItem) => {
    setLiked((prev) => {
      const exists = prev.some((x) => x.id === item.id);
      if (exists) {
        showToast('Đã bỏ thích');
        return prev.filter((x) => x.id !== item.id);
      }
      showToast('Đã thêm vào Video đã thích');
      return [item, ...prev];
    });
  };

  const toggleWatchLater = (item: MediaItem) => {
    setWatchLater((prev) => {
      const exists = prev.some((x) => x.id === item.id);
      if (exists) {
        showToast('Đã xóa khỏi Xem sau');
        return prev.filter((x) => x.id !== item.id);
      }
      showToast('Đã lưu vào Xem sau');
      return [item, ...prev];
    });
  };

  const createPlaylist = (name: string, firstItem?: MediaItem) => {
    const newPl: UserPlaylist = {
      id: `pl-${Date.now()}`,
      name,
      description: '',
      items: firstItem ? [firstItem] : [],
      createdAt: Date.now(),
    };
    setPlaylists((prev) => [newPl, ...prev]);
    showToast(`Đã tạo danh sách phát “${name}”`);
  };

  const toggleItemInPlaylist = (playlistId: string, item: MediaItem) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const exists = pl.items.some((x) => x.id === item.id);
        return {
          ...pl,
          items: exists ? pl.items.filter((x) => x.id !== item.id) : [...pl.items, item],
        };
      })
    );
  };

  const handleImportLocalFiles = (files: FileList) => {
    const imported: MediaItem[] = [];
    Array.from(files).forEach((file) => {
      const localUrl = URL.createObjectURL(file);
      const isAudio = file.type.startsWith('audio/');
      imported.push({
        id: `local-${file.name}-${file.size}-${Date.now()}`,
        title: file.name.replace(/\.[^.]+$/, ''),
        channel: isAudio ? 'Âm thanh cục bộ' : 'Video cục bộ',
        durationSec: 0,
        durationLabel: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        viewsLabel: file.type || 'Media',
        publishedLabel: 'Máy tính',
        thumbnail: '/src/assets/images/thumb_electronic_deck_1797728362018.jpg',
        category: 'Cục bộ',
        source: 'local',
        isMusic: isAudio,
        localUrl,
        mimeType: file.type,
        fileSize: file.size,
      });
    });
    setLocalFiles((prev) => [...imported, ...prev]);
    showToast(`Đã thêm ${imported.length} tệp cục bộ`);
  };

  const handlePlayNextInQueue = (item: MediaItem) => {
    setQueue((prev) => {
      if (prev.length === 0) {
        setCurrentIndex(0);
        setIsPlaying(true);
        return [item];
      }
      const next = [...prev];
      next.splice(Math.max(0, currentIndex + 1), 0, item);
      return next;
    });
    showToast('Đã xếp phát tiếp theo');
  };

  const handleAddToQueue = (item: MediaItem) => {
    setQueue((prev) => {
      if (prev.length === 0) {
        setCurrentIndex(0);
        setIsPlaying(true);
        return [item];
      }
      return [...prev, item];
    });
    showToast('Đã thêm vào cuối hàng đợi');
  };

  const handleMoveQueueItem = (from: number, to: number) => {
    if (to < 0 || to >= queue.length) return;
    setQueue((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      if (moved) next.splice(to, 0, moved);
      return next;
    });
    if (currentIndex === from) setCurrentIndex(to);
    else if (from < currentIndex && to >= currentIndex) setCurrentIndex(currentIndex - 1);
    else if (from > currentIndex && to <= currentIndex) setCurrentIndex(currentIndex + 1);
  };

  const handleRemoveQueueIndex = (idx: number) => {
    setQueue((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (next.length === 0) {
        setCurrentIndex(-1);
        setIsPlaying(false);
        setPlayerExpanded(false);
      } else if (idx < currentIndex) {
        setCurrentIndex(currentIndex - 1);
      } else if (idx === currentIndex) {
        setCurrentIndex(Math.min(idx, next.length - 1));
      }
      return next;
    });
  };

  const ytChips = useMemo(
    () =>
      settings.language === 'vi'
        ? [
            { id: 'home', label: 'Tất cả' },
            { id: 'music', label: 'Âm nhạc' },
            { id: 'mixes', label: 'Danh sách kết hợp' },
            { id: 'podcast', label: 'Podcast' },
            { id: 'gaming', label: 'Trò chơi' },
            { id: 'live', label: 'Trực tiếp' },
            { id: 'diy', label: 'Thủ công' },
            { id: 'animation', label: 'Hoạt hình' },
            { id: 'recent', label: 'Mới tải lên gần đây' },
            { id: 'history', label: 'Đã xem' },
            { id: 'recommended', label: 'Đề xuất mới' },
          ]
        : [
            { id: 'home', label: 'All' },
            { id: 'music', label: 'Music' },
            { id: 'mixes', label: 'Mixes' },
            { id: 'podcast', label: 'Podcasts' },
            { id: 'gaming', label: 'Gaming' },
            { id: 'live', label: 'Live' },
            { id: 'diy', label: 'Crafts' },
            { id: 'animation', label: 'Animation' },
            { id: 'recent', label: 'Recently uploaded' },
            { id: 'history', label: 'Watched' },
            { id: 'recommended', label: 'New to you' },
          ],
    [settings.language]
  );

  const displayedItems = useMemo(() => {
    if (activeSearchQuery) return searchResults;
    return feedItems;
  }, [activeSearchQuery, searchResults, feedItems]);

  const likedIds = useMemo(() => new Set(liked.map((x) => x.id)), [liked]);
  const watchLaterIds = useMemo(() => new Set(watchLater.map((x) => x.id)), [watchLater]);
  const eqPresetId = useMemo(() => matchDspPresetId(eq.dsp), [eq.dsp]);
  const eqPresetLabel = useMemo(() => {
    const found = DSP_PRESETS.find((p) => p.id === eqPresetId);
    if (!found) return settings.language === 'vi' ? 'Tùy chỉnh DSP' : 'Custom DSP';
    return settings.language === 'vi' ? found.shortLabelVi : found.shortLabelEn;
  }, [eqPresetId, settings.language]);

  const handleVoiceSearch = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Recognition) {
      searchInputRef.current?.focus();
      showToast('Trình duyệt chưa hỗ trợ tìm kiếm bằng giọng nói');
      return;
    }
    try {
      const rec = new Recognition();
      rec.lang = settings.language === 'vi' ? 'vi-VN' : 'en-US';
      rec.onresult = (e) => {
        const transcript = e.results[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setSearchDraft(transcript);
          void runSearch(transcript);
        }
      };
      rec.onerror = () => showToast('Không nhận được giọng nói, thử lại nhé');
      rec.start();
      showToast('Đang nghe giọng nói...');
    } catch {
      searchInputRef.current?.focus();
      showToast('Không thể khởi động micro');
    }
  };

  const localMediaElement =
    isLocalActive && currentItem?.localUrl ? (
      <video
        ref={(node) => {
          localMediaRef.current = node;
          if (node) {
            audioEqEngine.attach(node);
            audioEqEngine.apply(eq, settings.stableVolume);
            node.volume = volume;
            node.muted = muted;
            node.playbackRate = speed;
          }
        }}
        src={currentItem.localUrl}
        autoPlay={isPlaying}
        controls={!audioOnly}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) {
            setDuration(d);
            setQueue((prev) =>
              prev.map((q) =>
                q.id === currentItem.id ? { ...q, durationSec: d, durationLabel: formatDuration(d) } : q
              )
            );
          }
        }}
        onEnded={() => {
          if (settings.autoplayNext) handleNext();
          else setIsPlaying(false);
        }}
        className="max-h-full max-w-full rounded-xl"
      />
    ) : null;

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-app-surface text-app-ink">
      {/* Hidden input for quick local file import from "+ Tạo" */}
      <input
        ref={quickLocalInputRef}
        type="file"
        accept="audio/*,video/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleImportLocalFiles(e.target.files);
            setSection('library');
            setLibraryTab('local');
            setShortsActive(false);
          }
          e.currentTarget.value = '';
        }}
      />

      {/* Persistent hidden local audio/video host when player is minimized or audio-only */}
      {isLocalActive && (!playerExpanded || audioOnly) && (
        <div className="pointer-events-none fixed h-0 w-0 overflow-hidden opacity-0">
          {localMediaElement}
        </div>
      )}

      {/* YouTube VN Top Header */}
      <header className="relative flex h-14 shrink-0 items-center justify-between gap-2 bg-app-surface px-3 sm:gap-4 sm:px-4">
        {/* Left: Hamburger + YouTube VN logo */}
        <div className={`shrink-0 items-center gap-2 sm:flex sm:gap-4 ${mobileSearchOpen ? 'hidden' : 'flex'}`}>
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 768) setMobileMenuOpen(true);
              else setSidebarCollapsed((c) => !c);
            }}
            aria-label="Mở hoặc thu gọn menu"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-app-ink-strong transition-colors hover:bg-app-card focus-visible:outline-2 focus-visible:outline-app-accent"
          >
            <Menu className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setSection('discover');
              setShortsActive(false);
              setActiveChip('home');
              setActiveSearchQuery(null);
              setSearchDraft('');
            }}
            aria-label="YouTube VN Trang chủ"
            className="shrink-0 focus-visible:outline-2 focus-visible:outline-app-accent"
          >
            <BrandLogo regionLabel={settings.region} />
          </button>
        </div>

        {/* Center: Search bar + Mic button (full width overlay on mobile when active) */}
        <div
          className={`min-w-0 flex-1 items-center justify-center gap-2 sm:flex sm:gap-3 ${
            mobileSearchOpen ? 'flex' : 'hidden'
          }`}
        >
          {mobileSearchOpen && (
            <button
              type="button"
              onClick={() => setMobileSearchOpen(false)}
              aria-label="Quay lại"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-app-ink-strong hover:bg-app-card sm:hidden"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <div ref={searchBoxRef} className="relative w-full max-w-[600px]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setShortsActive(false);
                setMobileSearchOpen(false);
                void runSearch(searchDraft);
              }}
              className="flex h-10 items-center overflow-hidden rounded-full border border-app-outline bg-app-field transition-colors focus-within:border-[#3ea6ff]"
            >
              <input
                ref={searchInputRef}
                type="search"
                value={searchDraft}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setSearchDraft(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="min-w-0 flex-1 bg-transparent py-2 pr-2 pl-4 text-[14.5px] text-app-ink-strong placeholder:text-app-ink-soft focus:outline-none"
              />
              {searchDraft && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchDraft('');
                    setSuggestions([]);
                  }}
                  aria-label="Xóa từ khóa"
                  className="p-1.5 text-app-ink-soft hover:text-app-ink-strong"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="submit"
                aria-label={t.searchAction}
                className="flex h-full w-12 shrink-0 items-center justify-center border-l border-app-outline bg-app-card text-app-ink-strong transition-colors hover:bg-app-outline sm:w-16"
              >
                <Search className="h-[19px] w-[19px]" />
              </button>
            </form>

            {showSuggestions && suggestions.length > 0 && (
              <ul className="absolute right-0 left-0 z-50 mt-1.5 overflow-hidden rounded-xl border border-app-outline bg-app-elevated py-1.5 shadow-2xl">
                {suggestions.map((sug) => (
                  <li key={sug}>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchDraft(sug);
                        setShortsActive(false);
                        setMobileSearchOpen(false);
                        void runSearch(sug);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-2 text-left text-[14px] text-app-ink hover:bg-app-card hover:text-app-ink-strong"
                    >
                      <Search className="h-4 w-4 shrink-0 text-app-ink-soft" />
                      <span className="truncate">{sug}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={handleVoiceSearch}
            aria-label="Tìm kiếm bằng giọng nói"
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-card text-app-ink-strong transition-colors hover:bg-app-outline sm:flex"
          >
            <Mic className="h-[18px] w-[18px]" />
          </button>
        </div>

        {/* Right: Mobile Search trigger, + Tạo, EQ DSP, AdGuard, Avatar */}
        <div className={`shrink-0 items-center gap-1.5 sm:flex sm:gap-2 ${mobileSearchOpen ? 'hidden' : 'flex'}`}>
          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen(true);
              window.setTimeout(() => searchInputRef.current?.focus(), 40);
            }}
            aria-label="Mở tìm kiếm"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-app-card text-app-ink-strong transition-colors hover:bg-app-outline sm:hidden"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>
          <div className="relative" ref={createMenuRef}>
            <button
              type="button"
              onClick={() => setCreateMenuOpen((v) => !v)}
              aria-expanded={createMenuOpen}
              className="hidden h-9 items-center gap-1.5 rounded-full bg-app-card px-3.5 text-[13.5px] font-medium text-app-ink-strong transition-colors hover:bg-app-outline whitespace-nowrap sm:inline-flex"
            >
              <Plus className="h-4 w-4" />
              <span>Tạo</span>
            </button>

            {createMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-xl border border-app-outline bg-app-elevated py-1.5 shadow-2xl"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setCreateMenuOpen(false);
                    quickLocalInputRef.current?.click();
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13.5px] text-app-ink-strong hover:bg-app-card"
                >
                  <FolderOpen className="h-4 w-4 text-app-ink-muted" />
                  <span>Thêm tệp nhạc / video cục bộ</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setCreateMenuOpen(false);
                    setSection('library');
                    setLibraryTab('playlists');
                    setShortsActive(false);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13.5px] text-app-ink-strong hover:bg-app-card"
                >
                  <ListPlus className="h-4 w-4 text-app-ink-muted" />
                  <span>Tạo danh sách phát mới</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setCreateMenuOpen(false);
                    setEqOpen(true);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13.5px] text-app-ink-strong hover:bg-app-card"
                >
                  <SlidersHorizontal className="h-4 w-4 text-[#ff2250]" />
                  <span>Mở Equalizer DSP 6 kênh</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setEqOpen(true)}
            aria-label={t.equalizer}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors sm:px-3 ${
              eq.enabled && eqPresetId !== 'flat'
                ? 'bg-[#e51943]/15 text-[#ff3b63] hover:bg-[#e51943]/25'
                : 'bg-app-card text-app-ink-strong hover:bg-app-outline'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden md:inline">EQ</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShortsActive(false);
              setSection('adblock');
            }}
            aria-label={t.navAdblock}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
              adblock.enabled
                ? 'bg-app-green/15 text-app-green hover:bg-app-green/25'
                : 'bg-app-card text-app-ink-soft hover:bg-app-outline'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            <span className="hidden lg:inline">AdGuard</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShortsActive(false);
              setSection('settings');
            }}
            aria-label={t.navSettings}
            className="ml-0.5 rounded-full focus-visible:outline-2 focus-visible:outline-app-accent"
          >
            <ChannelAvatar name="YouTube Pro" size={32} />
          </button>
        </div>
      </header>

      {/* Body: Left Sidebar + Main Scroll Area */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          active={section}
          activeLibraryTab={libraryTab}
          shortsActive={shortsActive}
          onSelect={(s, tab) => {
            setShortsActive(false);
            setSection(s);
            if (tab) setLibraryTab(tab);
            if (s !== 'discover') setActiveSearchQuery(null);
          }}
          onSelectShorts={() => {
            setSection('discover');
            setShortsActive(true);
            setActiveSearchQuery(null);
          }}
          onSelectChannel={(ch) => {
            setShortsActive(false);
            setSearchDraft(ch);
            void runSearch(ch);
          }}
          onOpenEq={() => setEqOpen(true)}
          t={t}
          collapsed={sidebarCollapsed}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          downloadCount={downloads.length}
          adBlockEnabled={adblock.enabled}
          regionLabel={settings.region}
        />

        {/* Right Column: Main Scroll Area + Player Bar */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 sm:px-6">
            <div className="mx-auto min-w-0 max-w-[1440px]">
              {(section === 'discover' || section === 'ytmusic') && (
                <div className="min-w-0 space-y-6">
                  {/* Sticky YouTube VN Category Chips */}
                  {!activeSearchQuery && !shortsActive && (
                    <div className="sticky top-0 z-20 -mx-4 flex flex-nowrap items-center gap-2.5 overflow-x-auto bg-app-surface/95 px-4 py-3 backdrop-blur-sm sm:-mx-6 sm:px-6">
                      {ytChips.map((chip) => {
                        const isActive = activeChip === chip.id;
                        return (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() => {
                              if (chip.id === 'history') {
                                setShortsActive(false);
                                setSection('history');
                                return;
                              }
                              setActiveChip(chip.id);
                              setSection('discover');
                              setShortsActive(false);
                            }}
                            className={`shrink-0 rounded-lg px-3 py-1.5 text-[13.5px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-app-accent ${
                              isActive
                                ? 'bg-app-ink-strong text-[var(--ym-on-ink)]'
                                : 'bg-app-card text-app-ink-strong hover:bg-app-outline'
                            }`}
                          >
                            {chip.label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Active Search View */}
                  {activeSearchQuery ? (
                    <div className="space-y-5 pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-app-divider pb-4">
                        <div>
                          <h1 className="font-display text-xl font-bold text-app-ink-strong">
                            {t.searchResultsFor} “{activeSearchQuery}”
                          </h1>
                          <p className="mt-0.5 text-[12.5px] text-app-ink-soft">
                            {feedSource === 'youtube' ? t.liveSourceNote : t.catalogSourceNote}
                            <span className="mx-1.5 opacity-60">·</span>
                            <span className="font-mono tabular-nums">{searchResults.length}</span> kết quả
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSearchQuery(null);
                            setSearchDraft('');
                          }}
                          className="rounded-full bg-app-card px-4 py-1.5 text-[13px] font-medium text-app-ink-strong hover:bg-app-outline whitespace-nowrap"
                        >
                          {t.clearSearch}
                        </button>
                      </div>

                      {searchLoading ? (
                        <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                          {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="animate-pulse space-y-3">
                              <div className="aspect-video w-full rounded-xl bg-app-card" />
                              <div className="flex gap-3">
                                <div className="h-9 w-9 shrink-0 rounded-full bg-app-card" />
                                <div className="flex-1 space-y-2">
                                  <div className="h-4 w-4/5 rounded bg-app-card" />
                                  <div className="h-3 w-1/2 rounded bg-app-card" />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : displayedItems.length === 0 ? (
                        <div className="rounded-xl border border-app-divider bg-app-elevated p-12 text-center text-[14px] text-app-ink-soft">
                          {t.noResults}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                          {displayedItems.map((item) => (
                            <MediaCard
                              key={item.id}
                              item={item}
                              t={t}
                              isCurrent={currentItem?.id === item.id}
                              isLiked={likedIds.has(item.id)}
                              isWatchLater={watchLaterIds.has(item.id)}
                              onPlay={(it) => playItem(it, displayedItems, true)}
                              onPlayNext={handlePlayNextInQueue}
                              onAddToQueue={handleAddToQueue}
                              onToggleLike={toggleLike}
                              onToggleWatchLater={toggleWatchLater}
                              onAddToPlaylist={(it) => setPlaylistModalItem(it)}
                              onOpenDownload={(it) => setDownloadModalItem(it)}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ) : shortsActive ? (
                    /* Dedicated Shorts Grid View */
                    <div className="space-y-5 pt-4">
                      <div className="flex items-center gap-2.5">
                        <ShortsIcon className="h-6 w-6 shrink-0" />
                        <h1 className="font-display text-[22px] font-bold tracking-tight text-app-ink-strong">
                          Shorts
                        </h1>
                      </div>
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                        {shortsItems.map((item) => (
                          <article key={item.id} className="group flex min-w-0 flex-col gap-2">
                            <button
                              type="button"
                              onClick={() => playItem(item, shortsItems, true)}
                              className="relative aspect-[9/16] w-full overflow-hidden rounded-xl bg-app-card text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-accent"
                            >
                              <img
                                src={item.thumbnail}
                                alt={item.title}
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                className="h-full w-full scale-[1.36] object-cover transition-transform duration-300 group-hover:scale-[1.42]"
                              />
                              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent" />
                            </button>
                            <button
                              type="button"
                              onClick={() => playItem(item, shortsItems, true)}
                              className="line-clamp-2 w-full text-left text-[13.5px] font-semibold leading-snug text-app-ink-strong transition-opacity hover:opacity-80"
                            >
                              {item.title}
                            </button>
                            <p className="truncate text-[12px] text-app-ink-soft">
                              {item.viewsLabel || item.channel}
                            </p>
                          </article>
                        ))}
                      </div>
                    </div>
                  ) : (
                    /* YouTube VN Home Feed: 3-column first row -> Shorts Shelf -> remaining grid */
                    <>
                      <h1 className="sr-only">YouTube VN Trang chủ</h1>
                      {feedLoading ? (
                        <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                          {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="animate-pulse space-y-3">
                              <div className="aspect-video w-full rounded-xl bg-app-card" />
                              <div className="flex gap-3">
                                <div className="h-9 w-9 shrink-0 rounded-full bg-app-card" />
                                <div className="flex-1 space-y-2">
                                  <div className="h-4 w-4/5 rounded bg-app-card" />
                                  <div className="h-3 w-1/2 rounded bg-app-card" />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : displayedItems.length === 0 ? (
                        <div className="rounded-xl border border-app-divider bg-app-elevated p-12 text-center text-[14px] text-app-ink-soft">
                          {t.noResults}
                        </div>
                      ) : (
                        <div className="space-y-8 pt-1">
                          <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                            {displayedItems.slice(0, 3).map((item) => (
                              <MediaCard
                                key={item.id}
                                item={item}
                                t={t}
                                isCurrent={currentItem?.id === item.id}
                                isLiked={likedIds.has(item.id)}
                                isWatchLater={watchLaterIds.has(item.id)}
                                onPlay={(it) => playItem(it, displayedItems, true)}
                                onPlayNext={handlePlayNextInQueue}
                                onAddToQueue={handleAddToQueue}
                                onToggleLike={toggleLike}
                                onToggleWatchLater={toggleWatchLater}
                                onAddToPlaylist={(it) => setPlaylistModalItem(it)}
                                onOpenDownload={(it) => setDownloadModalItem(it)}
                              />
                            ))}
                          </div>

                          {shortsLoading ? (
                            <section className="space-y-4">
                              <div className="flex items-center gap-2.5">
                                <ShortsIcon className="h-6 w-6 shrink-0" />
                                <h2 className="font-display text-[20px] font-bold tracking-tight text-app-ink-strong">
                                  Shorts
                                </h2>
                              </div>
                              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <div key={i} className="animate-pulse space-y-2">
                                    <div className="aspect-[9/16] w-full rounded-xl bg-app-card" />
                                    <div className="h-3.5 w-4/5 rounded bg-app-card" />
                                    <div className="h-3 w-1/2 rounded bg-app-card" />
                                  </div>
                                ))}
                              </div>
                            </section>
                          ) : (
                            <ShortsShelf
                              items={shortsItems}
                              onPlay={(it) => playItem(it, shortsItems, true)}
                              onOpenMenu={(it) => setPlaylistModalItem(it)}
                            />
                          )}

                          {displayedItems.length > 3 && (
                            <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                              {displayedItems.slice(3).map((item) => (
                                <MediaCard
                                  key={item.id}
                                  item={item}
                                  t={t}
                                  isCurrent={currentItem?.id === item.id}
                                  isLiked={likedIds.has(item.id)}
                                  isWatchLater={watchLaterIds.has(item.id)}
                                  onPlay={(it) => playItem(it, displayedItems, true)}
                                  onPlayNext={handlePlayNextInQueue}
                                  onAddToQueue={handleAddToQueue}
                                  onToggleLike={toggleLike}
                                  onToggleWatchLater={toggleWatchLater}
                                  onAddToPlaylist={(it) => setPlaylistModalItem(it)}
                                  onOpenDownload={(it) => setDownloadModalItem(it)}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {section === 'library' && (
                <div className="pt-4">
                  <LibraryPanel
                    t={t}
                    initialTab={libraryTab}
                    playlists={playlists}
                    liked={liked}
                    watchLater={watchLater}
                    localFiles={localFiles}
                    currentItemId={currentItem?.id}
                    onPlayList={playList}
                    onCreatePlaylist={(name) => createPlaylist(name)}
                    onDeletePlaylist={(id) => {
                      setPlaylists((prev) => prev.filter((p) => p.id !== id));
                      showToast('Đã xóa danh sách phát');
                    }}
                    onRemoveFromPlaylist={(plId, itemId) =>
                      setPlaylists((prev) =>
                        prev.map((p) =>
                          p.id === plId ? { ...p, items: p.items.filter((x) => x.id !== itemId) } : p
                        )
                      )
                    }
                    onToggleLike={toggleLike}
                    onToggleWatchLater={toggleWatchLater}
                    onImportLocalFiles={handleImportLocalFiles}
                  />
                </div>
              )}

              {section === 'history' && (
                <div className="pt-4">
                  <HistoryPanel
                    entries={history}
                    t={t}
                    onPlay={(it) => playItem(it, history.map((h) => h.item), true)}
                    onRemoveEntry={(id) => setHistory((prev) => prev.filter((e) => e.item.id !== id))}
                    onClearAll={() => {
                      setHistory([]);
                      showToast('Đã xóa lịch sử phát');
                    }}
                  />
                </div>
              )}

              {section === 'downloads' && (
                <div className="pt-4">
                  <DownloadsPanel
                    tasks={downloads}
                    t={t}
                    onInspectItem={(item) => setDownloadModalItem(item)}
                    onRemoveTask={(id) => setDownloads((prev) => prev.filter((d) => d.id !== id))}
                    onClearAll={() => {
                      setDownloads([]);
                      showToast('Đã xóa danh sách tải xuống');
                    }}
                  />
                </div>
              )}

              {section === 'adblock' && (
                <div className="pt-4">
                  <AdBlockPanel
                    config={adblock}
                    lang={settings.language}
                    t={t}
                    onChange={setAdblock}
                  />
                </div>
              )}

              {section === 'settings' && (
                <div className="pt-4">
                  <SettingsPanel
                    settings={settings}
                    t={t}
                    onChange={setSettings}
                    onResetAllData={() => {
                      clearAllStoredData();
                      setSettings(DEFAULT_SETTINGS);
                      setEq(DEFAULT_EQ);
                      setAdblock(DEFAULT_ADBLOCK);
                      setPlaylists([]);
                      setLiked([]);
                      setWatchLater([]);
                      setHistory([]);
                      setDownloads([]);
                      showToast('Đã đặt lại toàn bộ dữ liệu');
                    }}
                  />
                </div>
              )}
            </div>
          </main>

        {/* Bottom Persistent Player Bar */}
        {currentItem && (
          <PlayerBar
            item={currentItem}
            t={t}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            volume={volume}
            muted={muted}
            shuffle={shuffle}
            loopMode={loopMode}
            speed={speed}
            sleepRemainingSec={sleepRemainingSec}
            onTogglePlay={handleTogglePlay}
            onPrev={handlePrev}
            onNext={handleNext}
            onToggleShuffle={() => setShuffle((s) => !s)}
            onCycleLoop={() => setLoopMode((m) => cycleLoopMode(m))}
            onSeek={handleSeek}
            onVolumeChange={(v) => {
              setVolume(v);
              if (v > 0 && muted) setMuted(false);
            }}
            onToggleMute={() => setMuted((m) => !m)}
            onOpenEq={() => setEqOpen(true)}
            onSpeedChange={setSpeed}
            onSetSleepTimer={(min) => {
              setSleepRemainingSec(min === null ? null : min * 60);
              showToast(min === null ? 'Đã tắt hẹn giờ ngủ' : `Hẹn giờ ngủ: ${min} phút`);
            }}
            onExpand={() => setPlayerExpanded(true)}
          />
        )}
        </div>
      </div>

      {/* Expanded Now Playing Overlay */}
      {playerExpanded && currentItem && (
        <NowPlayingView
          item={currentItem}
          queue={queue}
          currentIndex={currentIndex}
          sponsorSegments={sponsorSegments}
          sponsorBlockEnabled={adblock.sponsorBlockEnabled}
          isPlaying={isPlaying}
          audioOnly={audioOnly}
          isLiked={likedIds.has(currentItem.id)}
          isWatchLater={watchLaterIds.has(currentItem.id)}
          eqPresetName={eqPresetLabel}
          speed={speed}
          lang={settings.language}
          t={t}
          onMinimize={() => setPlayerExpanded(false)}
          onTogglePlay={handleTogglePlay}
          onToggleAudioOnly={() => setAudioOnly((a) => !a)}
          onToggleLike={toggleLike}
          onToggleWatchLater={toggleWatchLater}
          onAddToPlaylist={(it) => setPlaylistModalItem(it)}
          onOpenDownload={(it) => setDownloadModalItem(it)}
          onOpenEq={() => setEqOpen(true)}
          onSelectQueueIndex={(idx) => {
            if (queue[idx]) {
              setCurrentIndex(idx);
              setCurrentTime(0);
              setDuration(queue[idx].durationSec || 0);
              setIsPlaying(true);
              recordHistory(queue[idx]);
            }
          }}
          onRemoveQueueIndex={handleRemoveQueueIndex}
          onMoveQueueItem={handleMoveQueueItem}
          localMediaSlot={!audioOnly ? localMediaElement : undefined}
        />
      )}

      {/* Equalizer Modal */}
      {eqOpen && (
        <EqualizerModal
          eq={eq}
          stableVolume={settings.stableVolume}
          lang={settings.language}
          t={t}
          isLocalActive={Boolean(isLocalActive)}
          onChange={setEq}
          onImportLocalFiles={(files) => {
            handleImportLocalFiles(files);
            setEqOpen(false);
            setSection('library');
          }}
          onClose={() => setEqOpen(false)}
        />
      )}

      {/* Playlist Modal */}
      {playlistModalItem && (
        <PlaylistModal
          item={playlistModalItem}
          playlists={playlists}
          t={t}
          onToggleItemInPlaylist={toggleItemInPlaylist}
          onCreatePlaylist={(name, first) => {
            createPlaylist(name, first);
            setPlaylistModalItem(null);
          }}
          onClose={() => setPlaylistModalItem(null)}
        />
      )}

      {/* Download Modal */}
      {downloadModalItem && (
        <DownloadModal
          item={downloadModalItem}
          t={t}
          onAddTask={(task) => {
            setDownloads((prev) => [task, ...prev]);
            showToast(`Đã thêm ${task.format.toUpperCase()} (${task.quality}) vào hàng đợi tải`);
          }}
          onClose={() => setDownloadModalItem(null)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-[60] -translate-x-1/2 rounded-xl border border-app-outline bg-app-elevated px-4 py-2.5 text-[13px] font-medium text-app-ink-strong shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
