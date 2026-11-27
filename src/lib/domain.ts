import { createHash, timingSafeEqual } from 'node:crypto';
import type {
  AccentColorId,
  BannerPresetId,
  CardStyleId,
  ItemPriority,
  MemberId,
  MemberRecord,
  MemberTheme,
  PublicMember,
  PublicWishlistItem,
  SomniaDatabase,
  ThemePaletteId,
  WishlistItemRecord,
} from './types';

export const SIXTY_DAYS_MS = 60 * 24 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const VALID_MEMBER_IDS = new Set<string>(['thiago', 'monique', 'amanda', 'lucas', 'rafael']);
const VALID_PALETTES = new Set<string>([
  'noite-astral',
  'lavanda-sonho',
  'bosque-sereno',
  'terracota-solar',
  'oceano-calmo',
  'rosa-quartzo',
  'cyber-noite',
  'papel-minimalista',
]);
const VALID_ACCENTS = new Set<string>([
  'indigo',
  'violet',
  'rose',
  'coral',
  'amber',
  'emerald',
  'cyan',
  'slate',
]);
const VALID_BANNERS = new Set<string>([
  'constelacao',
  'aurora',
  'ondas',
  'grade-suave',
  'horizonte',
]);
const VALID_CARD_STYLES = new Set<string>(['vidro', 'solido', 'contorno']);
const VALID_PRIORITIES = new Set<string>(['sonho', 'quero_muito', 'lembrancinha']);

export function isMemberId(value: unknown): value is MemberId {
  return typeof value === 'string' && VALID_MEMBER_IDS.has(value);
}

export function isValidPin(pin: unknown): pin is string {
  return typeof pin === 'string' && /^\d{4}$/.test(pin);
}

export function hashPin(memberId: MemberId, pin: string): string {
  return createHash('sha256')
    .update(`somnia:pin:v1:${memberId}:${pin}`)
    .digest('hex');
}

export function verifyPin(memberId: MemberId, pin: string, storedHash: string | null): boolean {
  if (!storedHash || !isValidPin(pin)) return false;
  const candidate = Buffer.from(hashPin(memberId, pin), 'utf8');
  const expected = Buffer.from(storedHash, 'utf8');
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

export function sanitizeHttpOrDataUrl(value: unknown, maxLength = 240_000): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return '';
  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizeHttpUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizeTheme(
  input: Partial<MemberTheme> | undefined,
  fallback: MemberTheme,
): MemberTheme {
  if (!input) return fallback;
  return {
    palette:
      typeof input.palette === 'string' && VALID_PALETTES.has(input.palette)
        ? (input.palette as ThemePaletteId)
        : fallback.palette,
    accent:
      typeof input.accent === 'string' && VALID_ACCENTS.has(input.accent)
        ? (input.accent as AccentColorId)
        : fallback.accent,
    banner:
      typeof input.banner === 'string' && VALID_BANNERS.has(input.banner)
        ? (input.banner as BannerPresetId)
        : fallback.banner,
    bannerUrl:
      input.bannerUrl !== undefined
        ? sanitizeHttpOrDataUrl(input.bannerUrl, 320_000)
        : fallback.bannerUrl,
    cardStyle:
      typeof input.cardStyle === 'string' && VALID_CARD_STYLES.has(input.cardStyle)
        ? (input.cardStyle as CardStyleId)
        : fallback.cardStyle,
  };
}

export function sanitizePriority(value: unknown): ItemPriority {
  if (typeof value === 'string' && VALID_PRIORITIES.has(value)) {
    return value as ItemPriority;
  }
  return 'quero_muito';
}

export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

/**
 * Remove automaticamente itens que estão no arquivo há 60 dias ou mais.
 */
export function purgeExpiredArchivedItems(
  items: WishlistItemRecord[],
  nowMs: number = Date.now(),
): { activeOrRecent: WishlistItemRecord[]; removedCount: number } {
  const activeOrRecent: WishlistItemRecord[] = [];
  let removedCount = 0;

  for (const item of items) {
    if (item.checkedAt) {
      const checkedMs = Date.parse(item.checkedAt);
      if (!Number.isNaN(checkedMs) && nowMs - checkedMs >= SIXTY_DAYS_MS) {
        removedCount += 1;
        continue;
      }
    }
    activeOrRecent.push(item);
  }

  return { activeOrRecent, removedCount };
}

export function toPublicMember(member: MemberRecord): PublicMember {
  return {
    id: member.id,
    name: member.name,
    hasPin: Boolean(member.pinHash),
    birthdayDay: member.birthdayDay,
    birthdayMonth: member.birthdayMonth,
    bio: member.bio,
    avatarUrl: member.avatarUrl,
    avatarEmoji: member.avatarEmoji,
    clothingSize: member.clothingSize,
    shoeSize: member.shoeSize,
    favoriteThings: member.favoriteThings,
    avoidThings: member.avoidThings,
    theme: member.theme,
    updatedAt: member.updatedAt,
  };
}

/**
 * Projeta um item para quem está vendo, aplicando o Modo Surpresa:
 * - Se o visualizador é o dono do cantinho e o item ainda não foi revelado,
 *   oculta qualquer marcação de compra (checkedBy, checkedAt, isArchived).
 */
export function toPublicWishlistItem(
  item: WishlistItemRecord,
  viewerId: MemberId | null,
  nowMs: number = Date.now(),
): PublicWishlistItem {
  const isOwner = viewerId === item.ownerId;
  const hideSurpriseFromOwner = isOwner && !item.revealedToOwner;

  if (hideSurpriseFromOwner) {
    return {
      id: item.id,
      ownerId: item.ownerId,
      title: item.title,
      url: item.url,
      imageUrl: item.imageUrl,
      priceLabel: item.priceLabel,
      priority: item.priority,
      notes: item.notes,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      isArchived: false,
      checkedBy: null,
      checkedAt: null,
      revealedToOwner: false,
      daysUntilCleanup: null,
    };
  }

  const isArchived = Boolean(item.checkedBy || item.checkedAt || item.revealedToOwner);
  let daysUntilCleanup: number | null = null;
  if (isArchived && item.checkedAt) {
    const checkedMs = Date.parse(item.checkedAt);
    if (!Number.isNaN(checkedMs)) {
      const remainingMs = checkedMs + SIXTY_DAYS_MS - nowMs;
      daysUntilCleanup = Math.max(1, Math.ceil(remainingMs / ONE_DAY_MS));
    }
  }

  return {
    id: item.id,
    ownerId: item.ownerId,
    title: item.title,
    url: item.url,
    imageUrl: item.imageUrl,
    priceLabel: item.priceLabel,
    priority: item.priority,
    notes: item.notes,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    isArchived,
    checkedBy: item.checkedBy,
    checkedAt: item.checkedAt,
    revealedToOwner: item.revealedToOwner,
    daysUntilCleanup,
  };
}

export function projectStateForViewer(
  db: SomniaDatabase,
  viewerId: MemberId | null,
  nowMs: number = Date.now(),
): { members: PublicMember[]; items: PublicWishlistItem[] } {
  const { activeOrRecent } = purgeExpiredArchivedItems(db.items, nowMs);

  return {
    members: db.members.map(toPublicMember),
    items: activeOrRecent.map((item) => toPublicWishlistItem(item, viewerId, nowMs)),
  };
}

export type ItemAction =
  | 'friend_check'
  | 'friend_uncheck'
  | 'friend_reveal'
  | 'owner_received';

export function applyItemAction(
  item: WishlistItemRecord,
  actorId: MemberId,
  action: ItemAction,
  nowIso: string = new Date().toISOString(),
): { ok: true; item: WishlistItemRecord } | { ok: false; status: number; error: string } {
  const isOwner = actorId === item.ownerId;

  if (action === 'friend_check') {
    if (isOwner) {
      return {
        ok: false,
        status: 403,
        error: 'Use "Já ganhei!" para arquivar um item do seu próprio cantinho.',
      };
    }
    if (item.checkedBy && item.checkedBy !== actorId) {
      return {
        ok: false,
        status: 409,
        error: 'Este presente já foi garantido por outro amigo.',
      };
    }
    return {
      ok: true,
      item: {
        ...item,
        checkedBy: actorId,
        checkedAt: nowIso,
        revealedToOwner: false,
        updatedAt: nowIso,
      },
    };
  }

  if (action === 'friend_uncheck') {
    if (isOwner) {
      return {
        ok: false,
        status: 403,
        error: 'Apenas quem está presenteando pode desfazer o check.',
      };
    }
    return {
      ok: true,
      item: {
        ...item,
        checkedBy: null,
        checkedAt: null,
        revealedToOwner: false,
        updatedAt: nowIso,
      },
    };
  }

  if (action === 'friend_reveal') {
    if (isOwner) {
      return {
        ok: false,
        status: 403,
        error: 'Somente amigos podem marcar como presente já entregue.',
      };
    }
    if (!item.checkedBy) {
      return {
        ok: false,
        status: 400,
        error: 'Marque o item como comprado antes de revelar ao dono.',
      };
    }
    return {
      ok: true,
      item: {
        ...item,
        revealedToOwner: true,
        updatedAt: nowIso,
      },
    };
  }

  // owner_received ("Já ganhei!")
  if (!isOwner) {
    return {
      ok: false,
      status: 403,
      error: 'Apenas o dono do cantinho pode marcar como "Já ganhei!".',
    };
  }

  return {
    ok: true,
    item: {
      ...item,
      checkedBy: item.checkedBy ?? actorId,
      checkedAt: item.checkedAt ?? nowIso,
      revealedToOwner: true,
      updatedAt: nowIso,
    },
  };
}
