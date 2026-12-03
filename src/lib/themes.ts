import type {
  AccentColorId,
  BackgroundPatternId,
  BannerPresetId,
  CardRadiusId,
  CardStyleId,
  FontStyleId,
  GridDensityId,
  ItemPriority,
  MemberId,
  MemberTheme,
  ThemePaletteId,
} from './types';

export function getMemberPreposition(memberId: MemberId): 'do' | 'da' {
  return memberId === 'amanda' || memberId === 'monique' ? 'da' : 'do';
}

const CLIENT_VALID_MEMBER_IDS = new Set<string>([
  'thiago',
  'monique',
  'amanda',
  'lucas',
  'rafael',
]);

export function isClientMemberId(value: unknown): value is MemberId {
  return typeof value === 'string' && CLIENT_VALID_MEMBER_IDS.has(value);
}

export interface PaletteTokens {
  id: ThemePaletteId;
  label: string;
  description: string;
  isDark: boolean;
  pageBg: string;
  surfaceBg: string;
  surfaceMutedBg: string;
  borderColor: string;
  textPrimary: string;
  textSecondary: string;
  previewSwatches: [string, string, string];
}

export const PALETTES: Record<ThemePaletteId, PaletteTokens> = {
  'noite-astral': {
    id: 'noite-astral',
    label: 'Noite Astral',
    description: 'Escuro estrelado e elegante',
    isDark: true,
    pageBg: '#0b1020',
    surfaceBg: '#141b33',
    surfaceMutedBg: '#1c2646',
    borderColor: 'rgba(148, 163, 184, 0.22)',
    textPrimary: '#f1f5f9',
    textSecondary: '#cbd5e1',
    previewSwatches: ['#0b1020', '#141b33', '#818cf8'],
  },
  'oceano-calmo': {
    id: 'oceano-calmo',
    label: 'Oceano Calmo',
    description: 'Azul profundo e sereno',
    isDark: true,
    pageBg: '#091826',
    surfaceBg: '#10253a',
    surfaceMutedBg: '#16324d',
    borderColor: 'rgba(56, 189, 248, 0.22)',
    textPrimary: '#eef8ff',
    textSecondary: '#b7d4e8',
    previewSwatches: ['#091826', '#10253a', '#06b6d4'],
  },
  'cyber-noite': {
    id: 'cyber-noite',
    label: 'Cyber Noite',
    description: 'Neon limpo em grafite',
    isDark: true,
    pageBg: '#0d0d14',
    surfaceBg: '#171724',
    surfaceMutedBg: '#222236',
    borderColor: 'rgba(192, 132, 252, 0.26)',
    textPrimary: '#f8fafc',
    textSecondary: '#c4c8db',
    previewSwatches: ['#0d0d14', '#171724', '#ec4899'],
  },
  'veludo-ameixa': {
    id: 'veludo-ameixa',
    label: 'Veludo Ameixa',
    description: 'Roxo escuro aconchegante',
    isDark: true,
    pageBg: '#170f21',
    surfaceBg: '#241735',
    surfaceMutedBg: '#312047',
    borderColor: 'rgba(216, 180, 254, 0.22)',
    textPrimary: '#faf5ff',
    textSecondary: '#d8c8eb',
    previewSwatches: ['#170f21', '#241735', '#c084fc'],
  },
  'floresta-noturna': {
    id: 'floresta-noturna',
    label: 'Floresta Noturna',
    description: 'Verde musgo sofisticado',
    isDark: true,
    pageBg: '#0b1813',
    surfaceBg: '#12261e',
    surfaceMutedBg: '#1a352a',
    borderColor: 'rgba(110, 231, 183, 0.2)',
    textPrimary: '#ecfdf5',
    textSecondary: '#b3dcc8',
    previewSwatches: ['#0b1813', '#12261e', '#34d399'],
  },
  'cafe-expresso': {
    id: 'cafe-expresso',
    label: 'Café Expresso',
    description: 'Marrom quente e retrô',
    isDark: true,
    pageBg: '#17110e',
    surfaceBg: '#241a15',
    surfaceMutedBg: '#32251e',
    borderColor: 'rgba(251, 191, 36, 0.2)',
    textPrimary: '#fef7ed',
    textSecondary: '#dbc6b6',
    previewSwatches: ['#17110e', '#241a15', '#f59e0b'],
  },
  'lavanda-sonho': {
    id: 'lavanda-sonho',
    label: 'Lavanda Sonho',
    description: 'Claro suave com toque lilás',
    isDark: false,
    pageBg: '#f6f3ff',
    surfaceBg: '#ffffff',
    surfaceMutedBg: '#ede7ff',
    borderColor: 'rgba(109, 40, 217, 0.16)',
    textPrimary: '#1e1633',
    textSecondary: '#584b78',
    previewSwatches: ['#f6f3ff', '#ffffff', '#7c3aed'],
  },
  'bosque-sereno': {
    id: 'bosque-sereno',
    label: 'Bosque Sereno',
    description: 'Verde acolhedor e natural',
    isDark: false,
    pageBg: '#f1f7f3',
    surfaceBg: '#ffffff',
    surfaceMutedBg: '#e2efe6',
    borderColor: 'rgba(21, 128, 61, 0.18)',
    textPrimary: '#13261b',
    textSecondary: '#466150',
    previewSwatches: ['#f1f7f3', '#ffffff', '#10b981'],
  },
  'terracota-solar': {
    id: 'terracota-solar',
    label: 'Terracota Solar',
    description: 'Quente, terroso e luminoso',
    isDark: false,
    pageBg: '#fdf6ef',
    surfaceBg: '#ffffff',
    surfaceMutedBg: '#fae8d8',
    borderColor: 'rgba(180, 83, 9, 0.18)',
    textPrimary: '#2a180d',
    textSecondary: '#6b4730',
    previewSwatches: ['#fdf6ef', '#ffffff', '#f59e0b'],
  },
  'rosa-quartzo': {
    id: 'rosa-quartzo',
    label: 'Rosa Quartzo',
    description: 'Delicado, limpo e romântico',
    isDark: false,
    pageBg: '#fff3f6',
    surfaceBg: '#ffffff',
    surfaceMutedBg: '#ffe3eb',
    borderColor: 'rgba(225, 29, 72, 0.16)',
    textPrimary: '#2f121d',
    textSecondary: '#734454',
    previewSwatches: ['#fff3f6', '#ffffff', '#f43f5e'],
  },
  'ceu-algodao': {
    id: 'ceu-algodao',
    label: 'Céu Algodão',
    description: 'Azul claro leve e arejado',
    isDark: false,
    pageBg: '#f0f7ff',
    surfaceBg: '#ffffff',
    surfaceMutedBg: '#e0efff',
    borderColor: 'rgba(2, 132, 199, 0.16)',
    textPrimary: '#0f2537',
    textSecondary: '#476680',
    previewSwatches: ['#f0f7ff', '#ffffff', '#0284c7'],
  },
  'papel-minimalista': {
    id: 'papel-minimalista',
    label: 'Papel Minimalista',
    description: 'Editorial neutro e atemporal',
    isDark: false,
    pageBg: '#f6f5f1',
    surfaceBg: '#ffffff',
    surfaceMutedBg: '#ebe9e1',
    borderColor: 'rgba(30, 41, 59, 0.14)',
    textPrimary: '#18181b',
    textSecondary: '#52525b',
    previewSwatches: ['#f6f5f1', '#ffffff', '#475569'],
  },
};

export interface AccentTokens {
  id: AccentColorId;
  label: string;
  hex: string;
  softHex: string;
  contrastText: string;
}

export const ACCENTS: Record<AccentColorId, AccentTokens> = {
  indigo: {
    id: 'indigo',
    label: 'Índigo',
    hex: '#6366f1',
    softHex: 'rgba(99, 102, 241, 0.16)',
    contrastText: '#ffffff',
  },
  violet: {
    id: 'violet',
    label: 'Violeta',
    hex: '#8b5cf6',
    softHex: 'rgba(139, 92, 246, 0.16)',
    contrastText: '#ffffff',
  },
  lavender: {
    id: 'lavender',
    label: 'Lavanda',
    hex: '#a855f7',
    softHex: 'rgba(168, 85, 247, 0.16)',
    contrastText: '#ffffff',
  },
  rose: {
    id: 'rose',
    label: 'Rosa',
    hex: '#f43f5e',
    softHex: 'rgba(244, 63, 94, 0.16)',
    contrastText: '#ffffff',
  },
  coral: {
    id: 'coral',
    label: 'Coral',
    hex: '#fb7185',
    softHex: 'rgba(251, 113, 133, 0.18)',
    contrastText: '#0f172a',
  },
  ruby: {
    id: 'ruby',
    label: 'Cereja',
    hex: '#db2777',
    softHex: 'rgba(219, 39, 119, 0.16)',
    contrastText: '#ffffff',
  },
  amber: {
    id: 'amber',
    label: 'Âmbar',
    hex: '#d97706',
    softHex: 'rgba(217, 119, 6, 0.16)',
    contrastText: '#ffffff',
  },
  gold: {
    id: 'gold',
    label: 'Dourado',
    hex: '#eab308',
    softHex: 'rgba(234, 179, 8, 0.18)',
    contrastText: '#0f172a',
  },
  emerald: {
    id: 'emerald',
    label: 'Esmeralda',
    hex: '#10b981',
    softHex: 'rgba(16, 185, 129, 0.16)',
    contrastText: '#0f172a',
  },
  mint: {
    id: 'mint',
    label: 'Menta',
    hex: '#14b8a6',
    softHex: 'rgba(20, 184, 166, 0.16)',
    contrastText: '#0f172a',
  },
  cyan: {
    id: 'cyan',
    label: 'Ciano',
    hex: '#06b6d4',
    softHex: 'rgba(6, 182, 212, 0.16)',
    contrastText: '#0f172a',
  },
  slate: {
    id: 'slate',
    label: 'Grafite',
    hex: '#475569',
    softHex: 'rgba(71, 85, 105, 0.16)',
    contrastText: '#ffffff',
  },
};

export interface BannerPreset {
  id: BannerPresetId;
  label: string;
  buildBackground: (accentHex: string, isDark: boolean) => string;
  backgroundSize?: string;
}

export const BANNERS: Record<BannerPresetId, BannerPreset> = {
  constelacao: {
    id: 'constelacao',
    label: 'Constelação',
    buildBackground: (accentHex, isDark) =>
      `radial-gradient(circle at 20% 25%, ${accentHex}66 0%, transparent 45%), radial-gradient(circle at 82% 70%, ${accentHex}44 0%, transparent 50%), linear-gradient(135deg, ${isDark ? '#0f172a' : '#e2e8f0'} 0%, ${isDark ? '#1e1b4b' : '#f8fafc'} 100%)`,
  },
  aurora: {
    id: 'aurora',
    label: 'Aurora',
    buildBackground: (accentHex, isDark) =>
      `radial-gradient(ellipse at 15% 100%, ${accentHex}66 0%, transparent 55%), radial-gradient(ellipse at 85% 0%, #38bdf844 0%, transparent 55%), linear-gradient(120deg, ${isDark ? '#091521' : '#ecfeff'} 0%, ${isDark ? '#1b1736' : '#f5f3ff'} 100%)`,
  },
  ondas: {
    id: 'ondas',
    label: 'Ondas Suaves',
    buildBackground: (accentHex, isDark) =>
      `repeating-linear-gradient(135deg, ${accentHex}1a 0px, ${accentHex}1a 14px, transparent 14px, transparent 28px), linear-gradient(135deg, ${isDark ? '#111827' : '#ffffff'} 0%, ${accentHex}38 100%)`,
  },
  'grade-suave': {
    id: 'grade-suave',
    label: 'Grade Simétrica',
    backgroundSize: '24px 24px, 24px 24px, auto',
    buildBackground: (accentHex, isDark) =>
      `linear-gradient(${accentHex}26 1px, transparent 1px), linear-gradient(90deg, ${accentHex}26 1px, transparent 1px), linear-gradient(145deg, ${isDark ? '#111629' : '#f8fafc'} 0%, ${accentHex}2e 100%)`,
  },
  horizonte: {
    id: 'horizonte',
    label: 'Horizonte',
    buildBackground: (accentHex, isDark) =>
      `linear-gradient(180deg, ${accentHex}55 0%, ${isDark ? '#0f172a' : '#f1f5f9'} 100%)`,
  },
  nebulosa: {
    id: 'nebulosa',
    label: 'Nebulosa',
    buildBackground: (accentHex, isDark) =>
      `radial-gradient(circle at 75% 20%, #ec489944 0%, transparent 45%), radial-gradient(circle at 25% 80%, ${accentHex}77 0%, transparent 55%), linear-gradient(135deg, ${isDark ? '#140c24' : '#fdf4ff'} 0%, ${isDark ? '#0f172a' : '#eef2ff'} 100%)`,
  },
  mosaico: {
    id: 'mosaico',
    label: 'Mosaico',
    backgroundSize: '28px 28px',
    buildBackground: (accentHex, isDark) =>
      `radial-gradient(${accentHex}38 2px, transparent 2px), linear-gradient(135deg, ${isDark ? '#111827' : '#f8fafc'} 0%, ${accentHex}28 100%)`,
  },
  'por-do-sol': {
    id: 'por-do-sol',
    label: 'Pôr do Sol',
    buildBackground: (accentHex, isDark) =>
      `linear-gradient(125deg, ${accentHex}70 0%, #f59e0b55 55%, ${isDark ? '#1e1b4b' : '#fff1f2'} 100%)`,
  },
};

export interface BackgroundPatternPreset {
  id: BackgroundPatternId;
  label: string;
  buildStyle: (accentHex: string, isDark: boolean) => {
    backgroundImage?: string;
    backgroundSize?: string;
  };
}

export const BACKGROUND_PATTERNS: Record<BackgroundPatternId, BackgroundPatternPreset> = {
  liso: {
    id: 'liso',
    label: 'Liso Limpo',
    buildStyle: () => ({}),
  },
  pontilhado: {
    id: 'pontilhado',
    label: 'Pontilhado',
    buildStyle: (accentHex, isDark) => ({
      backgroundImage: `radial-gradient(${accentHex}${isDark ? '33' : '29'} 1.4px, transparent 1.4px)`,
      backgroundSize: '22px 22px',
    }),
  },
  grade: {
    id: 'grade',
    label: 'Caderno Grade',
    buildStyle: (accentHex, isDark) => ({
      backgroundImage: `linear-gradient(${accentHex}${isDark ? '1a' : '16'} 1px, transparent 1px), linear-gradient(90deg, ${accentHex}${isDark ? '1a' : '16'} 1px, transparent 1px)`,
      backgroundSize: '28px 28px',
    }),
  },
  estrelas: {
    id: 'estrelas',
    label: 'Poeira Estelar',
    buildStyle: (accentHex, isDark) => ({
      backgroundImage: `radial-gradient(${accentHex}${isDark ? '44' : '33'} 1.6px, transparent 1.6px), radial-gradient(${isDark ? '#ffffff29' : '#0f172a18'} 1px, transparent 1px)`,
      backgroundSize: '36px 36px, 19px 19px',
    }),
  },
  diagonal: {
    id: 'diagonal',
    label: 'Listras Suaves',
    buildStyle: (accentHex, isDark) => ({
      backgroundImage: `repeating-linear-gradient(135deg, ${accentHex}${isDark ? '12' : '0e'} 0px, ${accentHex}${isDark ? '12' : '0e'} 12px, transparent 12px, transparent 28px)`,
    }),
  },
  'brilho-topo': {
    id: 'brilho-topo',
    label: 'Brilho Suave',
    buildStyle: (accentHex, isDark) => ({
      backgroundImage: `radial-gradient(ellipse 80% 45% at 50% 0%, ${accentHex}${isDark ? '38' : '24'} 0%, transparent 75%)`,
    }),
  },
};

export const FONT_STYLES: Record<
  FontStyleId,
  { id: FontStyleId; label: string; sample: string; fontFamily: string }
> = {
  jakarta: {
    id: 'jakarta',
    label: 'Moderna',
    sample: 'Limpa e versátil',
    fontFamily: 'var(--font-jakarta), ui-sans-serif, system-ui, sans-serif',
  },
  playfair: {
    id: 'playfair',
    label: 'Editorial',
    sample: 'Clássica e chique',
    fontFamily: 'var(--font-playfair), Georgia, serif',
  },
  space: {
    id: 'space',
    label: 'Geométrica',
    sample: 'Moderna e tech',
    fontFamily: 'var(--font-space), ui-sans-serif, sans-serif',
  },
  nunito: {
    id: 'nunito',
    label: 'Aconchegante',
    sample: 'Leve e arredondada',
    fontFamily: 'var(--font-nunito), ui-sans-serif, sans-serif',
  },
  mono: {
    id: 'mono',
    label: 'Retrô Mono',
    sample: 'Estilo catálogo',
    fontFamily: 'var(--font-mono), ui-monospace, monospace',
  },
};

export const CARD_STYLE_LABELS: Record<CardStyleId, { label: string; description: string }> = {
  vidro: { label: 'Vidro Fosco', description: 'Translucidez suave e borda fina' },
  solido: { label: 'Sólido Limpo', description: 'Fundo opaco com sombra discreta' },
  contorno: { label: 'Contorno Nítido', description: 'Borda colorida marcada' },
  elevado: { label: 'Flutuante Glow', description: 'Sombra colorida no destaque' },
};

export const CARD_RADIUS_META: Record<
  CardRadiusId,
  { label: string; className: string }
> = {
  reto: { label: 'Reto', className: 'rounded-xl' },
  suave: { label: 'Suave', className: 'rounded-3xl' },
  pilula: { label: 'Bem Redondo', className: 'rounded-[2rem]' },
};

export const GRID_DENSITY_META: Record<
  GridDensityId,
  { label: string; description: string; gridClass: string }
> = {
  confortavel: {
    label: 'Vitrine Ampla (3/linha)',
    description: 'Cards maiores no PC',
    gridClass: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  },
  compacto: {
    label: 'Vitrine Compacta (4/linha)',
    description: 'Mais itens visíveis de uma vez',
    gridClass: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
  },
};

export const PRIORITY_META: Record<
  ItemPriority,
  { label: string; emoji: string; badgeBg: string; badgeText: string }
> = {
  sonho: {
    label: 'Sonho',
    emoji: '🌟',
    badgeBg: 'rgba(245, 158, 11, 0.16)',
    badgeText: '#d97706',
  },
  quero_muito: {
    label: 'Quero muito',
    emoji: '💜',
    badgeBg: 'rgba(139, 92, 246, 0.16)',
    badgeText: '#7c3aed',
  },
  lembrancinha: {
    label: 'Lembrancinha',
    emoji: '🎁',
    badgeBg: 'rgba(16, 185, 129, 0.16)',
    badgeText: '#059669',
  },
};

export const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

export function isValidHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

/**
 * Calcula a cor de texto (#ffffff ou #0f172a) com maior contraste WCAG sobre um fundo HEX.
 */
export function getContrastTextColor(hex: string): '#0f172a' | '#ffffff' {
  if (!isValidHexColor(hex)) return '#ffffff';
  const toLinear = (channel: number): number => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  const r = toLinear(Number.parseInt(hex.slice(1, 3), 16));
  const g = toLinear(Number.parseInt(hex.slice(3, 5), 16));
  const b = toLinear(Number.parseInt(hex.slice(5, 7), 16));
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.22 ? '#0f172a' : '#ffffff';
}

export function hexToSoftRgba(hex: string, alpha = 0.16): string {
  if (!isValidHexColor(hex)) return `rgba(99, 102, 241, ${alpha})`;
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function resolveThemeAccent(theme: Pick<MemberTheme, 'accent' | 'customAccentHex'>): {
  hex: string;
  softHex: string;
  contrastText: string;
} {
  if (theme.customAccentHex && isValidHexColor(theme.customAccentHex)) {
    const hex = theme.customAccentHex.trim().toLowerCase();
    return {
      hex,
      softHex: hexToSoftRgba(hex, 0.18),
      contrastText: getContrastTextColor(hex),
    };
  }
  const preset = ACCENTS[theme.accent] ?? ACCENTS.indigo;
  return {
    hex: preset.hex,
    softHex: preset.softHex,
    contrastText: getContrastTextColor(preset.hex),
  };
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function normalizeMemberTheme(
  raw: Partial<MemberTheme> | undefined,
): Required<MemberTheme> {
  return {
    palette: raw?.palette && raw.palette in PALETTES ? raw.palette : 'noite-astral',
    accent: raw?.accent && raw.accent in ACCENTS ? raw.accent : 'indigo',
    customAccentHex:
      raw?.customAccentHex && isValidHexColor(raw.customAccentHex)
        ? raw.customAccentHex.trim().toLowerCase()
        : '',
    banner: raw?.banner && raw.banner in BANNERS ? raw.banner : 'constelacao',
    bannerUrl: raw?.bannerUrl ?? '',
    bannerPosX: clampInt(raw?.bannerPosX, 0, 100, 50),
    bannerPosY: clampInt(raw?.bannerPosY, 0, 100, 50),
    bannerZoom: clampInt(raw?.bannerZoom, 100, 160, 100),
    backgroundPattern:
      raw?.backgroundPattern && raw.backgroundPattern in BACKGROUND_PATTERNS
        ? raw.backgroundPattern
        : 'liso',
    font: raw?.font && raw.font in FONT_STYLES ? raw.font : 'jakarta',
    cardStyle: raw?.cardStyle && raw.cardStyle in CARD_STYLE_LABELS ? raw.cardStyle : 'vidro',
    cardRadius:
      raw?.cardRadius && raw.cardRadius in CARD_RADIUS_META ? raw.cardRadius : 'suave',
    gridDensity:
      raw?.gridDensity && raw.gridDensity in GRID_DENSITY_META
        ? raw.gridDensity
        : 'confortavel',
  };
}

/**
 * Calcula quantos dias faltam para o próximo aniversário (0 = é hoje).
 */
export function getDaysUntilBirthday(
  day: number | null,
  month: number | null,
  now: Date = new Date(),
): number | null {
  if (!day || !month || day < 1 || day > 31 || month < 1 || month > 12) {
    return null;
  }

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const currentYear = today.getFullYear();

  const resolveDateForYear = (year: number): Date => {
    const candidate = new Date(year, month - 1, day);
    if (candidate.getMonth() !== month - 1) {
      return new Date(year, month - 1, 28);
    }
    return candidate;
  };

  let target = resolveDateForYear(currentYear);
  if (target.getTime() < today.getTime()) {
    target = resolveDateForYear(currentYear + 1);
  }

  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / 86_400_000);
}

export function formatBirthdayShort(day: number | null, month: number | null): string | null {
  if (!day || !month) return null;
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  return `${dd}/${mm}`;
}

export const PRICE_CURRENCIES = [
  { code: 'R$', label: 'R$ Real', placeholder: '149,90' },
  { code: 'US$', label: 'US$ Dólar', placeholder: '49,90' },
  { code: '€', label: '€ Euro', placeholder: '35,00' },
  { code: '¥', label: '¥ Iene', placeholder: '3500' },
  { code: '£', label: '£ Libra', placeholder: '29,90' },
  { code: '', label: 'Outra', placeholder: 'Ex: CAD 40, ₩ 15000 ou Até R$ 100' },
] as const;

export type PriceCurrencyCode = (typeof PRICE_CURRENCIES)[number]['code'];

const KNOWN_CURRENCY_PREFIX_PATTERN =
  /^(?:r\$|us\$|u\$|\$|€|¥|£|₩|usd|eur|jpy|gbp|brl|cad|aud|ars|krw|chf)\b/i;

/**
 * Separa moeda e valor numérico de uma etiqueta de preço salva (ex.: "US$ 49,90" -> { currency: "US$", amount: "49,90" }).
 */
export function splitPriceCurrency(raw: string): {
  currency: PriceCurrencyCode;
  amount: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) return { currency: 'R$', amount: '' };

  const matchers: Array<{ code: PriceCurrencyCode; regex: RegExp }> = [
    { code: 'R$', regex: /^(?:r\$|brl)\s*(.+)$/i },
    { code: 'US$', regex: /^(?:us\$|u\$|usd|\$)\s*(.+)$/i },
    { code: '€', regex: /^(?:€|eur)\s*(.+)$/i },
    { code: '¥', regex: /^(?:¥|jpy)\s*(.+)$/i },
    { code: '£', regex: /^(?:£|gbp)\s*(.+)$/i },
  ];

  for (const { code, regex } of matchers) {
    const match = trimmed.match(regex);
    if (match) {
      return { currency: code, amount: match[1].trim() };
    }
  }

  if (/^\d[\d.,]*$/.test(trimmed)) {
    return { currency: 'R$', amount: trimmed };
  }

  return { currency: '', amount: trimmed };
}

/**
 * Formata automaticamente preços numéricos com a moeda escolhida (padrão `R$`),
 * respeitando outra moeda já informada ou textos descritivos (ex.: "Até R$ 100", "CAD 40").
 */
export function formatPriceLabel(
  raw: string,
  currency: PriceCurrencyCode = 'R$',
): string {
  const trimmed = raw.trim().slice(0, 36);
  if (!trimmed) return '';
  if (currency === '') return trimmed;

  if (
    KNOWN_CURRENCY_PREFIX_PATTERN.test(trimmed) ||
    trimmed.startsWith('€') ||
    trimmed.startsWith('¥') ||
    trimmed.startsWith('£') ||
    trimmed.startsWith('₩') ||
    trimmed.startsWith('$')
  ) {
    return trimmed;
  }

  if (/^\d{1,7}([.,]\d{1,2})?$/.test(trimmed)) {
    return `${currency} ${trimmed.replace('.', ',')}`;
  }
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(trimmed)) {
    return `${currency} ${trimmed}`;
  }
  return trimmed;
}

/**
 * Converte uma etiqueta de preço em número para ordenação na vitrine.
 */
export function parsePriceForSort(priceLabel: string): number | null {
  if (!priceLabel) return null;
  const match = priceLabel.match(/(\d[\d.,]*)/);
  if (!match) return null;
  let numeric = match[1];
  if (numeric.includes(',') && numeric.includes('.')) {
    numeric = numeric.replace(/\./g, '').replace(',', '.');
  } else if (numeric.includes(',')) {
    numeric = numeric.replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(numeric)) {
    numeric = numeric.replace(/\./g, '');
  }
  const value = Number.parseFloat(numeric);
  return Number.isFinite(value) ? value : null;
}

const KNOWN_STORES: Array<{ match: string; label: string }> = [
  { match: 'amazon.', label: 'Amazon' },
  { match: 'mercadolivre.', label: 'Mercado Livre' },
  { match: 'mercadolibre.', label: 'Mercado Livre' },
  { match: 'shopee.', label: 'Shopee' },
  { match: 'magazineluiza.', label: 'Magalu' },
  { match: 'magalu.', label: 'Magalu' },
  { match: 'kabum.', label: 'KaBuM!' },
  { match: 'aliexpress.', label: 'AliExpress' },
  { match: 'shein.', label: 'Shein' },
  { match: 'americanas.', label: 'Americanas' },
  { match: 'netshoes.', label: 'Netshoes' },
  { match: 'steampowered.', label: 'Steam' },
  { match: 'nike.', label: 'Nike' },
  { match: 'adidas.', label: 'Adidas' },
  { match: 'sephora.', label: 'Sephora' },
  { match: 'zara.', label: 'Zara' },
];

export function getStoreNameFromUrl(rawUrl: string): string {
  if (!rawUrl) return 'loja';
  try {
    const host = new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, '');
    const found = KNOWN_STORES.find((store) => host.includes(store.match));
    if (found) return found.label;
    const firstPart = host.split('.')[0];
    if (!firstPart) return 'loja';
    return firstPart.charAt(0).toUpperCase() + firstPart.slice(1);
  } catch {
    return 'loja';
  }
}

/**
 * Converte listas separadas por vírgula ou ponto-e-vírgula em tags visuais limpas.
 */
export function parseCommaTags(raw: string): string[] {
  if (!raw.trim()) return [];
  return raw
    .split(/[,;]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * Formata o tempo relativo de atualização do cantinho em português amigável.
 */
export function formatRelativeUpdatedAt(
  isoTimestamp: string,
  nowMs: number = Date.now(),
): string {
  const parsed = Date.parse(isoTimestamp);
  if (Number.isNaN(parsed)) return 'Atualizado recentemente';

  const diffDays = Math.max(0, Math.floor((nowMs - parsed) / 86_400_000));
  if (diffDays === 0) return 'Atualizado hoje';
  if (diffDays === 1) return 'Atualizado ontem';
  if (diffDays < 7) return `Atualizado há ${diffDays} dias`;

  const weeks = Math.floor(diffDays / 7);
  if (diffDays < 30) {
    return weeks === 1 ? 'Atualizado há 1 semana' : `Atualizado há ${weeks} semanas`;
  }

  const months = Math.max(1, Math.floor(diffDays / 30));
  return months === 1 ? 'Atualizado há 1 mês' : `Atualizado há ${months} meses`;
}

/**
 * Indica se uma URL é externa (http/https de terceiros) e pode ser espelhada
 * para o bucket público `somnia-images` no Supabase Storage.
 */
export function isExternalMirrorableUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('data:')) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    return !parsed.pathname.includes('/storage/v1/object/public/somnia-images/');
  } catch {
    return false;
  }
}

/**
 * Extrai o caminho relativo dentro do bucket `somnia-images` no Supabase Storage.
 * Retorna `null` se a URL não pertencer ao bucket do Somnia.
 */
export function extractSomniaStoragePath(imageUrl: string): string | null {
  const trimmed = imageUrl.trim();
  if (!trimmed || trimmed.startsWith('data:')) return null;
  try {
    const parsed = new URL(trimmed);
    const marker = '/storage/v1/object/public/somnia-images/';
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;
    const rawPath = decodeURIComponent(parsed.pathname.slice(idx + marker.length)).replace(
      /^\/+/,
      '',
    );
    if (!rawPath || rawPath.includes('..')) return null;
    return rawPath;
  } catch {
    return null;
  }
}

export interface SecretChatMessage {
  id: string;
  authorId: MemberId | null;
  text: string;
  createdAt: string;
}

const VALID_CHAT_AUTHORS = new Set<string>(['thiago', 'monique', 'amanda', 'lucas', 'rafael']);

/**
 * Lê o campo `secretNote` como histórico estruturado de chat da vaquinha,
 * mantendo retrocompatibilidade automática com recados antigos em texto simples.
 */
export function parseSecretChat(raw: string): SecretChatMessage[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (Array.isArray(parsed)) {
        const clean: SecretChatMessage[] = [];
        for (let i = 0; i < parsed.length; i += 1) {
          const entry = parsed[i] as Record<string, unknown> | null;
          if (!entry || typeof entry.text !== 'string' || !entry.text.trim()) continue;
          const authorRaw = typeof entry.authorId === 'string' ? entry.authorId : null;
          const authorId =
            authorRaw && VALID_CHAT_AUTHORS.has(authorRaw) ? (authorRaw as MemberId) : null;
          clean.push({
            id: typeof entry.id === 'string' && entry.id ? entry.id : `msg-${i}`,
            authorId,
            text: entry.text.trim(),
            createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : '',
          });
        }
        return clean;
      }
    } catch {
      // fallback para texto simples legado
    }
  }

  return [
    {
      id: 'legacy-note',
      authorId: null,
      text: trimmed,
      createdAt: '',
    },
  ];
}

export function serializeSecretChat(messages: SecretChatMessage[]): string {
  if (!messages.length) return '';
  return JSON.stringify(messages);
}

/**
 * Formata data/hora curta de mensagens do chat secreto em português amigável.
 */
export function formatChatTime(iso: string, nowMs: number = Date.now()): string {
  if (!iso) return '';
  const parsedMs = Date.parse(iso);
  if (Number.isNaN(parsedMs)) return '';

  const d = new Date(parsedMs);
  const now = new Date(nowMs);
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const msgDayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((todayStart - msgDayStart) / 86_400_000);

  if (diffDays === 0) return `Hoje às ${hh}:${min}`;
  if (diffDays === 1) return `Ontem às ${hh}:${min}`;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${min}`;
}
