import type {
  AccentColorId,
  BannerPresetId,
  CardStyleId,
  ItemPriority,
  ThemePaletteId,
} from './types';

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
  'cyber-noite': {
    id: 'cyber-noite',
    label: 'Cyber Noite',
    description: 'Neon limpo em fundo grafite',
    isDark: true,
    pageBg: '#0d0d14',
    surfaceBg: '#171724',
    surfaceMutedBg: '#222236',
    borderColor: 'rgba(192, 132, 252, 0.26)',
    textPrimary: '#f8fafc',
    textSecondary: '#c4c8db',
    previewSwatches: ['#0d0d14', '#171724', '#ec4899'],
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
    contrastText: '#ffffff',
  },
  amber: {
    id: 'amber',
    label: 'Âmbar',
    hex: '#d97706',
    softHex: 'rgba(217, 119, 6, 0.16)',
    contrastText: '#ffffff',
  },
  emerald: {
    id: 'emerald',
    label: 'Esmeralda',
    hex: '#10b981',
    softHex: 'rgba(16, 185, 129, 0.16)',
    contrastText: '#ffffff',
  },
  cyan: {
    id: 'cyan',
    label: 'Ciano',
    hex: '#06b6d4',
    softHex: 'rgba(6, 182, 212, 0.16)',
    contrastText: '#ffffff',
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
}

export const BANNERS: Record<BannerPresetId, BannerPreset> = {
  constelacao: {
    id: 'constelacao',
    label: 'Constelação',
    buildBackground: (accentHex, isDark) =>
      `radial-gradient(circle at 20% 25%, ${accentHex}55 0%, transparent 45%), radial-gradient(circle at 82% 70%, ${accentHex}38 0%, transparent 50%), linear-gradient(135deg, ${isDark ? '#0f172a' : '#e2e8f0'} 0%, ${isDark ? '#1e1b4b' : '#f8fafc'} 100%)`,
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
      `repeating-linear-gradient(135deg, ${accentHex}14 0px, ${accentHex}14 14px, transparent 14px, transparent 28px), linear-gradient(135deg, ${isDark ? '#111827' : '#ffffff'} 0%, ${accentHex}33 100%)`,
  },
  'grade-suave': {
    id: 'grade-suave',
    label: 'Grade Simétrica',
    buildBackground: (accentHex, isDark) =>
      `linear-gradient(${accentHex}1f 1px, transparent 1px), linear-gradient(90deg, ${accentHex}1f 1px, transparent 1px), linear-gradient(145deg, ${isDark ? '#111629' : '#f8fafc'} 0%, ${accentHex}29 100%)`,
  },
  horizonte: {
    id: 'horizonte',
    label: 'Horizonte',
    buildBackground: (accentHex, isDark) =>
      `linear-gradient(180deg, ${accentHex}4d 0%, ${isDark ? '#0f172a' : '#f1f5f9'} 100%)`,
  },
};

export const CARD_STYLE_LABELS: Record<CardStyleId, { label: string; description: string }> = {
  vidro: { label: 'Vidro Fosco', description: 'Translucidez suave e borda fina' },
  solido: { label: 'Sólido Limpo', description: 'Fundo opaco com sombra discreta' },
  contorno: { label: 'Contorno Nítido', description: 'Borda marcada e minimalista' },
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
    // Trata 29 de fevereiro em anos não bissextos apontando para 28/02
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

/**
 * Formata automaticamente preços numéricos soltos (ex.: "200" -> "R$ 200", "149.90" -> "R$ 149,90"),
 * mantendo textos descritivos (ex.: "Até R$ 100") intactos.
 */
export function formatPriceLabel(raw: string): string {
  const trimmed = raw.trim().slice(0, 28);
  if (!trimmed) return '';
  if (/^\d{1,6}([.,]\d{1,2})?$/.test(trimmed)) {
    return `R$ ${trimmed.replace('.', ',')}`;
  }
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(trimmed)) {
    return `R$ ${trimmed}`;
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
