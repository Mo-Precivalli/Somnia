import { createHash, timingSafeEqual } from 'node:crypto';
import { parseSecretChat, serializeSecretChat } from './themes.ts';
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
  MemberRecord,
  MemberTheme,
  PublicMember,
  PublicWishlistItem,
  PurchaseStatus,
  SomniaDatabase,
  ThemePaletteId,
  WishlistItemRecord,
} from './types';

export const SIXTY_DAYS_MS = 60 * 24 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const VALID_MEMBER_IDS = new Set<string>(['thiago', 'monique', 'amanda', 'lucas', 'rafael']);
const VALID_PALETTES = new Set<string>([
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
]);
const VALID_ACCENTS = new Set<string>([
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
]);
const VALID_BANNERS = new Set<string>([
  'constelacao',
  'aurora',
  'ondas',
  'grade-suave',
  'horizonte',
  'nebulosa',
  'mosaico',
  'por-do-sol',
]);
const VALID_CARD_STYLES = new Set<string>(['vidro', 'solido', 'contorno', 'elevado']);
const VALID_BG_PATTERNS = new Set<string>([
  'liso',
  'pontilhado',
  'grade',
  'estrelas',
  'diagonal',
  'brilho-topo',
]);
const VALID_FONTS = new Set<string>(['jakarta', 'playfair', 'space', 'nunito', 'mono']);
const VALID_CARD_RADII = new Set<string>(['reto', 'suave', 'pilula']);
const VALID_GRID_DENSITIES = new Set<string>(['confortavel', 'compacto']);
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

function sanitizeCustomHex(value: unknown, fallback: string): string {
  if (value === undefined) return fallback;
  if (typeof value !== 'string') return '';
  const trimmed = value.trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(trimmed) ? trimmed : '';
}

function sanitizeClampedInt(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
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
    customAccentHex: sanitizeCustomHex(
      input.customAccentHex,
      fallback.customAccentHex ?? '',
    ),
    banner:
      typeof input.banner === 'string' && VALID_BANNERS.has(input.banner)
        ? (input.banner as BannerPresetId)
        : fallback.banner,
    bannerUrl:
      input.bannerUrl !== undefined
        ? sanitizeHttpOrDataUrl(input.bannerUrl, 320_000)
        : fallback.bannerUrl,
    bannerPosX: sanitizeClampedInt(input.bannerPosX, 0, 100, fallback.bannerPosX ?? 50),
    bannerPosY: sanitizeClampedInt(input.bannerPosY, 0, 100, fallback.bannerPosY ?? 50),
    bannerZoom: sanitizeClampedInt(input.bannerZoom, 100, 160, fallback.bannerZoom ?? 100),
    backgroundPattern:
      typeof input.backgroundPattern === 'string' &&
      VALID_BG_PATTERNS.has(input.backgroundPattern)
        ? (input.backgroundPattern as BackgroundPatternId)
        : (fallback.backgroundPattern ?? 'liso'),
    font:
      typeof input.font === 'string' && VALID_FONTS.has(input.font)
        ? (input.font as FontStyleId)
        : (fallback.font ?? 'jakarta'),
    cardStyle:
      typeof input.cardStyle === 'string' && VALID_CARD_STYLES.has(input.cardStyle)
        ? (input.cardStyle as CardStyleId)
        : fallback.cardStyle,
    cardRadius:
      typeof input.cardRadius === 'string' && VALID_CARD_RADII.has(input.cardRadius)
        ? (input.cardRadius as CardRadiusId)
        : (fallback.cardRadius ?? 'suave'),
    gridDensity:
      typeof input.gridDensity === 'string' &&
      VALID_GRID_DENSITIES.has(input.gridDensity)
        ? (input.gridDensity as GridDensityId)
        : (fallback.gridDensity ?? 'confortavel'),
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

export interface PinRateLimiter {
  checkAllowed: (key: string, nowMs?: number) => { allowed: boolean; retryAfterSeconds: number };
  recordFailure: (key: string, nowMs?: number) => void;
  reset: (key: string) => void;
}

/**
 * Limita tentativas consecutivas de PIN para evitar chutes sem atrapalhar quem acerta.
 */
export function createPinRateLimiter(
  maxAttempts = 5,
  windowMs = 120_000,
): PinRateLimiter {
  const entries = new Map<string, { failures: number; blockedUntilMs: number; lastAttemptMs: number }>();

  return {
    checkAllowed(key, nowMs = Date.now()) {
      const entry = entries.get(key);
      if (!entry) return { allowed: true, retryAfterSeconds: 0 };
      if (entry.blockedUntilMs > nowMs) {
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil((entry.blockedUntilMs - nowMs) / 1000)),
        };
      }
      if (nowMs - entry.lastAttemptMs > windowMs) {
        entries.delete(key);
      }
      return { allowed: true, retryAfterSeconds: 0 };
    },
    recordFailure(key, nowMs = Date.now()) {
      const current = entries.get(key);
      const isStale = !current || nowMs - current.lastAttemptMs > windowMs;
      const failures = isStale ? 1 : current.failures + 1;
      const blockedUntilMs = failures >= maxAttempts ? nowMs + windowMs : 0;
      entries.set(key, { failures, blockedUntilMs, lastAttemptMs: nowMs });
    },
    reset(key) {
      entries.delete(key);
    },
  };
}

export function resolvePurchaseStatus(item: {
  purchaseStatus?: PurchaseStatus;
  checkedBy: MemberId | null;
  checkedAt: string | null;
  revealedToOwner: boolean;
}): PurchaseStatus {
  if (item.purchaseStatus) return item.purchaseStatus;
  if (item.checkedAt || item.revealedToOwner) return 'purchased';
  if (item.checkedBy) return 'purchased';
  return 'available';
}

/**
 * Remove automaticamente itens comprados que estão no arquivo há 60 dias ou mais.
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
    sizingDetails: member.sizingDetails ?? '',
    favoriteThings: member.favoriteThings,
    avoidThings: member.avoidThings,
    quickTreats: member.quickTreats ?? '',
    favoriteUniverses: member.favoriteUniverses ?? '',
    theme: member.theme,
    updatedAt: member.updatedAt,
  };
}

/**
 * Projeta um item para quem está vendo, aplicando o Modo Surpresa:
 * - Para o dono: `secretNote` é SEMPRE oculto; reservas/compras não reveladas permanecem ocultas na Vitrine.
 * - Para amigos: reservas ficam visíveis na Vitrine (`isArchived: false`); compras vão para o Arquivo (`isArchived: true`).
 */
export function toPublicWishlistItem(
  item: WishlistItemRecord,
  viewerId: MemberId | null,
  nowMs: number = Date.now(),
): PublicWishlistItem {
  const status = resolvePurchaseStatus(item);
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
      purchaseStatus: 'available',
      secretNote: '',
      isArchived: false,
      checkedBy: null,
      checkedAt: null,
      revealedToOwner: false,
      daysUntilCleanup: null,
    };
  }

  const isPurchasedOrRevealed = status === 'purchased' || item.revealedToOwner;
  const isArchived = isPurchasedOrRevealed;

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
    purchaseStatus: isPurchasedOrRevealed ? 'purchased' : status,
    secretNote: isOwner ? '' : item.secretNote ?? '',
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
  | 'friend_reserve'
  | 'friend_check'
  | 'friend_uncheck'
  | 'friend_secret_note'
  | 'friend_secret_chat_add'
  | 'friend_secret_chat_delete'
  | 'friend_reveal'
  | 'owner_received'
  | 'owner_restore';

export function applyItemAction(
  item: WishlistItemRecord,
  actorId: MemberId,
  action: ItemAction,
  nowIso: string = new Date().toISOString(),
  secretNoteInput?: string,
): { ok: true; item: WishlistItemRecord } | { ok: false; status: number; error: string } {
  const isOwner = actorId === item.ownerId;
  const currentStatus = resolvePurchaseStatus(item);

  if (action === 'friend_reserve') {
    if (isOwner) {
      return {
        ok: false,
        status: 403,
        error: 'Você não precisa reservar itens do seu próprio cantinho.',
      };
    }
    if (currentStatus === 'purchased') {
      return {
        ok: false,
        status: 409,
        error: 'Este presente já foi comprado por outro amigo.',
      };
    }
    if (currentStatus === 'reserved' && item.checkedBy && item.checkedBy !== actorId) {
      return {
        ok: false,
        status: 409,
        error: 'Este presente já está reservado por outro amigo.',
      };
    }
    return {
      ok: true,
      item: {
        ...item,
        purchaseStatus: 'reserved',
        checkedBy: actorId,
        checkedAt: null,
        revealedToOwner: false,
        secretNote:
          secretNoteInput !== undefined
            ? sanitizeText(secretNoteInput, 220)
            : item.secretNote ?? '',
        updatedAt: nowIso,
      },
    };
  }

  if (action === 'friend_check') {
    if (isOwner) {
      return {
        ok: false,
        status: 403,
        error: 'Use "Já ganhei!" para arquivar um item do seu próprio cantinho.',
      };
    }
    if (currentStatus === 'reserved' && item.checkedBy && item.checkedBy !== actorId) {
      return {
        ok: false,
        status: 409,
        error: 'Este presente já está reservado por outro amigo. Combine no chat da vaquinha antes!',
      };
    }
    if (
      currentStatus === 'purchased' &&
      item.checkedBy &&
      item.checkedBy !== actorId
    ) {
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
        purchaseStatus: 'purchased',
        checkedBy: actorId,
        checkedAt: nowIso,
        revealedToOwner: false,
        secretNote:
          secretNoteInput !== undefined
            ? sanitizeText(secretNoteInput, 220)
            : item.secretNote ?? '',
        updatedAt: nowIso,
      },
    };
  }

  if (action === 'friend_uncheck') {
    if (isOwner) {
      return {
        ok: false,
        status: 403,
        error: 'Apenas quem está presenteando pode liberar ou desfazer o check.',
      };
    }
    if (item.checkedBy && item.checkedBy !== actorId) {
      return {
        ok: false,
        status: 403,
        error: 'Apenas quem reservou ou comprou este presente pode liberar ou desfazer.',
      };
    }
    return {
      ok: true,
      item: {
        ...item,
        purchaseStatus: 'available',
        checkedBy: null,
        checkedAt: null,
        revealedToOwner: false,
        secretNote: item.secretNote ?? '',
        updatedAt: nowIso,
      },
    };
  }

  if (action === 'friend_secret_note') {
    if (isOwner) {
      return {
        ok: false,
        status: 403,
        error: 'Recados secretos são exclusivos para os amigos combinarem o presente.',
      };
    }
    return {
      ok: true,
      item: {
        ...item,
        secretNote: sanitizeText(secretNoteInput, 220),
        updatedAt: nowIso,
      },
    };
  }

  if (action === 'friend_secret_chat_add') {
    if (isOwner) {
      return {
        ok: false,
        status: 403,
        error: 'O chat da vaquinha é exclusivo para os amigos combinarem o presente.',
      };
    }
    const cleanText = sanitizeText(secretNoteInput, 300);
    if (!cleanText) {
      return {
        ok: false,
        status: 400,
        error: 'Escreva uma mensagem antes de enviar.',
      };
    }
    const existing = parseSecretChat(item.secretNote ?? '');
    const msgId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const nextMessages = [
      ...existing,
      {
        id: msgId,
        authorId: actorId,
        text: cleanText,
        createdAt: nowIso,
      },
    ].slice(-40);
    return {
      ok: true,
      item: {
        ...item,
        secretNote: serializeSecretChat(nextMessages),
        updatedAt: nowIso,
      },
    };
  }

  if (action === 'friend_secret_chat_delete') {
    if (isOwner) {
      return {
        ok: false,
        status: 403,
        error: 'O chat da vaquinha é exclusivo para os amigos.',
      };
    }
    const targetId = sanitizeText(secretNoteInput, 80);
    const existing = parseSecretChat(item.secretNote ?? '');
    const target = existing.find((msg) => msg.id === targetId);
    if (!target) {
      return { ok: false, status: 404, error: 'Mensagem não encontrada.' };
    }
    if (target.authorId !== null && target.authorId !== actorId) {
      return {
        ok: false,
        status: 403,
        error: 'Você só pode apagar mensagens enviadas por você.',
      };
    }
    const remaining = existing.filter((msg) => msg.id !== targetId);
    return {
      ok: true,
      item: {
        ...item,
        secretNote: serializeSecretChat(remaining),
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
    if (currentStatus !== 'purchased' || !item.checkedBy) {
      return {
        ok: false,
        status: 400,
        error: 'Marque o item como comprado antes de revelar ao dono.',
      };
    }
    if (item.checkedBy !== actorId) {
      return {
        ok: false,
        status: 403,
        error: 'Apenas quem comprou o presente pode marcar como já entregue.',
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

  if (action === 'owner_restore') {
    if (!isOwner) {
      return {
        ok: false,
        status: 403,
        error: 'Apenas o dono do cantinho pode voltar o item para a vitrine.',
      };
    }
    if (!item.revealedToOwner) {
      return {
        ok: false,
        status: 400,
        error: 'Este item ainda não está disponível para restauração.',
      };
    }
    return {
      ok: true,
      item: {
        ...item,
        purchaseStatus: 'available',
        checkedBy: null,
        checkedAt: null,
        revealedToOwner: false,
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
      purchaseStatus: 'purchased',
      checkedBy: item.checkedBy ?? actorId,
      checkedAt: item.checkedAt ?? nowIso,
      revealedToOwner: true,
      updatedAt: nowIso,
    },
  };
}
