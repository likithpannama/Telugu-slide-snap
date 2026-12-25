import { useCallback, useEffect, useRef, useState } from 'react';
import { toBlob, toJpeg, toPng } from 'html-to-image';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Archive,
  Bold,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Eraser,
  ExternalLink,
  FileImage,
  Grid,
  Italic,
  Maximize2,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ASPECT_RATIOS,
  type AspectRatioId,
  FONT_COLOR_SWATCHES,
  LAYOUT_MODES,
  SAMPLE_PRESETS,
  SLIDE_THEMES,
  type SlideData,
  TELUGU_FONTS,
  type TeluguFont,
  createSlide,
} from './constants/slideConfig';
import { SlideCanvas, type SlideRenderSettings } from './components/SlideCanvas';
import { FontGalleryGrid } from './components/FontGalleryGrid';
import { SlideFilmstrip } from './components/SlideFilmstrip';
import { FullscreenPresenter } from './components/FullscreenPresenter';
import {
  SYNC_STORAGE_KEY,
  type SyncDeckPayload,
  type SyncMessage,
  createSyncChannel,
  saveDeckToStorage,
} from './utils/presenterSync';

type ViewTab = 'editor' | 'gallery';

function triggerDownload(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function App() {
  const [activeTab, setActiveTab] = useState<ViewTab>('editor');
  const [ratioId, setRatioId] = useState<AspectRatioId>('16:9');

  const [slides, setSlides] = useState<SlideData[]>(() => [
    createSlide({
      text: SAMPLE_PRESETS[0].text,
      mode: SAMPLE_PRESETS[0].mode,
    }),
  ]);
  const [activeSlideId, setActiveSlideId] = useState<string>(() => slides[0].id);

  const [isInlineEditing, setIsInlineEditing] = useState<boolean>(false);
  const [isPresenting, setIsPresenting] = useState<boolean>(false);
  const [isPresentMenuOpen, setIsPresentMenuOpen] = useState<boolean>(false);
  const [isPresenterConnected, setIsPresenterConnected] = useState<boolean>(false);
  const presentMenuRef = useRef<HTMLDivElement>(null);
  const syncChannelRef = useRef<BroadcastChannel | null>(null);

  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isBatchExporting, setIsBatchExporting] = useState<boolean>(false);
  const [batchProgress, setBatchProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  // Overrides used temporarily during off-screen batch/ZIP export
  const [exportOverride, setExportOverride] = useState<{
    slide: SlideData;
    slideNumber: string;
  } | null>(null);

  const activeSlideIndex = Math.max(
    0,
    slides.findIndex((s) => s.id === activeSlideId)
  );
  const activeSlide = slides[activeSlideIndex] ?? slides[0];

  const ratio = ASPECT_RATIOS.find((r) => r.id === ratioId) ?? ASPECT_RATIOS[0];
  const activeFont =
    TELUGU_FONTS.find((f) => f.id === activeSlide.fontId) ?? TELUGU_FONTS[0];
  const activeTheme =
    SLIDE_THEMES.find((t) => t.id === activeSlide.themeId) ?? SLIDE_THEMES[0];

  const updateActiveSlide = useCallback(
    (patch: Partial<SlideData>) => {
      setSlides((prev) =>
        prev.map((s) => (s.id === activeSlide.id ? { ...s, ...patch } : s))
      );
    },
    [activeSlide.id]
  );

  // Multi-slide deck operations
  const handleAddSlide = () => {
    const newSlide = createSlide({
      fontId: activeSlide.fontId,
      themeId: activeSlide.themeId,
      mode: activeSlide.mode,
      align: activeSlide.align,
      fontSizePx: activeSlide.fontSizePx,
      fontScale: activeSlide.fontScale,
      padding: activeSlide.padding,
      autoFit: activeSlide.autoFit,
      showFooter: activeSlide.showFooter,
      footerLabel: activeSlide.footerLabel,
    });
    setSlides((prev) => [...prev, newSlide]);
    setActiveSlideId(newSlide.id);
    setIsInlineEditing(false);
  };

  const handleDuplicateSlide = () => {
    const { id: _ignoredId, ...rest } = activeSlide;
    const clone = createSlide(rest);
    setSlides((prev) => {
      const idx = prev.findIndex((s) => s.id === activeSlide.id);
      const next = [...prev];
      next.splice(idx + 1, 0, clone);
      return next;
    });
    setActiveSlideId(clone.id);
    setIsInlineEditing(false);
  };

  const handleDeleteSlide = (id: string) => {
    if (slides.length <= 1) return;
    const idx = slides.findIndex((s) => s.id === id);
    const remaining = slides.filter((s) => s.id !== id);
    setSlides(remaining);
    if (id === activeSlide.id) {
      const nextIdx = Math.min(idx, remaining.length - 1);
      setActiveSlideId(remaining[nextIdx].id);
    }
    setIsInlineEditing(false);
  };

  const handleMoveSlide = (fromIndex: number, toIndex: number) => {
    setSlides((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const buildRenderSettings = (
    slide: SlideData,
    slideNum: string
  ): SlideRenderSettings => {
    const f = TELUGU_FONTS.find((x) => x.id === slide.fontId) ?? TELUGU_FONTS[0];
    const t = SLIDE_THEMES.find((x) => x.id === slide.themeId) ?? SLIDE_THEMES[0];
    return {
      text: slide.text,
      mode: slide.mode,
      font: f,
      theme: t,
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
      slideNumber: slideNum,
      footerLabel: slide.footerLabel,
    };
  };

  const currentSlideNumber = String(activeSlideIndex + 1).padStart(2, '0');
  const currentRenderSettings = buildRenderSettings(activeSlide, currentSlideNumber);

  const exportRenderSettings = exportOverride
    ? buildRenderSettings(exportOverride.slide, exportOverride.slideNumber)
    : currentRenderSettings;

  // Responsive stage scaling
  const stageRef = useRef<HTMLDivElement>(null);
  const slideStageWrapperRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState<number>(0.72);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateScale = () => {
      const availableW = Math.max(el.clientWidth - 64, 240);
      const availableH = Math.max(el.clientHeight - 76, 180);
      const scaleW = availableW / ratio.baseWidth;
      const scaleH = availableH / ratio.baseHeight;
      setPreviewScale(Math.min(scaleW, scaleH, 1.15));
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ratio.baseWidth, ratio.baseHeight, activeTab]);

  // Click outside slide wrapper exits inline editing
  useEffect(() => {
    if (!isInlineEditing) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        slideStageWrapperRef.current &&
        !slideStageWrapperRef.current.contains(e.target as Node)
      ) {
        setIsInlineEditing(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isInlineEditing]);

  // Close Present dropdown on outside click or Escape
  useEffect(() => {
    if (!isPresentMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        presentMenuRef.current &&
        !presentMenuRef.current.contains(e.target as Node)
      ) {
        setIsPresentMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPresentMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isPresentMenuOpen]);

  // Real-time 2-screen sync (BroadcastChannel + localStorage fallback)
  const latestDeckRef = useRef<SyncDeckPayload>({
    slides,
    activeSlideIndex,
    ratioId,
    updatedAt: Date.now(),
  });
  latestDeckRef.current = {
    slides,
    activeSlideIndex,
    ratioId,
    updatedAt: Date.now(),
  };

  useEffect(() => {
    const ch = createSyncChannel();
    syncChannelRef.current = ch;

    if (ch) {
      ch.onmessage = (event: MessageEvent<SyncMessage>) => {
        const msg = event.data;
        if (msg.type === 'PRESENTER_HELLO') {
          setIsPresenterConnected(true);
          saveDeckToStorage(latestDeckRef.current);
          ch.postMessage({
            type: 'DECK_STATE',
            payload: latestDeckRef.current,
          } satisfies SyncMessage);
        } else if (msg.type === 'PRESENTER_BYE') {
          setIsPresenterConnected(false);
        } else if (msg.type === 'NAVIGATE_SLIDE') {
          const target = latestDeckRef.current.slides[msg.payload.activeSlideIndex];
          if (target) {
            setActiveSlideId(target.id);
          }
        }
      };
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === SYNC_STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as SyncDeckPayload;
          const target = latestDeckRef.current.slides[parsed.activeSlideIndex];
          if (target) {
            setActiveSlideId(target.id);
          }
        } catch {
          // Ignore malformed storage payload
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener('storage', handleStorage);
      ch?.close();
      syncChannelRef.current = null;
    };
  }, []);

  // Broadcast updated deck state whenever slides, active slide, or ratio changes
  useEffect(() => {
    const payload: SyncDeckPayload = {
      slides,
      activeSlideIndex,
      ratioId,
      updatedAt: Date.now(),
    };
    saveDeckToStorage(payload);
    syncChannelRef.current?.postMessage({
      type: 'DECK_STATE',
      payload,
    } satisfies SyncMessage);
  }, [slides, activeSlideIndex, ratioId]);

  const handleOpenExternalPresenter = () => {
    const payload: SyncDeckPayload = {
      slides,
      activeSlideIndex,
      ratioId,
      updatedAt: Date.now(),
    };
    saveDeckToStorage(payload);
    const presenterUrl = `${window.location.origin}${window.location.pathname}?mode=present`;
    window.open(presenterUrl, '_blank');
    setIsPresentMenuOpen(false);
    setIsPresenterConnected(true);
  };

  const handleDisconnectPresenter = () => {
    syncChannelRef.current?.postMessage({
      type: 'CLOSE_PRESENTER',
    } satisfies SyncMessage);
    setIsPresenterConnected(false);
  };

  const exportRef = useRef<HTMLDivElement>(null);

  const showToast = useCallback((msg: string) => {
    setExportStatus(msg);
    setTimeout(() => {
      setExportStatus((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const ensureFontsReady = async () => {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  };

  const handleDownloadPng = async () => {
    if (!exportRef.current || isExporting) return;
    setIsExporting(true);
    try {
      await ensureFontsReady();
      const dataUrl = await toPng(exportRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        width: ratio.baseWidth,
        height: ratio.baseHeight,
      });
      const filename = `slide-${currentSlideNumber}-${activeFont.id}-${ratio.id.replace(':', 'x')}.png`;
      triggerDownload(dataUrl, filename);
      showToast(`Saved ${ratio.exportWidth}×${ratio.exportHeight} PNG`);
    } catch (err) {
      console.error('PNG export failed:', err);
      showToast('Export failed — please try again');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadJpeg = async () => {
    if (!exportRef.current || isExporting) return;
    setIsExporting(true);
    try {
      await ensureFontsReady();
      const dataUrl = await toJpeg(exportRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        quality: 0.95,
        backgroundColor: activeTheme.bg,
        width: ratio.baseWidth,
        height: ratio.baseHeight,
      });
      const filename = `slide-${currentSlideNumber}-${activeFont.id}-${ratio.id.replace(':', 'x')}.jpg`;
      triggerDownload(dataUrl, filename);
      showToast(`Saved ${ratio.exportWidth}×${ratio.exportHeight} JPEG`);
    } catch (err) {
      console.error('JPEG export failed:', err);
      showToast('JPEG export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyToClipboard = async () => {
    if (!exportRef.current || isExporting) return;
    setIsExporting(true);
    try {
      await ensureFontsReady();
      const blob = await toBlob(exportRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        width: ratio.baseWidth,
        height: ratio.baseHeight,
      });
      if (!blob) throw new Error('Failed to generate image blob');

      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob }),
        ]);
        setCopied(true);
        showToast('Copied HD slide to clipboard!');
        setTimeout(() => setCopied(false), 2000);
      } else {
        showToast('Clipboard API unavailable in this context');
      }
    } catch (err) {
      console.error('Clipboard copy failed:', err);
      showToast('Clipboard copy blocked by browser permissions');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadAllSlidesZip = async () => {
    if (!exportRef.current || isBatchExporting) return;
    setIsBatchExporting(true);
    setBatchProgress({ current: 0, total: slides.length });

    try {
      const zip = new JSZip();
      for (let i = 0; i < slides.length; i++) {
        const s = slides[i];
        const numStr = String(i + 1).padStart(2, '0');
        setExportOverride({ slide: s, slideNumber: numStr });
        setBatchProgress({ current: i + 1, total: slides.length });

        await new Promise((r) => setTimeout(r, 80));
        await ensureFontsReady();

        if (exportRef.current) {
          const blob = await toBlob(exportRef.current, {
            cacheBust: true,
            pixelRatio: 2,
            width: ratio.baseWidth,
            height: ratio.baseHeight,
          });
          if (blob) {
            zip.file(`slide-${numStr}.png`, blob);
          }
        }
      }

      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, `telugu-slides-${ratio.id.replace(':', 'x')}.zip`);
      showToast(`Downloaded ${slides.length} slides as ZIP!`);
    } catch (err) {
      console.error('ZIP export failed:', err);
      showToast('ZIP export encountered an error');
    } finally {
      setExportOverride(null);
      setIsBatchExporting(false);
      setBatchProgress(null);
    }
  };

  const handleBatchDownloadAllFonts = async () => {
    if (!exportRef.current || isBatchExporting) return;
    setIsBatchExporting(true);
    setBatchProgress({ current: 0, total: TELUGU_FONTS.length });

    try {
      for (let i = 0; i < TELUGU_FONTS.length; i++) {
        const targetFont = TELUGU_FONTS[i];
        setExportOverride({
          slide: { ...activeSlide, fontId: targetFont.id },
          slideNumber: currentSlideNumber,
        });
        setBatchProgress({ current: i + 1, total: TELUGU_FONTS.length });

        await new Promise((r) => setTimeout(r, 80));
        await ensureFontsReady();

        if (exportRef.current) {
          const dataUrl = await toPng(exportRef.current, {
            cacheBust: true,
            pixelRatio: 2,
            width: ratio.baseWidth,
            height: ratio.baseHeight,
          });
          triggerDownload(
            dataUrl,
            `slide-${currentSlideNumber}-${targetFont.id}-${ratio.id.replace(':', 'x')}.png`
          );
        }
        await new Promise((r) => setTimeout(r, 180));
      }
      showToast(`Downloaded all ${TELUGU_FONTS.length} font variations!`);
    } catch (err) {
      console.error('Batch export error:', err);
      showToast('Batch export encountered an error');
    } finally {
      setExportOverride(null);
      setIsBatchExporting(false);
      setBatchProgress(null);
    }
  };

  const effectiveTextColor = activeSlide.textColor || activeTheme.text;

  return (
    <div className="h-screen w-screen flex flex-col bg-[#09090B] text-zinc-100 overflow-hidden">
      {/* Top Toolbar */}
      <header className="h-14 shrink-0 border-b border-zinc-800/80 bg-[#09090B] px-4 flex items-center justify-between gap-3 z-20">
        {/* Left: Brand & View Switcher */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-7 h-7 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 font-bold text-sm">
              తె
            </div>
            <div className="leading-tight hidden sm:block">
              <span className="text-sm font-semibold tracking-tight text-zinc-100">
                Telugu Slide Snap
              </span>
              <span className="ml-2 text-[10px] font-medium px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">
                Studio
              </span>
            </div>
          </div>

          <div className="h-5 w-px bg-zinc-800 hidden sm:block" />

          {/* Editor vs Font Variations Gallery */}
          <nav className="flex items-center bg-zinc-900/90 p-0.5 rounded-lg border border-zinc-800">
            <button
              type="button"
              onClick={() => setActiveTab('editor')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                activeTab === 'editor'
                  ? 'bg-zinc-800 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Editor
            </button>
            <button
              type="button"
              onClick={() => {
                setIsInlineEditing(false);
                setActiveTab('gallery');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                activeTab === 'gallery'
                  ? 'bg-zinc-800 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              Fonts ({TELUGU_FONTS.length})
            </button>
          </nav>
        </div>

        {/* Center: Aspect Ratio Selector */}
        <div className="hidden lg:flex items-center gap-1 bg-zinc-900/90 p-0.5 rounded-lg border border-zinc-800">
          {ASPECT_RATIOS.map((r) => (
            <button
              key={r.id}
              type="button"
              title={r.description}
              onClick={() => setRatioId(r.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                ratioId === r.id
                  ? 'bg-sky-500 text-zinc-950 font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {/* Right: Present Dropdown, Live Synced Badge & Export Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isPresenterConnected && (
            <div className="hidden sm:inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Live Synced</span>
              <button
                type="button"
                onClick={() => {
                  const next = Math.min(activeSlideIndex + 1, slides.length - 1);
                  setActiveSlideId(slides[next].id);
                }}
                disabled={activeSlideIndex >= slides.length - 1}
                title="Jump to next slide"
                className="p-0.5 rounded hover:bg-emerald-500/20 disabled:opacity-30 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleDisconnectPresenter}
                title="Close presenter tab"
                className="p-0.5 rounded hover:bg-emerald-500/20 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Present Dropdown */}
          <div ref={presentMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setIsPresentMenuOpen((prev) => !prev)}
              title="Present options"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 text-xs font-medium transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span className="hidden md:inline">Present</span>
              <ChevronDown className="w-3 h-3 opacity-80" />
            </button>

            {isPresentMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl bg-[#18181B] border border-zinc-800 shadow-2xl p-1.5 z-50">
                <button
                  type="button"
                  onClick={() => {
                    setIsPresentMenuOpen(false);
                    setIsInlineEditing(false);
                    setIsPresenting(true);
                  }}
                  className="w-full flex items-start gap-3 p-2.5 rounded-lg hover:bg-zinc-800/80 text-left transition cursor-pointer"
                >
                  <div className="p-1.5 rounded-md bg-sky-500/15 text-sky-400 shrink-0 mt-0.5">
                    <Maximize2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-100">
                      Same Tab (Fullscreen)
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      Present right here in fullscreen
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleOpenExternalPresenter}
                  className="w-full flex items-start gap-3 p-2.5 rounded-lg hover:bg-zinc-800/80 text-left transition cursor-pointer mt-0.5"
                >
                  <div className="p-1.5 rounded-md bg-emerald-500/15 text-emerald-400 shrink-0 mt-0.5">
                    <ExternalLink className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-100">
                      New Tab (2nd Screen)
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      Opens a synced presenter tab for projectors
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopyToClipboard}
            disabled={isExporting || isBatchExporting}
            title="Copy crisp HD PNG to clipboard"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-medium transition disabled:opacity-50 cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-zinc-400" />
            )}
            <span className="hidden xl:inline">{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJpeg}
            disabled={isExporting || isBatchExporting}
            title="Download current slide as JPEG (2x HD)"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-medium transition disabled:opacity-50 cursor-pointer"
          >
            <FileImage className="w-3.5 h-3.5 text-zinc-400" />
            <span className="hidden xl:inline">JPEG</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadAllSlidesZip}
            disabled={isExporting || isBatchExporting}
            title="Download all slides in deck as ZIP"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-medium transition disabled:opacity-50 cursor-pointer"
          >
            <Archive className="w-3.5 h-3.5 text-zinc-400" />
            <span className="hidden sm:inline">
              {isBatchExporting && batchProgress
                ? `${batchProgress.current}/${batchProgress.total}`
                : `ZIP (${slides.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={isExporting || isBatchExporting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExporting ? 'Exporting...' : 'PNG'}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Control Panel (#09090B) */}
        <aside className="w-[330px] lg:w-[360px] shrink-0 border-r border-zinc-800/80 bg-[#09090B] flex flex-col overflow-y-auto">
          <div className="p-4 space-y-5">
            {/* Telugu Text Input */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="telugu-input"
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-400"
                >
                  Slide {currentSlideNumber} Content
                </label>
                <button
                  type="button"
                  onClick={() => updateActiveSlide({ text: '' })}
                  className="inline-flex items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-300 transition cursor-pointer"
                >
                  <Eraser className="w-3 h-3" />
                  Clear
                </button>
              </div>

              <textarea
                id="telugu-input"
                rows={5}
                value={activeSlide.text}
                onChange={(e) => updateActiveSlide({ text: e.target.value })}
                placeholder="మొదటి లైన్: టైటిల్&#10;మిగిలిన లైన్లు: బాడీ లేదా • బుల్లెట్ పాయింట్లు"
                style={{ fontFamily: activeFont.family, lineHeight: 1.6 }}
                className="w-full rounded-xl bg-zinc-900/90 border border-zinc-800 focus:border-sky-500/70 focus:ring-1 focus:ring-sky-500/40 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none resize-y transition"
              />

              {/* Quick Sample Presets */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SAMPLE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      updateActiveSlide({
                        text: preset.text,
                        mode: preset.mode,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800/90 text-[11px] text-zinc-300 transition cursor-pointer"
                  >
                    <Sparkles className="w-2.5 h-2.5 text-sky-400" />
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Layout Modes (5 modes) */}
            <div className="space-y-2.5 pt-2 border-t border-zinc-800/70">
              <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Layout Mode
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {LAYOUT_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updateActiveSlide({ mode: m.id })}
                    className={`py-1.5 px-2.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
                      activeSlide.mode === m.id
                        ? 'bg-zinc-800 border-zinc-600 text-white'
                        : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Mobile/Tablet Aspect Ratio fallback */}
              <div className="lg:hidden pt-1">
                <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                  Aspect Ratio
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {ASPECT_RATIOS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRatioId(r.id)}
                      className={`py-1.5 rounded-md border text-xs font-medium transition cursor-pointer ${
                        ratioId === r.id
                          ? 'bg-sky-500 border-sky-500 text-zinc-950 font-semibold'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Font Family Selector (16 fonts) */}
            <div className="pt-2 border-t border-zinc-800/70">
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="font-select"
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-400"
                >
                  Telugu Font ({TELUGU_FONTS.length})
                </label>
                <button
                  type="button"
                  onClick={() => setActiveTab('gallery')}
                  className="text-[11px] font-medium text-sky-400 hover:text-sky-300 transition cursor-pointer"
                >
                  Compare all →
                </button>
              </div>
              <select
                id="font-select"
                value={activeFont.id}
                onChange={(e) => updateActiveSlide({ fontId: e.target.value })}
                className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-sky-500/70 cursor-pointer"
              >
                {TELUGU_FONTS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} — {f.tag}
                  </option>
                ))}
              </select>
            </div>

            {/* Refined Presentation Themes (7 themes, no green) */}
            <div className="pt-2 border-t border-zinc-800/70">
              <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
                Presentation Theme
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {SLIDE_THEMES.map((t) => {
                  const active = activeTheme.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateActiveSlide({ themeId: t.id })}
                      className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition cursor-pointer ${
                        active
                          ? 'bg-zinc-800/90 border-sky-500/60 text-white'
                          : 'bg-zinc-900/50 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          style={{
                            backgroundColor: t.bg,
                            borderColor: t.accent,
                          }}
                          className="w-4 h-4 rounded-full border-2 shrink-0"
                        />
                        <span className="font-medium">{t.name}</span>
                      </div>
                      <span
                        style={{ backgroundColor: t.accent }}
                        className="w-2 h-2 rounded-full opacity-90"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Alignment & Typography Panel */}
            <div className="pt-2 border-t border-zinc-800/70 space-y-4">
              {/* Alignment: Left / Center / Right */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Alignment
                </span>
                <div className="flex items-center bg-zinc-900 p-0.5 rounded-lg border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => updateActiveSlide({ align: 'left' })}
                    className={`p-1.5 rounded-md transition cursor-pointer ${
                      activeSlide.align === 'left'
                        ? 'bg-zinc-800 text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                    title="Align Left"
                  >
                    <AlignLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateActiveSlide({ align: 'center' })}
                    className={`p-1.5 rounded-md transition cursor-pointer ${
                      activeSlide.align === 'center'
                        ? 'bg-zinc-800 text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                    title="Align Center"
                  >
                    <AlignCenter className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateActiveSlide({ align: 'right' })}
                    className={`p-1.5 rounded-md transition cursor-pointer ${
                      activeSlide.align === 'right'
                        ? 'bg-zinc-800 text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                    title="Align Right"
                  >
                    <AlignRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Font Size (px) */}
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-400">Font Size (px)</span>
                <div className="flex items-center gap-1 bg-zinc-900 rounded-lg border border-zinc-800 p-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveSlide({
                        fontSizePx: Math.max(14, activeSlide.fontSizePx - 2),
                      })
                    }
                    className="p-1 rounded hover:bg-zinc-800 text-zinc-300 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <input
                    type="number"
                    min={14}
                    max={72}
                    value={activeSlide.fontSizePx}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        updateActiveSlide({
                          fontSizePx: Math.min(72, Math.max(14, val)),
                        });
                      }
                    }}
                    className="w-11 bg-transparent text-center text-xs font-mono text-zinc-100 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveSlide({
                        fontSizePx: Math.min(72, activeSlide.fontSizePx + 2),
                      })
                    }
                    className="p-1 rounded hover:bg-zinc-800 text-zinc-300 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Font Color Picker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-400">Font Color</span>
                  {activeSlide.textColor && (
                    <button
                      type="button"
                      onClick={() => updateActiveSlide({ textColor: null })}
                      className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      Theme default
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {FONT_COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updateActiveSlide({ textColor: hex })}
                      style={{ backgroundColor: hex }}
                      title={hex}
                      className={`w-5 h-5 rounded-full border transition cursor-pointer ${
                        effectiveTextColor.toLowerCase() === hex.toLowerCase()
                          ? 'border-sky-400 ring-2 ring-sky-500/40 scale-110'
                          : 'border-zinc-700 hover:scale-105'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    value={effectiveTextColor}
                    onChange={(e) =>
                      updateActiveSlide({ textColor: e.target.value })
                    }
                    title="Custom color"
                    className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer p-0"
                  />
                </div>
              </div>

              {/* Auto-Fit Text Toggle (ON by default) */}
              <label className="flex items-center justify-between cursor-pointer pt-1">
                <div>
                  <span className="text-xs text-zinc-200 font-medium block">
                    Auto-Fit Text
                  </span>
                  <span className="text-[10px] text-zinc-500">
                    Prevents overflow & preserves vattulu
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={activeSlide.autoFit}
                  onChange={(e) =>
                    updateActiveSlide({ autoFit: e.target.checked })
                  }
                  className="w-4 h-4 rounded accent-sky-500 cursor-pointer"
                />
              </label>

              {/* Font Scale Slider */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-zinc-400">Font Scale</span>
                  <span className="font-mono text-zinc-300">
                    {activeSlide.fontScale}%
                  </span>
                </div>
                <input
                  type="range"
                  min={70}
                  max={140}
                  step={5}
                  value={activeSlide.fontScale}
                  onChange={(e) =>
                    updateActiveSlide({ fontScale: Number(e.target.value) })
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>

              {/* Slide Padding Slider (kept intact) */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-zinc-400">Slide Padding</span>
                  <span className="font-mono text-zinc-300">
                    {activeSlide.padding}px
                  </span>
                </div>
                <input
                  type="range"
                  min={32}
                  max={96}
                  step={4}
                  value={activeSlide.padding}
                  onChange={(e) =>
                    updateActiveSlide({ padding: Number(e.target.value) })
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>

              {/* Slide Number & Footer Toggle */}
              <div className="space-y-2.5 pt-1">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs text-zinc-300">
                    Slide Number & Footer
                  </span>
                  <input
                    type="checkbox"
                    checked={activeSlide.showFooter}
                    onChange={(e) =>
                      updateActiveSlide({ showFooter: e.target.checked })
                    }
                    className="w-4 h-4 rounded accent-sky-500 cursor-pointer"
                  />
                </label>

                {activeSlide.showFooter && (
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={activeSlide.footerLabel}
                      onChange={(e) =>
                        updateActiveSlide({ footerLabel: e.target.value })
                      }
                      placeholder="Footer label"
                      className="col-span-2 rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-sky-500/70"
                    />
                    <div className="col-span-1 rounded-lg bg-zinc-900/60 border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-400 text-center font-mono">
                      {currentSlideNumber}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Right Stage Canvas (#111114) + Filmstrip */}
        <main className="flex-1 bg-[#111114] relative flex flex-col min-w-0 overflow-hidden">
          {activeTab === 'editor' ? (
            <>
              <div
                ref={stageRef}
                className="flex-1 flex flex-col items-center justify-center p-6 relative overflow-hidden"
              >
                <div ref={slideStageWrapperRef} className="relative flex flex-col items-center">
                  {/* Canva-style Floating Mini-Toolbar when double-clicking inline */}
                  {isInlineEditing && (
                    <div className="mb-3 z-30 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-900/95 border border-zinc-700/80 shadow-xl backdrop-blur-md text-xs">
                      {/* Font Size */}
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveSlide({
                            fontSizePx: Math.max(14, activeSlide.fontSizePx - 2),
                          })
                        }
                        className="p-1 rounded hover:bg-zinc-800 text-zinc-200 cursor-pointer"
                        title="Decrease font size"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min={14}
                        max={72}
                        value={activeSlide.fontSizePx}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (!Number.isNaN(v)) {
                            updateActiveSlide({
                              fontSizePx: Math.min(72, Math.max(14, v)),
                            });
                          }
                        }}
                        className="w-10 bg-zinc-800/80 rounded px-1 py-0.5 text-center font-mono text-zinc-100 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveSlide({
                            fontSizePx: Math.min(72, activeSlide.fontSizePx + 2),
                          })
                        }
                        className="p-1 rounded hover:bg-zinc-800 text-zinc-200 cursor-pointer"
                        title="Increase font size"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>

                      <div className="w-px h-4 bg-zinc-700 mx-0.5" />

                      {/* Color swatches + custom picker */}
                      <div className="flex items-center gap-1">
                        {FONT_COLOR_SWATCHES.slice(0, 5).map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => updateActiveSlide({ textColor: hex })}
                            style={{ backgroundColor: hex }}
                            className={`w-4 h-4 rounded-full border cursor-pointer ${
                              effectiveTextColor.toLowerCase() === hex.toLowerCase()
                                ? 'border-sky-400 scale-110'
                                : 'border-zinc-600'
                            }`}
                          />
                        ))}
                        <input
                          type="color"
                          value={effectiveTextColor}
                          onChange={(e) =>
                            updateActiveSlide({ textColor: e.target.value })
                          }
                          title="Custom hex color"
                          className="w-5 h-5 rounded bg-transparent border-0 cursor-pointer p-0"
                        />
                      </div>

                      <div className="w-px h-4 bg-zinc-700 mx-0.5" />

                      {/* Bold / Italic */}
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveSlide({ isBold: !activeSlide.isBold })
                        }
                        className={`p-1 rounded transition cursor-pointer ${
                          activeSlide.isBold
                            ? 'bg-sky-500 text-zinc-950'
                            : 'text-zinc-300 hover:bg-zinc-800'
                        }`}
                        title="Bold"
                      >
                        <Bold className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveSlide({ isItalic: !activeSlide.isItalic })
                        }
                        className={`p-1 rounded transition cursor-pointer ${
                          activeSlide.isItalic
                            ? 'bg-sky-500 text-zinc-950'
                            : 'text-zinc-300 hover:bg-zinc-800'
                        }`}
                        title="Italic"
                      >
                        <Italic className="w-3.5 h-3.5" />
                      </button>

                      <div className="w-px h-4 bg-zinc-700 mx-0.5" />

                      {/* Alignment */}
                      <button
                        type="button"
                        onClick={() => updateActiveSlide({ align: 'left' })}
                        className={`p-1 rounded cursor-pointer ${
                          activeSlide.align === 'left'
                            ? 'bg-zinc-700 text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <AlignLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateActiveSlide({ align: 'center' })}
                        className={`p-1 rounded cursor-pointer ${
                          activeSlide.align === 'center'
                            ? 'bg-zinc-700 text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <AlignCenter className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateActiveSlide({ align: 'right' })}
                        className={`p-1 rounded cursor-pointer ${
                          activeSlide.align === 'right'
                            ? 'bg-zinc-700 text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <AlignRight className="w-3.5 h-3.5" />
                      </button>

                      <div className="w-px h-4 bg-zinc-700 mx-0.5" />

                      <button
                        type="button"
                        onClick={() => setIsInlineEditing(false)}
                        className="px-2 py-0.5 rounded bg-sky-500 text-zinc-950 font-semibold hover:bg-sky-400 cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  )}

                  {/* Scaled Live Slide Wrapper */}
                  <div
                    style={{
                      width: `${ratio.baseWidth * previewScale}px`,
                      height: `${ratio.baseHeight * previewScale}px`,
                    }}
                    className={`relative shadow-2xl shadow-black/70 rounded-lg overflow-hidden transition-[width,height] duration-150 ${
                      isInlineEditing
                        ? 'ring-2 ring-sky-500/80'
                        : 'ring-1 ring-white/10'
                    }`}
                  >
                    <div
                      style={{
                        width: `${ratio.baseWidth}px`,
                        height: `${ratio.baseHeight}px`,
                        transform: `scale(${previewScale})`,
                        transformOrigin: 'top left',
                      }}
                    >
                      <SlideCanvas
                        settings={currentRenderSettings}
                        isEditing={isInlineEditing}
                        onStartEdit={() => setIsInlineEditing(true)}
                        onChangeText={(val) => updateActiveSlide({ text: val })}
                        onEndEdit={() => setIsInlineEditing(false)}
                      />
                    </div>
                  </div>
                </div>

                {/* Bottom Stage Metadata Bar */}
                <div className="mt-3 flex items-center gap-3 text-[11px] text-zinc-500">
                  <span>
                    Slide {currentSlideNumber}/{String(slides.length).padStart(2, '0')}
                  </span>
                  <span>•</span>
                  <span>
                    {ratio.id} ({ratio.exportWidth}×{ratio.exportHeight}px)
                  </span>
                  <span>•</span>
                  <span className="text-zinc-400">{activeFont.name}</span>
                  <span>•</span>
                  <span>Double-click slide to edit inline</span>
                </div>
              </div>

              {/* Multi-Slide Filmstrip Bar */}
              <SlideFilmstrip
                slides={slides}
                activeSlideId={activeSlide.id}
                ratio={ratio}
                onSelectSlide={(id) => {
                  setIsInlineEditing(false);
                  setActiveSlideId(id);
                }}
                onAddSlide={handleAddSlide}
                onDuplicateSlide={handleDuplicateSlide}
                onDeleteSlide={handleDeleteSlide}
                onMoveSlide={handleMoveSlide}
              />
            </>
          ) : (
            <FontGalleryGrid
              settings={currentRenderSettings}
              onSelectFont={(selectedFont: TeluguFont) => {
                updateActiveSlide({ fontId: selectedFont.id });
                setActiveTab('editor');
              }}
              onBatchDownload={handleBatchDownloadAllFonts}
              isBatchExporting={isBatchExporting}
              batchProgress={batchProgress}
            />
          )}

          {/* Floating Toast Notification */}
          {exportStatus && (
            <div className="fixed bottom-32 right-5 z-50 px-4 py-2.5 rounded-xl bg-zinc-900/95 border border-zinc-700 text-xs font-medium text-zinc-100 shadow-xl backdrop-blur-md flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              {exportStatus}
            </div>
          )}
        </main>
      </div>

      {/* Fullscreen Presentation Overlay */}
      {isPresenting && (
        <FullscreenPresenter
          slides={slides}
          initialIndex={activeSlideIndex}
          ratio={ratio}
          onSlideChange={(idx) => {
            const target = slides[idx];
            if (target) setActiveSlideId(target.id);
          }}
          onClose={() => setIsPresenting(false)}
        />
      )}

      {/* Off-screen unscaled export node (pixelRatio: 2 -> crisp HD output) */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-10000px',
          top: 0,
          pointerEvents: 'none',
          zIndex: -1,
        }}
      >
        <SlideCanvas ref={exportRef} settings={exportRenderSettings} />
      </div>
    </div>
  );
}

export default App;
