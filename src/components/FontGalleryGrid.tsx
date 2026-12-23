import React, { useEffect, useRef, useState } from 'react';
import { Check, Download, Sparkles } from 'lucide-react';
import { ASPECT_RATIOS, TELUGU_FONTS, type TeluguFont } from '../constants/slideConfig';
import { SlideCanvas, type SlideRenderSettings } from './SlideCanvas';

interface FontGalleryGridProps {
  settings: SlideRenderSettings;
  onSelectFont: (font: TeluguFont) => void;
  onBatchDownload: () => void;
  isBatchExporting: boolean;
  batchProgress: { current: number; total: number } | null;
}

const MiniSlideCard: React.FC<{
  font: TeluguFont;
  settings: SlideRenderSettings;
  isSelected: boolean;
  onSelect: () => void;
}> = ({ font, settings, isSelected, onSelect }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.32);

  const ratio16x9 = ASPECT_RATIOS[0];

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setScale(w / ratio16x9.baseWidth);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ratio16x9.baseWidth]);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group text-left rounded-xl border transition-all duration-150 overflow-hidden bg-[#09090B] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
        isSelected
          ? 'border-sky-500 ring-1 ring-sky-500/40 shadow-lg shadow-sky-500/10'
          : 'border-zinc-800/80 hover:border-zinc-600'
      }`}
    >
      <div
        ref={containerRef}
        className="relative w-full aspect-video overflow-hidden bg-zinc-950"
      >
        <div
          style={{
            width: `${ratio16x9.baseWidth}px`,
            height: `${ratio16x9.baseHeight}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          className="pointer-events-none"
        >
          <SlideCanvas
            settings={{
              ...settings,
              font,
              ratio: ratio16x9,
            }}
          />
        </div>

        {isSelected && (
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500 text-zinc-950 text-[11px] font-semibold shadow">
            <Check className="w-3 h-3 stroke-[2.5]" />
            Active
          </div>
        )}
      </div>

      <div className="px-3.5 py-2.5 flex items-center justify-between border-t border-zinc-800/70 bg-[#09090B]">
        <div className="min-w-0">
          <div className="text-sm font-medium text-zinc-100 truncate group-hover:text-white">
            {font.name}
          </div>
          <div className="text-[11px] text-zinc-400 truncate">{font.tag}</div>
        </div>
        <span
          style={{ fontFamily: font.family }}
          className="text-base text-zinc-300 pl-2 shrink-0"
        >
          తెలుగు
        </span>
      </div>
    </button>
  );
};

export const FontGalleryGrid: React.FC<FontGalleryGridProps> = ({
  settings,
  onSelectFont,
  onBatchDownload,
  isBatchExporting,
  batchProgress,
}) => {
  return (
    <div className="w-full h-full overflow-y-auto p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-400" />
              Font Variations Gallery ({TELUGU_FONTS.length})
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Live 16:9 previews of your active slide across all {TELUGU_FONTS.length} Telugu fonts. Click any card to apply it.
            </p>
          </div>

          <button
            type="button"
            onClick={onBatchDownload}
            disabled={isBatchExporting}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {isBatchExporting && batchProgress
              ? `Exporting ${batchProgress.current}/${batchProgress.total}...`
              : `Download All ${TELUGU_FONTS.length} Variations (PNG)`}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 pb-10">
          {TELUGU_FONTS.map((font) => (
            <MiniSlideCard
              key={font.id}
              font={font}
              settings={settings}
              isSelected={settings.font.id === font.id}
              onSelect={() => onSelectFont(font)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
