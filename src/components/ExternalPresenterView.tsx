import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from 'lucide-react';
import {
  ASPECT_RATIOS,
  SAMPLE_PRESETS,
  SLIDE_THEMES,
  TELUGU_FONTS,
  createSlide,
} from '../constants/slideConfig';
import { SlideCanvas } from './SlideCanvas';
import {
  SYNC_STORAGE_KEY,
  type SyncDeckPayload,
  type SyncMessage,
  createSyncChannel,
  loadDeckFromStorage,
  saveDeckToStorage,
} from '../utils/presenterSync';

export const ExternalPresenterView: React.FC = () => {
  const [deck, setDeck] = useState<SyncDeckPayload>(() => {
    const stored = loadDeckFromStorage();
    if (stored) return stored;
    return {
      slides: [
        createSlide({
          text: SAMPLE_PRESETS[0].text,
          mode: SAMPLE_PRESETS[0].mode,
        }),
      ],
      activeSlideIndex: 0,
      ratioId: '16:9',
      updatedAt: Date.now(),
    };
  });

  const [scale, setScale] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [disconnected, setDisconnected] = useState(false);
  const hideTimerRef = useRef<number | null>(null);
  const isHoveringRef = useRef(false);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const ratio =
    ASPECT_RATIOS.find((r) => r.id === deck.ratioId) ?? ASPECT_RATIOS[0];

  const scheduleHide = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      if (!isHoveringRef.current) {
        setControlsVisible(false);
      }
    }, 2400);
  }, []);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    scheduleHide();
  }, [scheduleHide]);

  useEffect(() => {
    scheduleHide();
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, [scheduleHide]);

  // Track native fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Responsive edge-to-edge scaling
  useEffect(() => {
    const updateScale = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setScale(Math.min(vw / ratio.baseWidth, vh / ratio.baseHeight));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [ratio.baseWidth, ratio.baseHeight]);

  // Real-time BroadcastChannel + localStorage fallback
  useEffect(() => {
    const ch = createSyncChannel();
    channelRef.current = ch;

    const handleMessage = (msg: SyncMessage) => {
      if (msg.type === 'DECK_STATE') {
        setDisconnected(false);
        setDeck(msg.payload);
      } else if (msg.type === 'NAVIGATE_SLIDE') {
        setDeck((prev) => ({
          ...prev,
          activeSlideIndex: Math.max(
            0,
            Math.min(msg.payload.activeSlideIndex, prev.slides.length - 1)
          ),
        }));
      } else if (msg.type === 'CLOSE_PRESENTER') {
        setDisconnected(true);
        window.close();
      }
    };

    if (ch) {
      ch.onmessage = (event: MessageEvent<SyncMessage>) => {
        handleMessage(event.data);
      };
      ch.postMessage({ type: 'PRESENTER_HELLO' } satisfies SyncMessage);
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === SYNC_STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as SyncDeckPayload;
          if (Array.isArray(parsed.slides) && parsed.slides.length > 0) {
            setDeck(parsed);
          }
        } catch {
          // Ignore malformed storage payload
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    const handleBeforeUnload = () => {
      ch?.postMessage({ type: 'PRESENTER_BYE' } satisfies SyncMessage);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      ch?.postMessage({ type: 'PRESENTER_BYE' } satisfies SyncMessage);
      ch?.close();
      channelRef.current = null;
    };
  }, []);

  const navigateSlide = useCallback(
    (nextIndex: number) => {
      setDeck((prev) => {
        const clamped = Math.max(0, Math.min(nextIndex, prev.slides.length - 1));
        const updated = { ...prev, activeSlideIndex: clamped, updatedAt: Date.now() };
        saveDeckToStorage(updated);
        channelRef.current?.postMessage({
          type: 'NAVIGATE_SLIDE',
          payload: { activeSlideIndex: clamped },
        } satisfies SyncMessage);
        return updated;
      });
      revealControls();
    },
    [revealControls]
  );

  // Keyboard navigation in 2nd screen tab
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (
        e.key === 'ArrowRight' ||
        e.key === 'ArrowDown' ||
        e.key === ' ' ||
        e.key === 'PageDown'
      ) {
        e.preventDefault();
        navigateSlide(deck.activeSlideIndex + 1);
      } else if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowUp' ||
        e.key === 'PageUp'
      ) {
        e.preventDefault();
        navigateSlide(deck.activeSlideIndex - 1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [deck.activeSlideIndex, navigateSlide]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen is blocked
    }
  };

  const safeIndex = Math.max(
    0,
    Math.min(deck.activeSlideIndex, deck.slides.length - 1)
  );
  const slide = deck.slides[safeIndex] ?? deck.slides[0];
  const font = TELUGU_FONTS.find((f) => f.id === slide.fontId) ?? TELUGU_FONTS[0];
  const theme = SLIDE_THEMES.find((t) => t.id === slide.themeId) ?? SLIDE_THEMES[0];

  return (
    <div
      onMouseMove={revealControls}
      className={`h-screen w-screen bg-black flex items-center justify-center select-none overflow-hidden ${
        controlsVisible ? 'cursor-default' : 'cursor-none'
      }`}
    >
      {/* Centered Edge-to-Edge Slide */}
      <div
        style={{
          width: `${ratio.baseWidth * scale}px`,
          height: `${ratio.baseHeight * scale}px`,
        }}
        className="relative overflow-hidden"
      >
        <div
          style={{
            width: `${ratio.baseWidth}px`,
            height: `${ratio.baseHeight}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <SlideCanvas
            settings={{
              text: slide.text,
              mode: slide.mode,
              font,
              theme,
              ratio,
              align: slide.align,
              fontSizePx: slide.fontSizePx,
              fontScale: slide.fontScale,
              textColor: slide.textColor,
              isBold: slide.isBold,
              isItalic: slide.isItalic,
              padding: slide.padding,
              autoFit: slide.autoFit,
              showFooter: slide.showFooter,
              slideNumber: String(safeIndex + 1).padStart(2, '0'),
              footerLabel: slide.footerLabel,
            }}
          />
        </div>
      </div>

      {/* Top-right subtle Enter Fullscreen button */}
      <button
        type="button"
        onClick={toggleFullscreen}
        onMouseEnter={() => {
          isHoveringRef.current = true;
          setControlsVisible(true);
        }}
        onMouseLeave={() => {
          isHoveringRef.current = false;
          scheduleHide();
        }}
        className={`fixed top-4 right-4 z-30 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/70 text-xs font-medium text-zinc-100 shadow-lg backdrop-blur-md transition-opacity duration-300 cursor-pointer ${
          controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {isFullscreen ? (
          <>
            <Minimize2 className="w-3.5 h-3.5 text-sky-400" />
            <span>Exit Fullscreen</span>
          </>
        ) : (
          <>
            <Maximize2 className="w-3.5 h-3.5 text-sky-400" />
            <span>Enter Fullscreen</span>
          </>
        )}
      </button>

      {/* Auto-hiding bottom navigation bar */}
      <div
        onMouseEnter={() => {
          isHoveringRef.current = true;
          setControlsVisible(true);
        }}
        onMouseLeave={() => {
          isHoveringRef.current = false;
          scheduleHide();
        }}
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3.5 py-2 rounded-full bg-zinc-900/90 border border-zinc-700/70 backdrop-blur-md text-xs text-zinc-200 shadow-2xl transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={() => navigateSlide(safeIndex - 1)}
          disabled={safeIndex === 0}
          className="p-1.5 rounded-full hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
          title="Previous Slide (←)"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <span className="font-mono px-2 tabular-nums text-zinc-100">
          {String(safeIndex + 1).padStart(2, '0')} / {String(deck.slides.length).padStart(2, '0')}
        </span>

        <button
          type="button"
          onClick={() => navigateSlide(safeIndex + 1)}
          disabled={safeIndex === deck.slides.length - 1}
          className="p-1.5 rounded-full hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
          title="Next Slide (→ / Space)"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {disconnected && (
          <span className="ml-1 pl-2 border-l border-zinc-700 text-amber-400">
            Disconnected
          </span>
        )}
      </div>
    </div>
  );
};
