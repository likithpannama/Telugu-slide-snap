import React, { useEffect, useRef, useState } from 'react';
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
  onClose: () => void;
}

export const FullscreenPresenter: React.FC<FullscreenPresenterProps> = ({
  slides,
  initialIndex,
  ratio,
  onClose,
}) => {
  const [index, setIndex] = useState(initialIndex);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // Request browser fullscreen on mount
  useEffect(() => {
    const el = document.documentElement;
    if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {
        // Ignore if fullscreen is blocked; overlay still works
      });
    }
    return () => {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  // Responsive scale to fill screen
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

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        setIndex((prev) => Math.min(prev + 1, slides.length - 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setIndex((prev) => Math.max(prev - 1, 0));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [slides.length, onClose]);

  const slide = slides[index] ?? slides[0];
  const font = TELUGU_FONTS.find((f) => f.id === slide.fontId) ?? TELUGU_FONTS[0];
  const theme = SLIDE_THEMES.find((t) => t.id === slide.themeId) ?? SLIDE_THEMES[0];

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 bg-black flex items-center justify-center select-none"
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

      {/* Subtle Floating Navigation Controls */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900/85 border border-zinc-700/70 backdrop-blur-md text-xs text-zinc-200 opacity-30 hover:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={() => setIndex((prev) => Math.max(prev - 1, 0))}
          disabled={index === 0}
          className="p-1 rounded-full hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
          title="Previous Slide (←)"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <span className="font-mono px-2 tabular-nums">
          {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
        </span>

        <button
          type="button"
          onClick={() => setIndex((prev) => Math.min(prev + 1, slides.length - 1))}
          disabled={index === slides.length - 1}
          className="p-1 rounded-full hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
          title="Next Slide (→)"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div className="w-px h-4 bg-zinc-700 mx-1" />

        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-full hover:bg-zinc-800 text-zinc-300 hover:text-white cursor-pointer"
          title="Exit Presentation (Esc)"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
