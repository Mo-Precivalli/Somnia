export const MEMBER_IDS = ['thiago', 'monique', 'amanda', 'lucas', 'rafael'] as const;

export type MemberId = (typeof MEMBER_IDS)[number];

export const THEME_PALETTE_IDS = [
  'noite-astral',
  'oceano-calmo',
  'cyber-noite',
  'veludo-ameixa',
  'floresta-noturna',
  'cafe-expresso',
  'lavanda-sonho',
  'bosque-sereno',
  'terracota-solar',
  'rosa-quartzo',
  'ceu-algodao',
  'papel-minimalista',
] as const;

export type ThemePaletteId = (typeof THEME_PALETTE_IDS)[number];

export const ACCENT_COLOR_IDS = [
  'indigo',
  'violet',
  'lavender',
  'rose',
  'coral',
  'ruby',
  'amber',
  'gold',
  'emerald',
  'mint',
  'cyan',
  'slate',
] as const;

export type AccentColorId = (typeof ACCENT_COLOR_IDS)[number];

export const BANNER_PRESET_IDS = [
  'constelacao',
  'aurora',
  'ondas',
  'grade-suave',
  'horizonte',
  'nebulosa',
  'mosaico',
  'por-do-sol',
] as const;

export type BannerPresetId = (typeof BANNER_PRESET_IDS)[number];

export const CARD_STYLE_IDS = ['vidro', 'solido', 'contorno', 'elevado'] as const;

export type CardStyleId = (typeof CARD_STYLE_IDS)[number];

export const BACKGROUND_PATTERN_IDS = [
  'liso',
  'pontilhado',
  'grade',
  'estrelas',
  'diagonal',
  'brilho-topo',
] as const;

export type BackgroundPatternId = (typeof BACKGROUND_PATTERN_IDS)[number];

export const FONT_STYLE_IDS = [
  'jakarta',
  'playfair',
  'space',
  'nunito',
  'mono',
] as const;

export type FontStyleId = (typeof FONT_STYLE_IDS)[number];

export const CARD_RADIUS_IDS = ['reto', 'suave', 'pilula'] as const;

export type CardRadiusId = (typeof CARD_RADIUS_IDS)[number];

export const GRID_DENSITY_IDS = ['confortavel', 'compacto'] as const;

export type GridDensityId = (typeof GRID_DENSITY_IDS)[number];

export const ITEM_PRIORITIES = ['sonho', 'quero_muito', 'lembrancinha'] as const;

export type ItemPriority = (typeof ITEM_PRIORITIES)[number];

export type PurchaseStatus = 'available' | 'reserved' | 'purchased';

export interface MemberTheme {
  palette: ThemePaletteId;
  accent: AccentColorId;
  customAccentHex?: string;
  banner: BannerPresetId;
  bannerUrl: string;
  bannerPosX?: number;
  bannerPosY?: number;
  bannerZoom?: number;
  backgroundPattern?: BackgroundPatternId;
  font?: FontStyleId;
  cardStyle: CardStyleId;
  cardRadius?: CardRadiusId;
  gridDensity?: GridDensityId;
}

export interface MemberRecord {
  id: MemberId;
  name: string;
  pinHash: string | null;
  birthdayDay: number | null;
  birthdayMonth: number | null;
  bio: string;
  avatarUrl: string;
  avatarEmoji: string;
  clothingSize: string;
  shoeSize: string;
  sizingDetails: string;
  favoriteThings: string;
  avoidThings: string;
  quickTreats: string;
  favoriteUniverses: string;
  theme: MemberTheme;
  updatedAt: string;
}

export interface PublicMember {
  id: MemberId;
  name: string;
  hasPin: boolean;
  birthdayDay: number | null;
  birthdayMonth: number | null;
  bio: string;
  avatarUrl: string;
  avatarEmoji: string;
  clothingSize: string;
  shoeSize: string;
  sizingDetails: string;
  favoriteThings: string;
  avoidThings: string;
  quickTreats: string;
  favoriteUniverses: string;
  theme: MemberTheme;
  updatedAt: string;
}

export interface WishlistItemRecord {
  id: string;
  ownerId: MemberId;
  title: string;
  url: string;
  imageUrl: string;
  priceLabel: string;
  priority: ItemPriority;
  notes: string;
  createdAt: string;
  updatedAt: string;
  purchaseStatus: PurchaseStatus;
  secretNote: string;
  checkedBy: MemberId | null;
  checkedAt: string | null;
  revealedToOwner: boolean;
}

export interface PublicWishlistItem {
  id: string;
  ownerId: MemberId;
  title: string;
  url: string;
  imageUrl: string;
  priceLabel: string;
  priority: ItemPriority;
  notes: string;
  createdAt: string;
  updatedAt: string;
  purchaseStatus: PurchaseStatus;
  secretNote: string;
  isArchived: boolean;
  checkedBy: MemberId | null;
  checkedAt: string | null;
  revealedToOwner: boolean;
  daysUntilCleanup: number | null;
}

export interface SomniaDatabase {
  members: MemberRecord[];
  items: WishlistItemRecord[];
}

export interface PublicAppState {
  viewerId: MemberId | null;
  storageMode: 'supabase' | 'local';
  members: PublicMember[];
  items: PublicWishlistItem[];
}
