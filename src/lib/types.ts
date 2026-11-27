export const MEMBER_IDS = ['thiago', 'monique', 'amanda', 'lucas', 'rafael'] as const;

export type MemberId = (typeof MEMBER_IDS)[number];

export const THEME_PALETTE_IDS = [
  'noite-astral',
  'lavanda-sonho',
  'bosque-sereno',
  'terracota-solar',
  'oceano-calmo',
  'rosa-quartzo',
  'cyber-noite',
  'papel-minimalista',
] as const;

export type ThemePaletteId = (typeof THEME_PALETTE_IDS)[number];

export const ACCENT_COLOR_IDS = [
  'indigo',
  'violet',
  'rose',
  'coral',
  'amber',
  'emerald',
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
] as const;

export type BannerPresetId = (typeof BANNER_PRESET_IDS)[number];

export const CARD_STYLE_IDS = ['vidro', 'solido', 'contorno'] as const;

export type CardStyleId = (typeof CARD_STYLE_IDS)[number];

export const ITEM_PRIORITIES = ['sonho', 'quero_muito', 'lembrancinha'] as const;

export type ItemPriority = (typeof ITEM_PRIORITIES)[number];

export type PurchaseStatus = 'available' | 'reserved' | 'purchased';

export interface MemberTheme {
  palette: ThemePaletteId;
  accent: AccentColorId;
  banner: BannerPresetId;
  bannerUrl: string;
  cardStyle: CardStyleId;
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
  favoriteThings: string;
  avoidThings: string;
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
  favoriteThings: string;
  avoidThings: string;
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
