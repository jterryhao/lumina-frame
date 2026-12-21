import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Images,
  Maximize,
  Minimize,
  Moon,
  Pause,
  Play,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react';
import { FrameOverlays } from './components/FrameOverlays';
import { GalleryDrawer } from './components/GalleryDrawer';
import { SettingsDrawer } from './components/SettingsDrawer';
import { ShareModal } from './components/ShareModal';
import { SAMPLE_PHOTOS } from './data/samplePhotos';
import { DEFAULT_SETTINGS, type AlbumId, type FramePhoto, type FrameSettings } from './types';
import { deleteUserPhoto, loadUserPhotos, saveUserPhoto } from './utils/photoDb';

const SETTINGS_STORAGE_KEY = 'lumina-frame-settings-v1';
const SAMPLE_META_STORAGE_KEY = 'lumina-frame-sample-meta-v1';

interface SampleMeta {
  favorites: Record<string, boolean>;
  deletedIds: string[];
}

function loadSettings(): FrameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadSampleMeta(): SampleMeta {
  try {
    const raw = localStorage.getItem(SAMPLE_META_STORAGE_KEY);
    if (!raw) return { favorites: {}, deletedIds: [] };
    return JSON.parse(raw) as SampleMeta;
  } catch {
    return { favorites: {}, deletedIds: [] };
  }
}

function buildSamplePhotos(meta: SampleMeta): FramePhoto[] {
  return SAMPLE_PHOTOS.filter((p) => !meta.deletedIds.includes(p.id)).map((p) => ({
    ...p,
    favorite: meta.favorites[p.id] ?? p.favorite,
  }));
}

function isWithinSleepSchedule(start: string, end: string): boolean {
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const s = sh * 60 + sm;
  const e = eh * 60 + em;
  if (s === e) return false;
  return s < e ? cur >= s && cur < e : cur >= s || cur < e;
}

export function App() {
  const [sampleMeta, setSampleMeta] = useState<SampleMeta>(loadSampleMeta);
  const [photos, setPhotos] = useState<FramePhoto[]>(() => buildSamplePhotos(loadSampleMeta()));
  const [settings, setSettings] = useState<FrameSettings>(loadSettings);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [previousPhoto, setPreviousPhoto] = useState<FramePhoto | null>(null);
  const [transitionKey, setTransitionKey] = useState(0);
  const [progress, setProgress] = useState(0);

  const [hudVisible, setHudVisible] = useState(true);
  const [activeDrawer, setActiveDrawer] = useState<'none' | 'gallery' | 'settings'>('none');
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [manualSleep, setManualSleep] = useState(false);
  const [scheduleDismissed, setScheduleDismissed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [wakeLockActive, setWakeLockActive] = useState(false);

  const hudTimerRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const wakeLockSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  // Load persisted user photos from IndexedDB on startup
  useEffect(() => {
    let active = true;
    loadUserPhotos().then((saved) => {
      if (!active || saved.length === 0) return;
      setPhotos((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const uniqueSaved = saved.filter((p) => !existingIds.has(p.id));
        return [...uniqueSaved, ...prev];
      });
    });
    return () => {
      active = false;
    };
  }, []);

  // Save settings
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  // Save sample photo metadata (favorites & deleted sample IDs)
  useEffect(() => {
    try {
      localStorage.setItem(SAMPLE_META_STORAGE_KEY, JSON.stringify(sampleMeta));
    } catch {
      // ignore storage errors
    }
  }, [sampleMeta]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  // Filtered playlist
  const playlist = useMemo(() => {
    return photos.filter((p) => {
      if (settings.selectedAlbum === 'all') return true;
      if (settings.selectedAlbum === 'favorites') return p.favorite;
      return p.album === settings.selectedAlbum;
    });
  }, [photos, settings.selectedAlbum]);

  const safeIndex = playlist.length > 0 ? currentIndex % playlist.length : 0;
  const currentPhoto = playlist[safeIndex];

  const isScheduleSleeping =
    settings.sleepScheduleEnabled &&
    !scheduleDismissed &&
    isWithinSleepSchedule(settings.sleepStart, settings.sleepEnd);
  const isSleeping = manualSleep || isScheduleSleeping;

  // Clear previous photo after transition ends
  useEffect(() => {
    if (!previousPhoto) return;
    const t = window.setTimeout(() => setPreviousPhoto(null), 1300);
    return () => window.clearTimeout(t);
  }, [previousPhoto, transitionKey]);

  const advanceSlide = useCallback(
    (direction: 1 | -1) => {
      if (playlist.length <= 1) return;
      const cur = playlist[safeIndex];
      setPreviousPhoto(cur ?? null);
      setTransitionKey((k) => k + 1);
      setProgress(0);
      setCurrentIndex((prev) => {
        if (settings.shuffle && direction === 1 && playlist.length > 2) {
          let next = prev;
          while (next === prev % playlist.length) {
            next = Math.floor(Math.random() * playlist.length);
          }
          return next;
        }
        return (prev + direction + playlist.length) % playlist.length;
      });
    },
    [playlist, safeIndex, settings.shuffle]
  );

  // Auto-advance timer with progress bar
  useEffect(() => {
    if (!settings.autoPlay || playlist.length <= 1 || isSleeping) {
      return;
    }
    const durationMs = settings.intervalSeconds * 1000;
    const stepMs = 100;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs / durationMs) * 100;
        if (next >= 100) {
          advanceSlide(1);
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [settings.autoPlay, settings.intervalSeconds, playlist.length, isSleeping, advanceSlide]);

  // Wake Lock API
  useEffect(() => {
    let cancelled = false;
    async function syncWakeLock() {
      if (!wakeLockSupported) return;
      if (settings.keepScreenAwake && !isSleeping) {
        try {
          if (!wakeLockRef.current) {
            const sentinel = await navigator.wakeLock.request('screen');
            if (!cancelled) {
              wakeLockRef.current = sentinel;
              setWakeLockActive(true);
              sentinel.addEventListener('release', () => {
                wakeLockRef.current = null;
                setWakeLockActive(false);
              });
            }
          }
        } catch {
          setWakeLockActive(false);
        }
      } else if (wakeLockRef.current) {
        await wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
        setWakeLockActive(false);
      }
    }
    syncWakeLock();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncWakeLock();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [settings.keepScreenAwake, wakeLockSupported, isSleeping]);

  // Fullscreen change listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast('Fullscreen is not available in this view');
    }
  }, [showToast]);

  // Auto-hide HUD
  const revealHud = useCallback(() => {
    setHudVisible(true);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    if (activeDrawer === 'none' && !shareModalOpen) {
      hudTimerRef.current = window.setTimeout(() => setHudVisible(false), 3800);
    }
  }, [activeDrawer, shareModalOpen]);

  useEffect(() => {
    revealHud();
    return () => {
      if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    };
  }, [revealHud]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        if (shareModalOpen) setShareModalOpen(false);
        else if (activeDrawer !== 'none') setActiveDrawer('none');
        else if (manualSleep) setManualSleep(false);
        return;
      }
      if (isSleeping) return;
      if (e.key === 'ArrowRight') {
        advanceSlide(1);
        revealHud();
      } else if (e.key === 'ArrowLeft') {
        advanceSlide(-1);
        revealHud();
      } else if (e.key === ' ') {
        e.preventDefault();
        setSettings((s) => ({ ...s, autoPlay: !s.autoPlay }));
        revealHud();
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDrawer, shareModalOpen, manualSleep, isSleeping, advanceSlide, revealHud, toggleFullscreen]);

  const updateSetting = useCallback(
    <K extends keyof FrameSettings>(key: K, value: FrameSettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
      if (key === 'sleepScheduleEnabled') setScheduleDismissed(false);
      if (key === 'selectedAlbum') {
        setCurrentIndex(0);
        setProgress(0);
      }
    },
    []
  );

  const handleToggleFavorite = useCallback((photoId: string) => {
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.id !== photoId) return p;
        const updated = { ...p, favorite: !p.favorite };
        if (updated.isUserUpload) {
          void saveUserPhoto(updated);
        } else {
          setSampleMeta((meta) => ({
            ...meta,
            favorites: { ...meta.favorites, [photoId]: updated.favorite },
          }));
        }
        return updated;
      })
    );
  }, []);

  const handleDeletePhoto = useCallback((photoId: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === photoId);
      if (target?.isUserUpload) {
        void deleteUserPhoto(photoId);
      } else {
        setSampleMeta((meta) => ({
          ...meta,
          deletedIds: meta.deletedIds.includes(photoId)
            ? meta.deletedIds
            : [...meta.deletedIds, photoId],
        }));
      }
      return prev.filter((p) => p.id !== photoId);
    });
    setProgress(0);
  }, []);

  const handleUploadFiles = useCallback(
    (files: FileList) => {
      const imageFiles = Array.from(files).filter((file) => file.type.startsWith('image/'));
      if (imageFiles.length === 0) {
        showToast('Please select image files (JPG, PNG, WebP, etc.)');
        return;
      }
      imageFiles.forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          const src = String(reader.result);
          const img = new Image();
          img.onload = () => {
            const newPhoto: FramePhoto = {
              id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              src,
              title: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
              dateTaken: new Date().toLocaleDateString([], {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              }),
              album: 'moments',
              favorite: false,
              orientation: img.naturalHeight > img.naturalWidth ? 'portrait' : 'landscape',
              isUserUpload: true,
            };
            void saveUserPhoto(newPhoto);
            setPhotos((prev) => [newPhoto, ...prev]);
            setSettings((prev) => ({ ...prev, selectedAlbum: 'all' }));
            setCurrentIndex(0);
            setProgress(0);
            setTransitionKey((k) => k + 1);
          };
          img.src = src;
        };
        reader.readAsDataURL(file);
      });
      showToast(
        `Saved ${imageFiles.length} photo${imageFiles.length > 1 ? 's' : ''} to this device`
      );
    },
    [showToast]
  );

  const handleReceiveSharedPhoto = useCallback(
    (newPhoto: FramePhoto) => {
      void saveUserPhoto(newPhoto);
      setPhotos((prev) => [newPhoto, ...prev]);
      setSettings((prev) => ({ ...prev, selectedAlbum: 'all' }));
      setPreviousPhoto(currentPhoto ?? null);
      setCurrentIndex(0);
      setProgress(0);
      setTransitionKey((k) => k + 1);
      showToast(`New photo received from ${newPhoto.sender}!`);
    },
    [currentPhoto, showToast]
  );

  const handleSelectPhoto = useCallback(
    (photoId: string) => {
      const idx = playlist.findIndex((p) => p.id === photoId);
      if (idx !== -1) {
        setPreviousPhoto(currentPhoto ?? null);
        setCurrentIndex(idx);
        setProgress(0);
        setTransitionKey((k) => k + 1);
      }
    },
    [playlist, currentPhoto]
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 48) {
      advanceSlide(dx < 0 ? 1 : -1);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget === e.target) setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleUploadFiles(e.dataTransfer.files);
    }
  };

  const renderSlide = (photo: FramePhoto, mode: 'active' | 'exiting', keyId: string) => {
    const isKenBurns = settings.transition === 'ken-burns' && settings.autoPlay && !isSleeping;
    const transitionClass =
      settings.transition === 'none' ? '' : `transition-${settings.transition}`;

    return (
      <div
        key={keyId}
        className={`slide-layer ${transitionClass} ${
          mode === 'active' ? 'is-entering' : 'is-exiting'
        } ${mode === 'active' && isKenBurns ? 'ken-burns-active' : ''}`}
        style={
          {
            '--slide-duration': `${settings.intervalSeconds + 2}s`,
          } as React.CSSProperties
        }
      >
        {settings.fitMode === 'smart-fill' && (
          <img src={photo.src} alt="" className="slide-blur-bg" aria-hidden="true" />
        )}
        <div className="slide-image-wrap">
          <img src={photo.src} alt={photo.title} className={`slide-image fit-${settings.fitMode}`} />
        </div>
      </div>
    );
  };

  const dimOpacity = (100 - settings.brightness) / 100;

  return (
    <div
      className={`app-stage bezel-${settings.frameBezel}`}
      onMouseMove={revealHud}
      onClick={revealHud}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className={`frame-shell bezel-${settings.frameBezel}`}>
        <div className={`frame-matte ${settings.showMatte ? 'with-matte' : ''}`}>
          <div
            className={`frame-screen ${hudVisible && !isSleeping ? 'hud-visible' : ''}`}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Slide Viewport */}
            <div className="slide-stage">
              {playlist.length === 0 ? (
                <div className="empty-state">
                  <Images size={40} opacity={0.45} />
                  <p>No photos in this album yet.</p>
                  <button
                    className="primary-btn"
                    onClick={() => updateSetting('selectedAlbum', 'all' as AlbumId)}
                  >
                    Show All Photos
                  </button>
                </div>
              ) : (
                <>
                  {previousPhoto &&
                    settings.transition !== 'none' &&
                    renderSlide(previousPhoto, 'exiting', `prev-${transitionKey}-${previousPhoto.id}`)}
                  {currentPhoto &&
                    renderSlide(currentPhoto, 'active', `cur-${transitionKey}-${currentPhoto.id}`)}
                </>
              )}
            </div>

            {/* Overlays */}
            <FrameOverlays
              photo={currentPhoto}
              settings={settings}
              isSleeping={isSleeping}
              onWake={() => {
                setManualSleep(false);
                setScheduleDismissed(true);
                revealHud();
              }}
            />

            {/* Progress Bar */}
            {settings.showProgressBar && settings.autoPlay && playlist.length > 1 && !isSleeping && (
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
            )}

            {/* Brightness & Night Tint */}
            <div className="dim-overlay" style={{ opacity: dimOpacity }} />
            <div className="night-tint" style={{ opacity: settings.nightMode ? 1 : 0 }} />

            {/* Auto-hiding Floating HUD */}
            {!isSleeping && (
              <nav
                className={`hud-bar ${hudVisible ? 'visible' : ''}`}
                onClick={(e) => e.stopPropagation()}
                aria-label="Frame controls"
              >
                <button
                  className="hud-btn"
                  onClick={() => advanceSlide(-1)}
                  title="Previous photo (Left Arrow)"
                  aria-label="Previous photo"
                >
                  <ChevronLeft size={19} />
                </button>

                <button
                  className="hud-btn active"
                  onClick={() => updateSetting('autoPlay', !settings.autoPlay)}
                  title={settings.autoPlay ? 'Pause slideshow (Space)' : 'Play slideshow (Space)'}
                  aria-label={settings.autoPlay ? 'Pause slideshow' : 'Play slideshow'}
                >
                  {settings.autoPlay ? <Pause size={17} /> : <Play size={17} />}
                </button>

                <button
                  className="hud-btn"
                  onClick={() => advanceSlide(1)}
                  title="Next photo (Right Arrow)"
                  aria-label="Next photo"
                >
                  <ChevronRight size={19} />
                </button>

                {playlist.length > 0 && (
                  <span className="hud-counter">
                    {safeIndex + 1} / {playlist.length}
                  </span>
                )}

                <span className="hud-divider" />

                <button
                  className={`hud-btn ${settings.shuffle ? 'active' : ''}`}
                  onClick={() => updateSetting('shuffle', !settings.shuffle)}
                  title="Toggle shuffle"
                  aria-label="Toggle shuffle"
                >
                  <Shuffle size={16} />
                </button>

                {currentPhoto && (
                  <button
                    className={`hud-btn ${currentPhoto.favorite ? 'liked' : ''}`}
                    onClick={() => handleToggleFavorite(currentPhoto.id)}
                    title={currentPhoto.favorite ? 'Remove from favorites' : 'Add to favorites'}
                    aria-label="Favorite photo"
                  >
                    <Heart size={16} fill={currentPhoto.favorite ? 'currentColor' : 'none'} />
                  </button>
                )}

                <span className="hud-divider" />

                <button
                  className="hud-btn"
                  onClick={() => setActiveDrawer('gallery')}
                  aria-label="Open photos and albums"
                >
                  <Images size={16} />
                  <span className="hud-btn-label">Photos</span>
                </button>

                <button
                  className="hud-btn"
                  onClick={() => setActiveDrawer('settings')}
                  aria-label="Open settings"
                >
                  <SlidersHorizontal size={16} />
                  <span className="hud-btn-label">Settings</span>
                </button>

                <button
                  className="hud-btn"
                  onClick={() => setManualSleep(true)}
                  title="Sleep mode preview"
                  aria-label="Enter sleep mode"
                >
                  <Moon size={16} />
                </button>

                <button
                  className="hud-btn"
                  onClick={toggleFullscreen}
                  title="Toggle fullscreen (F)"
                  aria-label="Toggle fullscreen"
                >
                  {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
                </button>
              </nav>
            )}

            {/* Toast Notification */}
            {toast && (
              <div className="toast-banner" role="status">
                <Sparkles size={15} color="#f0b96e" />
                <span>{toast}</span>
              </div>
            )}

            {/* Drag & Drop Overlay */}
            {isDragging && (
              <div className="drop-overlay">
                <Upload size={38} color="#f0b96e" />
                <p>Drop photos to add them to your frame</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Drawers & Modal */}
      {activeDrawer === 'gallery' && (
        <GalleryDrawer
          photos={photos}
          selectedAlbum={settings.selectedAlbum}
          currentPhotoId={currentPhoto?.id}
          onSelectAlbum={(album) => updateSetting('selectedAlbum', album)}
          onSelectPhoto={handleSelectPhoto}
          onToggleFavorite={handleToggleFavorite}
          onDeletePhoto={handleDeletePhoto}
          onUploadFiles={handleUploadFiles}
          onOpenShareModal={() => {
            setActiveDrawer('none');
            setShareModalOpen(true);
          }}
          onResetSamples={() => {
            const freshMeta: SampleMeta = { favorites: {}, deletedIds: [] };
            setSampleMeta(freshMeta);
            setPhotos((prev) => {
              const uploads = prev.filter((p) => p.isUserUpload);
              return [...uploads, ...SAMPLE_PHOTOS];
            });
            updateSetting('selectedAlbum', 'all');
            setCurrentIndex(0);
            showToast('Sample photos restored');
          }}
          onClose={() => setActiveDrawer('none')}
        />
      )}

      {activeDrawer === 'settings' && (
        <SettingsDrawer
          settings={settings}
          wakeLockSupported={wakeLockSupported}
          wakeLockActive={wakeLockActive}
          onUpdate={updateSetting}
          onTriggerSleepPreview={() => {
            setActiveDrawer('none');
            setManualSleep(true);
          }}
          onClose={() => setActiveDrawer('none')}
        />
      )}

      {shareModalOpen && (
        <ShareModal
          onClose={() => setShareModalOpen(false)}
          onReceivePhoto={handleReceiveSharedPhoto}
        />
      )}
    </div>
  );
}

export default App;
