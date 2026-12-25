import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  type AspectRatioOption,
  SLIDE_THEMES,
  type SlideData,
  TELUGU_FONTS,
} from '../constants/slideConfig';
import { SlideCanvas } from './SlideCanvas';

interface FullscreenPresenterProps {
  slides: SlideData[];
  initialIndex: number;
  ratio: AspectRatioOption;
  onSlideChange?: (index: number) => void;
  onClose: () => void;
}

export const FullscreenPresenter: React.FC<FullscreenPresenterProps> = ({
  slides,
  initialIndex,
  ratio,
  onSlideChange,
  onClose,
}) => {
  const [index, setIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideTimerRef = useRef<number | null>(null);
  const isHoveringBarRef = useRef(false);

  const scheduleHide = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      if (!isHoveringBarRef.current) {
        setControlsVisible(false);
      }
    }, 2200);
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

  // Request browser fullscreen on mount
  useEffect(() => {
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    }

    const handleFullscreenChange = () => {
      // If user exited native fullscreen via Esc, close presenter overlay too
      if (!document.fullscreenElement) {
        onClose();
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [onClose]);

  // Responsive scale to fill screen edge-to-edge while preserving aspect ratio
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

  const goToIndex = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(next, slides.length - 1));
      setIndex(clamped);
      onSlideChange?.(clamped);
      revealControls();
    },
    [slides.length, onSlideChange, revealControls]
  );

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (
        e.key === 'ArrowRight' ||
        e.key === 'ArrowDown' ||
        e.key === ' ' ||
        e.key === 'PageDown'
      ) {
        e.preventDefault();
        goToIndex(index + 1);
      } else if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowUp' ||
        e.key === 'PageUp'
      ) {
        e.preventDefault();
        goToIndex(index - 1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [index, goToIndex, onClose]);

  const slide = slides[index] ?? slides[0];
  const font = TELUGU_FONTS.find((f) => f.id === slide.fontId) ?? TELUGU_FONTS[0];
  const theme = SLIDE_THEMES.find((t) => t.id === slide.themeId) ?? SLIDE_THEMES[0];

  return (
    <div
      onMouseMove={revealControls}
      className={`fixed inset-0 z-50 bg-black flex items-center justify-center select-none overflow-hidden ${
        controlsVisible ? 'cursor-default' : 'cursor-none'
      }`}
    >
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
              slideNumber: String(index + 1).padStart(2, '0'),
              footerLabel: slide.footerLabel,
            }}
          />
        </div>
      </div>

      {/* Auto-hiding bottom center controls */}
      <div
        onMouseEnter={() => {
          isHoveringBarRef.current = true;
          setControlsVisible(true);
        }}
        onMouseLeave={() => {
          isHoveringBarRef.current = false;
          scheduleHide();
        }}
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3.5 py-2 rounded-full bg-zinc-900/90 border border-zinc-700/70 backdrop-blur-md text-xs text-zinc-200 shadow-2xl transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={() => goToIndex(index - 1)}
          disabled={index === 0}
          className="p-1.5 rounded-full hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
          title="Previous Slide (← / ↑)"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <span className="font-mono px-2 tabular-nums text-zinc-100">
          {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
        </span>

        <button
          type="button"
          onClick={() => goToIndex(index + 1)}
          disabled={index === slides.length - 1}
          className="p-1.5 rounded-full hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
          title="Next Slide (→ / ↓ / Space)"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div className="w-px h-4 bg-zinc-700 mx-1" />

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-zinc-800 text-zinc-300 hover:text-white cursor-pointer"
          title="Exit Fullscreen (Esc)"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
