import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CopyPlus,
  Plus,
  X,
} from 'lucide-react';
import {
  type AspectRatioOption,
  SLIDE_THEMES,
  type SlideData,
  TELUGU_FONTS,
} from '../constants/slideConfig';
import { SlideCanvas } from './SlideCanvas';

interface SlideFilmstripProps {
  slides: SlideData[];
  activeSlideId: string;
  ratio: AspectRatioOption;
  onSelectSlide: (id: string) => void;
  onAddSlide: () => void;
  onDuplicateSlide: () => void;
  onDeleteSlide: (id: string) => void;
  onMoveSlide: (fromIndex: number, toIndex: number) => void;
}

export const SlideFilmstrip: React.FC<SlideFilmstripProps> = ({
  slides,
  activeSlideId,
  ratio,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlide,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  // Compute uniform thumbnail scale based on fixed 72px height
  const thumbHeight = 72;
  const thumbScale = thumbHeight / ratio.baseHeight;
  const thumbWidth = Math.round(ratio.baseWidth * thumbScale);

  return (
    <div className="h-[112px] shrink-0 border-t border-zinc-800/80 bg-[#09090B] px-4 flex items-center gap-3 overflow-x-auto">
      {/* Thumbnails */}
      <div className="flex items-center gap-2.5">
        {slides.map((slide, index) => {
          const isActive = slide.id === activeSlideId;
          const slideFont =
            TELUGU_FONTS.find((f) => f.id === slide.fontId) ?? TELUGU_FONTS[0];
          const slideTheme =
            SLIDE_THEMES.find((t) => t.id === slide.themeId) ?? SLIDE_THEMES[0];
          const numStr = String(index + 1).padStart(2, '0');

          return (
            <div
              key={slide.id}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== index) {
                  onMoveSlide(dragIndex, index);
                }
                setDragIndex(null);
              }}
              onDragEnd={() => setDragIndex(null)}
              onClick={() => onSelectSlide(slide.id)}
              className={`group relative shrink-0 rounded-lg border transition-all cursor-pointer p-1 bg-zinc-950 ${
                isActive
                  ? 'border-sky-500 ring-1 ring-sky-500/40 shadow-md shadow-sky-500/10'
                  : 'border-zinc-800 hover:border-zinc-600'
              }`}
            >
              {/* Mini Slide Preview */}
              <div
                style={{
                  width: `${thumbWidth}px`,
                  height: `${thumbHeight}px`,
                }}
                className="relative overflow-hidden rounded-[4px]"
              >
                <div
                  style={{
                    width: `${ratio.baseWidth}px`,
                    height: `${ratio.baseHeight}px`,
                    transform: `scale(${thumbScale})`,
                    transformOrigin: 'top left',
                  }}
                  className="pointer-events-none"
                >
                  <SlideCanvas
                    settings={{
                      text: slide.text,
                      mode: slide.mode,
                      font: slideFont,
                      theme: slideTheme,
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
                      slideNumber: numStr,
                      footerLabel: slide.footerLabel,
                    }}
                  />
                </div>
              </div>

              {/* Slide Number Badge */}
              <span
                className={`absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold leading-none ${
                  isActive
                    ? 'bg-sky-500 text-zinc-950'
                    : 'bg-black/75 text-zinc-300'
                }`}
              >
                {numStr}
              </span>

              {/* Hover Controls: Reorder & Delete */}
              <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-1.5 right-1.5 flex items-center gap-0.5">
                {index > 0 && (
                  <button
                    type="button"
                    title="Move Left"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveSlide(index, index - 1);
                    }}
                    className="p-0.5 rounded bg-zinc-900/90 hover:bg-zinc-700 text-zinc-200 border border-zinc-700/70"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                )}
                {index < slides.length - 1 && (
                  <button
                    type="button"
                    title="Move Right"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveSlide(index, index + 1);
                    }}
                    className="p-0.5 rounded bg-zinc-900/90 hover:bg-zinc-700 text-zinc-200 border border-zinc-700/70"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                )}
                {slides.length > 1 && (
                  <button
                    type="button"
                    title="Delete Slide"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSlide(slide.id);
                    }}
                    className="p-0.5 rounded bg-zinc-900/90 hover:bg-rose-600 text-zinc-200 border border-zinc-700/70"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add & Duplicate Actions */}
      <div className="flex items-center gap-2 pl-2 border-l border-zinc-800/80 shrink-0">
        <button
          type="button"
          onClick={onAddSlide}
          title="Add New Blank Slide"
          className="h-[78px] px-3.5 rounded-lg border border-dashed border-zinc-700 hover:border-sky-500/70 bg-zinc-900/40 hover:bg-zinc-900 text-zinc-300 hover:text-white flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition cursor-pointer"
        >
          <Plus className="w-4 h-4 text-sky-400" />
          <span>New Slide</span>
        </button>

        <button
          type="button"
          onClick={onDuplicateSlide}
          title="Duplicate Active Slide"
          className="h-[78px] px-3.5 rounded-lg border border-zinc-800 hover:border-zinc-600 bg-zinc-900/70 hover:bg-zinc-800 text-zinc-300 hover:text-white flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition cursor-pointer"
        >
          <CopyPlus className="w-4 h-4 text-zinc-300" />
          <span>Duplicate</span>
        </button>
      </div>
    </div>
  );
};
