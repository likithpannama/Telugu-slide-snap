export interface TeluguFont {
  id: string;
  name: string;
  family: string;
  tag: string;
  supportsBold: boolean;
}

export const TELUGU_FONTS: TeluguFont[] = [
  {
    id: 'noto-sans-telugu',
    name: 'Noto Sans Telugu',
    family: '"Noto Sans Telugu", sans-serif',
    tag: 'Clean Digital Default',
    supportsBold: true,
  },
  {
    id: 'anek-telugu',
    name: 'Anek Telugu',
    family: '"Anek Telugu", sans-serif',
    tag: 'Modern Variable Sans',
    supportsBold: true,
  },
  {
    id: 'noto-serif-telugu',
    name: 'Noto Serif Telugu',
    family: '"Noto Serif Telugu", serif',
    tag: 'Classic Serif',
    supportsBold: true,
  },
  {
    id: 'ramabhadra',
    name: 'Ramabhadra',
    family: '"Ramabhadra", sans-serif',
    tag: 'Bold Headlines',
    supportsBold: false,
  },
  {
    id: 'baloo-tammudu-2',
    name: 'Baloo Tammudu 2',
    family: '"Baloo Tammudu 2", cursive',
    tag: 'Friendly Rounded',
    supportsBold: true,
  },
  {
    id: 'hind-guntur',
    name: 'Hind Guntur',
    family: '"Hind Guntur", sans-serif',
    tag: 'Modern UI & Readability',
    supportsBold: true,
  },
  {
    id: 'chathura',
    name: 'Chathura',
    family: '"Chathura", sans-serif',
    tag: 'Geometric Display',
    supportsBold: true,
  },
  {
    id: 'dhurjati',
    name: 'Dhurjati',
    family: '"Dhurjati", sans-serif',
    tag: 'Bold Poster Display',
    supportsBold: false,
  },
  {
    id: 'ntr',
    name: 'NTR',
    family: '"NTR", sans-serif',
    tag: 'Clean Reading Sans',
    supportsBold: false,
  },
  {
    id: 'mallanna',
    name: 'Mallanna',
    family: '"Mallanna", sans-serif',
    tag: 'Smooth Rounded Sans',
    supportsBold: false,
  },
  {
    id: 'peddana',
    name: 'Peddana',
    family: '"Peddana", serif',
    tag: 'Traditional Editorial',
    supportsBold: false,
  },
  {
    id: 'mandali',
    name: 'Mandali',
    family: '"Mandali", sans-serif',
    tag: 'Crisp Long-form',
    supportsBold: false,
  },
  {
    id: 'tiro-telugu',
    name: 'Tiro Telugu',
    family: '"Tiro Telugu", serif',
    tag: 'Editorial Serif',
    supportsBold: false,
  },
  {
    id: 'ponnala',
    name: 'Ponnala',
    family: '"Ponnala", display',
    tag: 'Festive Poster',
    supportsBold: false,
  },
  {
    id: 'suranna',
    name: 'Suranna',
    family: '"Suranna", serif',
    tag: 'Magazine Headline',
    supportsBold: false,
  },
  {
    id: 'gurajada',
    name: 'Gurajada',
    family: '"Gurajada", cursive',
    tag: 'Handwriting Style',
    supportsBold: false,
  },
];

export type AspectRatioId = '16:9' | '4:3' | '1:1' | '9:16';

export interface AspectRatioOption {
  id: AspectRatioId;
  label: string;
  description: string;
  baseWidth: number;
  baseHeight: number;
  exportWidth: number;
  exportHeight: number;
}

export const ASPECT_RATIOS: AspectRatioOption[] = [
  {
    id: '16:9',
    label: '16:9',
    description: 'Laptop Presentation (1920×1080)',
    baseWidth: 960,
    baseHeight: 540,
    exportWidth: 1920,
    exportHeight: 1080,
  },
  {
    id: '4:3',
    label: '4:3',
    description: 'Classic Projector (1600×1200)',
    baseWidth: 800,
    baseHeight: 600,
    exportWidth: 1600,
    exportHeight: 1200,
  },
  {
    id: '1:1',
    label: '1:1',
    description: 'Square / Instagram (1080×1080)',
    baseWidth: 540,
    baseHeight: 540,
    exportWidth: 1080,
    exportHeight: 1080,
  },
  {
    id: '9:16',
    label: '9:16',
    description: 'Vertical / Reels (1080×1920)',
    baseWidth: 540,
    baseHeight: 960,
    exportWidth: 1080,
    exportHeight: 1920,
  },
];

export interface SlideTheme {
  id: string;
  name: string;
  bg: string;
  text: string;
  mutedText: string;
  accent: string;
  cardBg: string;
  borderSubtle: string;
  isDark: boolean;
}

export const SLIDE_THEMES: SlideTheme[] = [
  {
    id: 'obsidian-dark',
    name: 'Obsidian Dark',
    bg: '#0B0F17',
    text: '#F8FAFC',
    mutedText: '#94A3B8',
    accent: '#38BDF8',
    cardBg: 'rgba(255, 255, 255, 0.04)',
    borderSubtle: 'rgba(248, 250, 252, 0.12)',
    isDark: true,
  },
  {
    id: 'pure-minimal-light',
    name: 'Pure Minimal Light',
    bg: '#FFFFFF',
    text: '#0F172A',
    mutedText: '#475569',
    accent: '#2563EB',
    cardBg: '#F8FAFC',
    borderSubtle: 'rgba(15, 23, 42, 0.10)',
    isDark: false,
  },
  {
    id: 'warm-editorial-paper',
    name: 'Warm Editorial Paper',
    bg: '#FAF8F3',
    text: '#1C1917',
    mutedText: '#57534E',
    accent: '#B45309',
    cardBg: '#F3EFE6',
    borderSubtle: 'rgba(28, 25, 23, 0.12)',
    isDark: false,
  },
  {
    id: 'soft-cream-ivory',
    name: 'Soft Cream Ivory',
    bg: '#FFFBF0',
    text: '#292524',
    mutedText: '#57534E',
    accent: '#D97706',
    cardBg: '#FEF5E0',
    borderSubtle: 'rgba(41, 37, 36, 0.11)',
    isDark: false,
  },
  {
    id: 'calm-sky-blue',
    name: 'Calm Sky Blue',
    bg: '#F0F7FF',
    text: '#0F172A',
    mutedText: '#334155',
    accent: '#0284C7',
    cardBg: '#E4F0FE',
    borderSubtle: 'rgba(15, 23, 42, 0.10)',
    isDark: false,
  },
  {
    id: 'sandstone-beige',
    name: 'Sandstone Beige',
    bg: '#F5EFE6',
    text: '#1F1A17',
    mutedText: '#5C5048',
    accent: '#9A3412',
    cardBg: '#ECE3D5',
    borderSubtle: 'rgba(31, 26, 23, 0.12)',
    isDark: false,
  },
  {
    id: 'cool-mist-slate',
    name: 'Cool Mist Slate',
    bg: '#F1F5F9',
    text: '#0F172A',
    mutedText: '#475569',
    accent: '#334155',
    cardBg: '#E2E8F0',
    borderSubtle: 'rgba(15, 23, 42, 0.11)',
    isDark: false,
  },
];

export type LayoutMode =
  | 'title-body'
  | 'quote'
  | 'lyrics'
  | 'split-accent'
  | 'minimal-card';

export interface LayoutOption {
  id: LayoutMode;
  label: string;
}

export const LAYOUT_MODES: LayoutOption[] = [
  { id: 'title-body', label: 'Title + Body' },
  { id: 'quote', label: 'Big Quote' },
  { id: 'lyrics', label: 'Lyrics / Verse' },
  { id: 'split-accent', label: 'Split Accent' },
  { id: 'minimal-card', label: 'Minimal Card' },
];

export const FONT_COLOR_SWATCHES = [
  '#F8FAFC',
  '#0F172A',
  '#292524',
  '#38BDF8',
  '#2563EB',
  '#D97706',
  '#9A3412',
  '#E11D48',
];

export interface SlideData {
  id: string;
  text: string;
  mode: LayoutMode;
  fontId: string;
  themeId: string;
  align: 'left' | 'center' | 'right';
  fontSizePx: number;
  fontScale: number;
  textColor: string | null;
  isBold: boolean;
  isItalic: boolean;
  padding: number;
  autoFit: boolean;
  showFooter: boolean;
  footerLabel: string;
}

export interface SamplePreset {
  id: string;
  label: string;
  mode: LayoutMode;
  text: string;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'welcome',
    label: 'స్వాగతం (Welcome)',
    mode: 'title-body',
    text: `స్వాగతం — మీ ఆలోచనను అందమైన స్లైడ్‌గా మార్చండి
సరళమైన డిజైన్ మరియు స్పష్టమైన తెలుగు ఫాంట్‌లతో క్షణాల్లో ప్రెజెంటేషన్ సిద్ధం చేయండి.
• తక్షణ లైవ్ ప్రివ్యూ (Instant Live Preview)
• 16 విభిన్న తెలుగు ఫాంట్లు ఒకే చోట
• హై-రిజల్యూషన్ PNG, JPEG & ZIP డౌన్‌లోడ్`,
  },
  {
    id: 'lyrics',
    label: 'పాట / పద్యం (Lyrics)',
    mode: 'lyrics',
    text: `తెలుగు తల్లి నీకు వందనం
అక్షరాల హారతితో అభినందనం
శ్రీమతి కృష్ణవేణి స్వరమాధుర్యం
క్షమించండి — ఆనందంతో నిండిన హృదయం`,
  },
  {
    id: 'conjuncts',
    label: 'సంయుక్తాక్షరాలు (Conjuncts)',
    mode: 'title-body',
    text: `తెలుగు భాషా వైభవం — శ్రీమతి & క్షమించండి
అక్షర క్రమంలో ఒత్తులు మరియు గుణింతాల స్పష్టత అత్యంత ముఖ్యం.
• శ్రీమతి కృష్ణమూర్తి గారి ప్రత్యేక ప్రసంగం
• శాస్త్రీయ విజ్ఞానం, సాంకేతికత మరియు జ్ఞానపీఠ పురస్కారాలు
• క్షమించండి, ఈ కార్యక్రమం సాయంత్రం 6 గంటలకు ప్రారంభమవుతుంది`,
  },
  {
    id: 'quote',
    label: 'సూక్తి (Quote)',
    mode: 'quote',
    text: `దేశభాషలందు తెలుగు లెస్స — మీ ఆలోచనలకు అందమైన రూపం ఇవ్వండి.`,
  },
];

export function createSlide(overrides: Partial<SlideData> = {}): SlideData {
  return {
    id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    text: '',
    mode: 'title-body',
    fontId: 'noto-sans-telugu',
    themeId: 'obsidian-dark',
    align: 'left',
    fontSizePx: 26,
    fontScale: 100,
    textColor: null,
    isBold: false,
    isItalic: false,
    padding: 56,
    autoFit: true,
    showFooter: true,
    footerLabel: 'Telugu Slide Snap',
    ...overrides,
  };
}
