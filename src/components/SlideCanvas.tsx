import React, { useLayoutEffect, useRef } from 'react';
import type {
  AspectRatioOption,
  LayoutMode,
  SlideTheme,
  TeluguFont,
} from '../constants/slideConfig';

export interface SlideRenderSettings {
  text: string;
  mode: LayoutMode;
  font: TeluguFont;
  theme: SlideTheme;
  ratio: AspectRatioOption;
  align: 'left' | 'center' | 'right';
  fontSizePx: number;
  fontScale: number;
  textColor: string | null;
  isBold: boolean;
  isItalic: boolean;
  padding: number;
  autoFit: boolean;
  showFooter: boolean;
  slideNumber: string;
  footerLabel: string;
}

interface SlideCanvasProps {
  settings: SlideRenderSettings;
  className?: string;
  isEditing?: boolean;
  onStartEdit?: () => void;
  onChangeText?: (value: string) => void;
  onEndEdit?: () => void;
}

function parseLines(rawText: string) {
  const lines = rawText
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line) => line.trim().length > 0);

  if (lines.length === 0) {
    return { title: '', bodyLines: [] as string[] };
  }

  return {
    title: lines[0].trim(),
    bodyLines: lines.slice(1),
  };
}

function isBulletLine(line: string): boolean {
  return /^[•\-*]\s+/.test(line.trim());
}

function stripBulletPrefix(line: string): string {
  return line.trim().replace(/^[•\-*]\s+/, '');
}

export const SlideCanvas = React.forwardRef<HTMLDivElement, SlideCanvasProps>(
  (
    {
      settings,
      className = '',
      isEditing = false,
      onStartEdit,
      onChangeText,
      onEndEdit,
    },
    ref
  ) => {
    const {
      text,
      mode,
      font,
      theme,
      ratio,
      align,
      fontSizePx,
      fontScale,
      textColor,
      isBold,
      isItalic,
      padding,
      autoFit,
      showFooter,
      slideNumber,
      footerLabel,
    } = settings;

    const contentAreaRef = useRef<HTMLDivElement>(null);
    const innerTextRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const primaryColor = textColor || theme.text;
    const secondaryColor = textColor || theme.mutedText;

    const scaleFactor = fontScale / 100;
    const isPortrait = ratio.id === '9:16';
    const isSquare = ratio.id === '1:1';
    const ratioBoost = isPortrait ? 0.92 : isSquare ? 0.94 : 1;

    const bodyPx = Math.round(fontSizePx * scaleFactor * ratioBoost);
    const titlePx = Math.round(fontSizePx * 1.55 * scaleFactor * ratioBoost);
    const quotePx = Math.round(fontSizePx * 1.65 * scaleFactor * ratioBoost);
    const lyricsPx = Math.round(fontSizePx * 1.28 * scaleFactor * ratioBoost);

    // Auto-fit text synchronously before paint so text never overflows or clips vattulu
    useLayoutEffect(() => {
      const container = contentAreaRef.current;
      const inner = innerTextRef.current;
      if (!container || !inner) return;

      if (!autoFit || isEditing) {
        inner.style.setProperty('--fit-scale', '1');
        return;
      }

      const fit = () => {
        inner.style.setProperty('--fit-scale', '1');
        const maxH = container.clientHeight - 4;
        const maxW = container.clientWidth - 4;
        if (maxH <= 0 || maxW <= 0) return;

        if (inner.scrollHeight <= maxH && inner.scrollWidth <= maxW) {
          return;
        }

        let low = 0.28;
        let high = 1.0;
        let best = 0.28;

        for (let i = 0; i < 9; i++) {
          const mid = (low + high) / 2;
          inner.style.setProperty('--fit-scale', mid.toFixed(4));
          if (inner.scrollHeight <= maxH && inner.scrollWidth <= maxW) {
            best = mid;
            low = mid;
          } else {
            high = mid;
          }
        }
        inner.style.setProperty('--fit-scale', best.toFixed(4));
      };

      fit();

      const observer = new ResizeObserver(fit);
      observer.observe(container);
      return () => observer.disconnect();
    }, [
      autoFit,
      isEditing,
      text,
      mode,
      font.id,
      ratio.baseWidth,
      ratio.baseHeight,
      align,
      fontSizePx,
      fontScale,
      padding,
      showFooter,
      isBold,
      isItalic,
    ]);

    // Focus inline textarea when entering edit mode
    useLayoutEffect(() => {
      if (isEditing && textareaRef.current) {
        textareaRef.current.focus();
        const len = textareaRef.current.value.length;
        textareaRef.current.setSelectionRange(len, len);
      }
    }, [isEditing]);

    const { title, bodyLines } = parseLines(text);
    const isEmpty = text.trim().length === 0;

    const alignFlex =
      align === 'center'
        ? 'items-center text-center'
        : align === 'right'
        ? 'items-end text-right'
        : 'items-start text-left';

    const titleWeight = isBold || font.supportsBold ? 700 : 400;
    const bodyWeight = isBold ? 700 : 400;
    const fontStyleVal = isItalic ? 'italic' : 'normal';

    const renderContent = () => {
      if (isEditing) {
        const editSize =
          mode === 'quote'
            ? quotePx
            : mode === 'lyrics'
            ? lyricsPx
            : bodyPx;
        return (
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => onChangeText?.(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                onEndEdit?.();
              }
            }}
            placeholder="మీ తెలుగు టెక్స్ట్ ఇక్కడ టైప్ చేయండి..."
            style={{
              fontFamily: font.family,
              fontSize: `${editSize}px`,
              lineHeight: 1.58,
              color: primaryColor,
              fontWeight: bodyWeight,
              fontStyle: fontStyleVal,
              textAlign: align,
            }}
            className="w-full h-full min-h-[160px] bg-transparent border border-sky-500/50 rounded-lg p-3 outline-none resize-none"
          />
        );
      }

      if (isEmpty) {
        return (
          <div
            style={{
              color: secondaryColor,
              fontSize: `calc(${bodyPx}px * var(--fit-scale, 1))`,
              lineHeight: 1.65,
            }}
            className="opacity-60 italic w-full"
          >
            డబుల్ క్లిక్ చేసి టైప్ చేయండి (Double-click to edit)...
          </div>
        );
      }

      if (mode === 'quote') {
        return (
          <div className={`w-full flex flex-col ${alignFlex}`}>
            <div
              style={{ backgroundColor: theme.accent }}
              className="w-12 h-1 rounded-full mb-5 opacity-90"
            />
            <div
              style={{
                fontSize: `calc(${quotePx}px * var(--fit-scale, 1))`,
                lineHeight: 1.58,
                fontWeight: titleWeight,
                fontStyle: fontStyleVal,
                color: primaryColor,
                paddingTop: '4px',
                paddingBottom: '6px',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
              className="w-full"
            >
              {text.trim()}
            </div>
          </div>
        );
      }

      if (mode === 'lyrics') {
        return (
          <div className={`w-full flex flex-col ${alignFlex}`}>
            <div
              style={{ backgroundColor: theme.accent }}
              className="w-8 h-[3px] rounded-full mb-4 opacity-80"
            />
            <div
              style={{
                fontSize: `calc(${lyricsPx}px * var(--fit-scale, 1))`,
                lineHeight: 1.68,
                fontWeight: bodyWeight,
                fontStyle: fontStyleVal,
                color: primaryColor,
                paddingTop: '4px',
                paddingBottom: '8px',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
              className="w-full"
            >
              {text.trim()}
            </div>
          </div>
        );
      }

      if (mode === 'split-accent') {
        return (
          <div
            style={{
              borderLeftColor: align === 'right' ? 'transparent' : theme.accent,
              borderRightColor: align === 'right' ? theme.accent : 'transparent',
            }}
            className={`w-full flex flex-col ${alignFlex} ${
              align === 'right' ? 'border-r-[5px] pr-6' : 'border-l-[5px] pl-6'
            }`}
          >
            <h1
              style={{
                fontSize: `calc(${titlePx}px * var(--fit-scale, 1))`,
                lineHeight: 1.55,
                fontWeight: titleWeight,
                fontStyle: fontStyleVal,
                color: primaryColor,
                margin: 0,
                paddingTop: '4px',
                paddingBottom: '6px',
                wordBreak: 'break-word',
              }}
              className="w-full"
            >
              {title}
            </h1>
            {bodyLines.length > 0 && (
              <div className={`w-full mt-2.5 flex flex-col gap-2 ${alignFlex}`}>
                {bodyLines.map((line, idx) => (
                  <p
                    key={idx}
                    style={{
                      fontSize: `calc(${bodyPx}px * var(--fit-scale, 1))`,
                      lineHeight: 1.6,
                      fontWeight: bodyWeight,
                      fontStyle: fontStyleVal,
                      color: secondaryColor,
                      margin: 0,
                      paddingTop: '2px',
                      paddingBottom: '3px',
                      wordBreak: 'break-word',
                    }}
                    className="w-full"
                  >
                    {isBulletLine(line) ? `• ${stripBulletPrefix(line)}` : line.trim()}
                  </p>
                ))}
              </div>
            )}
          </div>
        );
      }

      // Default: 'title-body' or 'minimal-card' (minimal-card wraps in card below)
      return (
        <div className={`w-full flex flex-col ${alignFlex}`}>
          <div className={`flex flex-col w-full ${alignFlex}`}>
            <div
              style={{ backgroundColor: theme.accent }}
              className="w-10 h-[3px] rounded-full mb-3.5 opacity-95"
            />
            <h1
              style={{
                fontSize: `calc(${titlePx}px * var(--fit-scale, 1))`,
                lineHeight: 1.55,
                fontWeight: titleWeight,
                fontStyle: fontStyleVal,
                color: primaryColor,
                margin: 0,
                paddingTop: '4px',
                paddingBottom: '6px',
                wordBreak: 'break-word',
              }}
              className="w-full"
            >
              {title}
            </h1>
          </div>

          {bodyLines.length > 0 && (
            <div className={`w-full mt-2.5 flex flex-col gap-2 ${alignFlex}`}>
              {bodyLines.map((line, idx) => {
                const bullet = isBulletLine(line);
                const content = bullet ? stripBulletPrefix(line) : line.trim();

                if (bullet) {
                  return (
                    <div
                      key={idx}
                      className={`flex items-start gap-3 ${
                        align === 'center'
                          ? 'justify-center max-w-[92%]'
                          : align === 'right'
                          ? 'justify-end flex-row-reverse'
                          : 'w-full'
                      }`}
                      style={{ paddingTop: '2px', paddingBottom: '3px' }}
                    >
                      <span
                        style={{
                          backgroundColor: theme.accent,
                          marginTop: `calc(${bodyPx}px * var(--fit-scale, 1) * 0.56)`,
                        }}
                        className="w-2 h-2 rounded-full shrink-0"
                      />
                      <span
                        style={{
                          fontSize: `calc(${bodyPx}px * var(--fit-scale, 1))`,
                          lineHeight: 1.6,
                          fontWeight: bodyWeight,
                          fontStyle: fontStyleVal,
                          color: secondaryColor,
                          wordBreak: 'break-word',
                        }}
                      >
                        {content}
                      </span>
                    </div>
                  );
                }

                return (
                  <p
                    key={idx}
                    style={{
                      fontSize: `calc(${bodyPx}px * var(--fit-scale, 1))`,
                      lineHeight: 1.6,
                      fontWeight: bodyWeight,
                      fontStyle: fontStyleVal,
                      color: secondaryColor,
                      margin: 0,
                      paddingTop: '2px',
                      paddingBottom: '3px',
                      wordBreak: 'break-word',
                    }}
                    className={align === 'center' ? 'max-w-[92%]' : 'w-full'}
                  >
                    {content}
                  </p>
                );
              })}
            </div>
          )}
        </div>
      );
    };

    const wrappedContent =
      mode === 'minimal-card' && !isEditing ? (
        <div
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.borderSubtle,
          }}
          className="w-full rounded-2xl border px-8 py-7 shadow-sm"
        >
          {renderContent()}
        </div>
      ) : (
        renderContent()
      );

    return (
      <div
        ref={ref}
        onDoubleClick={() => {
          if (!isEditing && onStartEdit) {
            onStartEdit();
          }
        }}
        style={{
          width: `${ratio.baseWidth}px`,
          height: `${ratio.baseHeight}px`,
          backgroundColor: theme.bg,
          color: primaryColor,
          fontFamily: font.family,
          padding: `${padding}px`,
          boxSizing: 'border-box',
        }}
        className={`relative flex flex-col justify-between overflow-hidden ${
          onStartEdit && !isEditing ? 'cursor-text' : ''
        } ${isEditing ? 'select-text' : 'select-none'} ${className}`}
      >
        {/* Subtle top accent bar */}
        <div
          style={{ backgroundColor: theme.accent }}
          className="absolute top-0 left-0 right-0 h-[4px] opacity-90"
        />

        {/* Strictly bounded content area so text never pushes footer or overflows */}
        <div
          ref={contentAreaRef}
          className={`flex-1 min-h-0 w-full overflow-hidden flex flex-col justify-center ${alignFlex}`}
        >
          <div
            ref={innerTextRef}
            className={`w-full flex flex-col ${alignFlex}`}
            style={{
              paddingTop: '6px',
              paddingBottom: '6px',
            }}
          >
            {wrappedContent}
          </div>
        </div>

        {/* Optional Subtle Slide Number / Footer */}
        {showFooter && (
          <div
            style={{
              borderTopColor: theme.borderSubtle,
              color: theme.mutedText,
            }}
            className="w-full shrink-0 pt-3 mt-2 border-t flex items-center justify-between text-[12px] tracking-wide opacity-80"
          >
            <span className="truncate font-medium" style={{ lineHeight: 1.55 }}>
              {footerLabel.trim() || font.name}
            </span>
            <span
              style={{
                color: theme.accent,
                lineHeight: 1.55,
              }}
              className="font-mono font-semibold tabular-nums"
            >
              {slideNumber.trim() || '01'}
            </span>
          </div>
        )}
      </div>
    );
  }
);

SlideCanvas.displayName = 'SlideCanvas';
