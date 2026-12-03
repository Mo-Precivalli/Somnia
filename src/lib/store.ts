import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { purgeExpiredArchivedItems, resolvePurchaseStatus, SIXTY_DAYS_MS } from './domain';
import { extractSomniaStoragePath } from './themes';
import type {
  MemberId,
  MemberRecord,
  MemberTheme,
  PurchaseStatus,
  SomniaDatabase,
  WishlistItemRecord,
} from './types';

const STORAGE_BUCKET = 'somnia-images';

function createInitialMembers(nowIso: string): MemberRecord[] {
  return [
    {
      id: 'thiago',
      name: 'Thiago',
      pinHash: null,
      birthdayDay: null,
      birthdayMonth: null,
      bio: 'Meu cantinho no Somnia — ideias de presentes e desejos do momento.',
      avatarUrl: '',
      avatarEmoji: '🌊',
      clothingSize: '',
      shoeSize: '',
      sizingDetails: '',
      favoriteThings: '',
      avoidThings: '',
      quickTreats: '',
      favoriteUniverses: '',
      theme: {
        palette: 'oceano-calmo',
        accent: 'cyan',
        banner: 'ondas',
        bannerUrl: '',
        cardStyle: 'vidro',
      },
      updatedAt: nowIso,
    },
    {
      id: 'monique',
      name: 'Monique',
      pinHash: null,
      birthdayDay: null,
      birthdayMonth: null,
      bio: 'Pequenos sonhos guardados com carinho.',
      avatarUrl: '',
      avatarEmoji: '🌙',
      clothingSize: '',
      shoeSize: '',
      sizingDetails: '',
      favoriteThings: '',
      avoidThings: '',
      quickTreats: '',
      favoriteUniverses: '',
      theme: {
        palette: 'noite-astral',
        accent: 'violet',
        banner: 'constelacao',
        bannerUrl: '',
        cardStyle: 'vidro',
      },
      updatedAt: nowIso,
    },
    {
      id: 'amanda',
      name: 'Amanda',
      pinHash: null,
      birthdayDay: null,
      birthdayMonth: null,
      bio: 'Vitrine de coisas que eu amo e adoraria ganhar!',
      avatarUrl: '',
      avatarEmoji: '🌸',
      clothingSize: '',
      shoeSize: '',
      sizingDetails: '',
      favoriteThings: '',
      avoidThings: '',
      quickTreats: '',
      favoriteUniverses: '',
      theme: {
        palette: 'rosa-quartzo',
        accent: 'rose',
        banner: 'aurora',
        bannerUrl: '',
        cardStyle: 'solido',
      },
      updatedAt: nowIso,
    },
    {
      id: 'lucas',
      name: 'Lucas',
      pinHash: null,
      birthdayDay: null,
      birthdayMonth: null,
      bio: 'Lista prática do que estou de olho ultimamente.',
      avatarUrl: '',
      avatarEmoji: '🌿',
      clothingSize: '',
      shoeSize: '',
      sizingDetails: '',
      favoriteThings: '',
      avoidThings: '',
      quickTreats: '',
      favoriteUniverses: '',
      theme: {
        palette: 'bosque-sereno',
        accent: 'emerald',
        banner: 'grade-suave',
        bannerUrl: '',
        cardStyle: 'contorno',
      },
      updatedAt: nowIso,
    },
    {
      id: 'rafael',
      name: 'Rafael',
      pinHash: null,
      birthdayDay: null,
      birthdayMonth: null,
      bio: 'Achados favoritos e referências para datas especiais.',
      avatarUrl: '',
      avatarEmoji: '☀️',
      clothingSize: '',
      shoeSize: '',
      sizingDetails: '',
      favoriteThings: '',
      avoidThings: '',
      quickTreats: '',
      favoriteUniverses: '',
      theme: {
        palette: 'terracota-solar',
        accent: 'amber',
        banner: 'horizonte',
        bannerUrl: '',
        cardStyle: 'solido',
      },
      updatedAt: nowIso,
    },
  ];
}

function getSupabaseConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return null;
  return { url, key };
}

export function getStorageMode(): 'supabase' | 'local' {
  return getSupabaseConfig() ? 'supabase' : 'local';
}

function getSupabaseClient(): SupabaseClient {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new Error('Supabase não configurado.');
  }
  return createClient(cfg.url, cfg.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// --- Local JSON fallback (com fallback em /tmp para ambientes serverless) ---

let cachedLocalFilePath: string | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();

function runSerialized<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function resolveLocalDbPath(): Promise<string> {
  if (cachedLocalFilePath) return cachedLocalFilePath;
  const workspaceDir = path.join(process.cwd(), '.data');
  try {
    await mkdir(workspaceDir, { recursive: true });
    const candidate = path.join(workspaceDir, 'somnia-db.json');
    cachedLocalFilePath = candidate;
    return candidate;
  } catch {
    const tmpDir = path.join('/tmp', 'somnia-data');
    await mkdir(tmpDir, { recursive: true });
    const candidate = path.join(tmpDir, 'somnia-db.json');
    cachedLocalFilePath = candidate;
    return candidate;
  }
}

function normalizeLocalItem(item: WishlistItemRecord): WishlistItemRecord {
  const status = resolvePurchaseStatus(item);
  return {
    ...item,
    purchaseStatus: status,
    secretNote: item.secretNote ?? '',
  };
}

function normalizeLocalMember(def: MemberRecord, existing?: Partial<MemberRecord>): MemberRecord {
  if (!existing) return def;
  return {
    ...def,
    ...existing,
    sizingDetails: existing.sizingDetails ?? '',
    quickTreats: existing.quickTreats ?? '',
    favoriteUniverses: existing.favoriteUniverses ?? '',
  };
}

async function readLocalDb(): Promise<SomniaDatabase> {
  const filePath = await resolveLocalDbPath();
  const nowIso = new Date().toISOString();
  try {
    const raw = await readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<SomniaDatabase>;
    const defaults = createInitialMembers(nowIso);
    const existingById = new Map((parsed.members ?? []).map((m) => [m.id, m]));
    const members = defaults.map((def) => normalizeLocalMember(def, existingById.get(def.id)));
    const normalizedItems = (parsed.items ?? []).map(normalizeLocalItem);
    const { activeOrRecent, removedCount } = purgeExpiredArchivedItems(normalizedItems);
    const db: SomniaDatabase = { members, items: activeOrRecent };
    if (removedCount > 0) {
      await writeFile(filePath, JSON.stringify(db, null, 2), 'utf8');
    }
    return db;
  } catch {
    const initial: SomniaDatabase = {
      members: createInitialMembers(nowIso),
      items: [],
    };
    await writeFile(filePath, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

async function writeLocalDb(db: SomniaDatabase): Promise<void> {
  const filePath = await resolveLocalDbPath();
  await writeFile(filePath, JSON.stringify(db, null, 2), 'utf8');
}

// --- Mappers Supabase ---

interface ProfileExtrasPayload {
  sizingDetails?: string;
  quickTreats?: string;
  favoriteUniverses?: string;
}

type StoredThemeJson = MemberTheme & { _profileExtras?: ProfileExtrasPayload };

interface SupabaseMemberRow {
  id: MemberId;
  name: string;
  pin_hash: string | null;
  birthday_day: number | null;
  birthday_month: number | null;
  bio: string | null;
  avatar_url: string | null;
  avatar_emoji: string | null;
  clothing_size: string | null;
  shoe_size: string | null;
  sizing_details?: string | null;
  favorite_things: string | null;
  avoid_things: string | null;
  quick_treats?: string | null;
  favorite_universes?: string | null;
  theme: StoredThemeJson;
  updated_at: string;
}

interface SupabaseItemRow {
  id: string;
  owner_id: MemberId;
  title: string;
  url: string | null;
  image_url: string | null;
  price_label: string | null;
  priority: WishlistItemRecord['priority'];
  notes: string | null;
  created_at: string;
  updated_at: string;
  purchase_status?: PurchaseStatus | null;
  secret_note?: string | null;
  checked_by: MemberId | null;
  checked_at: string | null;
  revealed_to_owner: boolean;
}

function fromSupabaseMember(row: SupabaseMemberRow): MemberRecord {
  const { _profileExtras, ...cleanTheme } = row.theme ?? ({} as StoredThemeJson);

  return {
    id: row.id,
    name: row.name,
    pinHash: row.pin_hash,
    birthdayDay: row.birthday_day,
    birthdayMonth: row.birthday_month,
    bio: row.bio ?? '',
    avatarUrl: row.avatar_url ?? '',
    avatarEmoji: row.avatar_emoji ?? '✨',
    clothingSize: row.clothing_size ?? '',
    shoeSize: row.shoe_size ?? '',
    sizingDetails: row.sizing_details ?? _profileExtras?.sizingDetails ?? '',
    favoriteThings: row.favorite_things ?? '',
    avoidThings: row.avoid_things ?? '',
    quickTreats: row.quick_treats ?? _profileExtras?.quickTreats ?? '',
    favoriteUniverses: row.favorite_universes ?? _profileExtras?.favoriteUniverses ?? '',
    theme: cleanTheme as MemberTheme,
    updatedAt: row.updated_at,
  };
}

function toSupabaseMember(
  member: MemberRecord,
  includeV3Columns = true,
): SupabaseMemberRow {
  const themePayload: StoredThemeJson = includeV3Columns
    ? { ...member.theme }
    : {
        ...member.theme,
        _profileExtras: {
          sizingDetails: member.sizingDetails,
          quickTreats: member.quickTreats,
          favoriteUniverses: member.favoriteUniverses,
        },
      };

  const base: SupabaseMemberRow = {
    id: member.id,
    name: member.name,
    pin_hash: member.pinHash,
    birthday_day: member.birthdayDay,
    birthday_month: member.birthdayMonth,
    bio: member.bio,
    avatar_url: member.avatarUrl,
    avatar_emoji: member.avatarEmoji,
    clothing_size: member.clothingSize,
    shoe_size: member.shoeSize,
    favorite_things: member.favoriteThings,
    avoid_things: member.avoidThings,
    theme: themePayload,
    updated_at: member.updatedAt,
  };

  if (includeV3Columns) {
    base.sizing_details = member.sizingDetails;
    base.quick_treats = member.quickTreats;
    base.favorite_universes = member.favoriteUniverses;
  }

  return base;
}

function isMissingV3MemberColumnError(message: string): boolean {
  return (
    message.includes('sizing_details') ||
    message.includes('quick_treats') ||
    message.includes('favorite_universes') ||
    message.includes('PGRST204')
  );
}

function fromSupabaseItem(row: SupabaseItemRow): WishlistItemRecord {
  const purchaseStatus = resolvePurchaseStatus({
    purchaseStatus: row.purchase_status ?? undefined,
    checkedBy: row.checked_by,
    checkedAt: row.checked_at,
    revealedToOwner: Boolean(row.revealed_to_owner),
  });

  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    url: row.url ?? '',
    imageUrl: row.image_url ?? '',
    priceLabel: row.price_label ?? '',
    priority: row.priority,
    notes: row.notes ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    purchaseStatus,
    secretNote: row.secret_note ?? '',
    checkedBy: row.checked_by,
    checkedAt: row.checked_at,
    revealedToOwner: Boolean(row.revealed_to_owner),
  };
}

function toSupabaseItem(item: WishlistItemRecord, includeV2Columns = true): SupabaseItemRow {
  const base: SupabaseItemRow = {
    id: item.id,
    owner_id: item.ownerId,
    title: item.title,
    url: item.url,
    image_url: item.imageUrl,
    price_label: item.priceLabel,
    priority: item.priority,
    notes: item.notes,
    created_at: item.createdAt,
    updated_at: item.updatedAt,
    checked_by: item.checkedBy,
    checked_at: item.checkedAt,
    revealed_to_owner: item.revealedToOwner,
  };

  if (includeV2Columns) {
    base.purchase_status = item.purchaseStatus;
    base.secret_note = item.secretNote;
  }

  return base;
}

function isMissingV2ColumnError(message: string): boolean {
  return (
    message.includes('purchase_status') ||
    message.includes('secret_note') ||
    message.includes('PGRST204')
  );
}

async function ensureSupabaseMembersSeeded(client: SupabaseClient): Promise<MemberRecord[]> {
  const defaults = createInitialMembers(new Date().toISOString());
  const { data: existingRows, error } = await client.from('somnia_members').select('*');
  if (error) {
    throw new Error(`Erro ao carregar integrantes no Supabase: ${error.message}`);
  }

  const existing = (existingRows ?? []) as SupabaseMemberRow[];
  const existingIds = new Set(existing.map((r) => r.id));
  const missing = defaults.filter((d) => !existingIds.has(d.id));

  if (missing.length > 0) {
    const { error: insertError } = await client
      .from('somnia_members')
      .upsert(missing.map((m) => toSupabaseMember(m, true)), { onConflict: 'id' });
    if (insertError) {
      if (isMissingV3MemberColumnError(insertError.message)) {
        const legacyRes = await client
          .from('somnia_members')
          .upsert(missing.map((m) => toSupabaseMember(m, false)), { onConflict: 'id' });
        if (legacyRes.error) {
          throw new Error(
            `Erro ao semear integrantes no Supabase: ${legacyRes.error.message}`,
          );
        }
      } else {
        throw new Error(`Erro ao semear integrantes no Supabase: ${insertError.message}`);
      }
    }
  }

  const allMap = new Map(existing.map((r) => [r.id, fromSupabaseMember(r)]));
  return defaults.map((def) => allMap.get(def.id) ?? def);
}

// --- API pública do Store ---

let lastSupabasePurgeMs = 0;
const SUPABASE_PURGE_INTERVAL_MS = 10 * 60 * 1000;

/**
 * Remove uma imagem antiga do Supabase Storage caso ela não seja mais referenciada
 * em nenhum perfil (avatar/capa) ou item da vitrine.
 */
export async function deleteUnusedStorageImage(candidateUrl: string): Promise<void> {
  if (getStorageMode() !== 'supabase') return;
  const storagePath = extractSomniaStoragePath(candidateUrl);
  if (!storagePath) return;

  try {
    const client = getSupabaseClient();
    const trimmed = candidateUrl.trim();

    const [{ data: memberRows }, { data: itemRows }] = await Promise.all([
      client.from('somnia_members').select('avatar_url, theme'),
      client.from('somnia_items').select('id').eq('image_url', trimmed).limit(1),
    ]);

    if ((itemRows ?? []).length > 0) return;

    const stillInMember = (memberRows ?? []).some((row) => {
      const r = row as { avatar_url?: string | null; theme?: { bannerUrl?: string } | null };
      return r.avatar_url === trimmed || r.theme?.bannerUrl === trimmed;
    });
    if (stillInMember) return;

    const { error } = await client.storage.from(STORAGE_BUCKET).remove([storagePath]);
    if (error) {
      console.warn('Não foi possível remover imagem órfã do Storage:', error.message);
    }
  } catch (err) {
    console.warn('Erro ao limpar imagem órfã do Storage:', err);
  }
}

export async function loadDatabase(): Promise<SomniaDatabase> {
  if (getStorageMode() === 'supabase') {
    const client = getSupabaseClient();
    const nowMs = Date.now();

    if (nowMs - lastSupabasePurgeMs > SUPABASE_PURGE_INTERVAL_MS) {
      lastSupabasePurgeMs = nowMs;
      const cutoffIso = new Date(nowMs - SIXTY_DAYS_MS).toISOString();
      const { data: expiredRows } = await client
        .from('somnia_items')
        .select('image_url')
        .lt('checked_at', cutoffIso);
      await client.from('somnia_items').delete().lt('checked_at', cutoffIso);
      for (const row of expiredRows ?? []) {
        const img = (row as { image_url?: string | null }).image_url;
        if (img) void deleteUnusedStorageImage(img);
      }
    }

    const [members, itemsResult] = await Promise.all([
      ensureSupabaseMembersSeeded(client),
      client.from('somnia_items').select('*').order('created_at', { ascending: false }),
    ]);

    if (itemsResult.error) {
      throw new Error(`Erro ao carregar itens no Supabase: ${itemsResult.error.message}`);
    }

    const items = ((itemsResult.data ?? []) as SupabaseItemRow[]).map(fromSupabaseItem);
    return { members, items };
  }

  return runSerialized(() => readLocalDb());
}

export async function getMemberById(memberId: MemberId): Promise<MemberRecord | null> {
  const db = await loadDatabase();
  return db.members.find((m) => m.id === memberId) ?? null;
}

export async function saveMember(updated: MemberRecord): Promise<MemberRecord> {
  if (getStorageMode() === 'supabase') {
    const client = getSupabaseClient();
    const { error } = await client
      .from('somnia_members')
      .upsert(toSupabaseMember(updated, true), { onConflict: 'id' });
    if (error) {
      if (isMissingV3MemberColumnError(error.message)) {
        const legacyRes = await client
          .from('somnia_members')
          .upsert(toSupabaseMember(updated, false), { onConflict: 'id' });
        if (!legacyRes.error) return updated;
        throw new Error(`Erro ao salvar perfil no Supabase: ${legacyRes.error.message}`);
      }
      throw new Error(`Erro ao salvar perfil no Supabase: ${error.message}`);
    }
    return updated;
  }

  return runSerialized(async () => {
    const db = await readLocalDb();
    const members = db.members.map((m) => (m.id === updated.id ? updated : m));
    await writeLocalDb({ ...db, members });
    return updated;
  });
}

export async function getItemById(itemId: string): Promise<WishlistItemRecord | null> {
  if (getStorageMode() === 'supabase') {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('somnia_items')
      .select('*')
      .eq('id', itemId)
      .maybeSingle();
    if (error) {
      throw new Error(`Erro ao buscar item no Supabase: ${error.message}`);
    }
    return data ? fromSupabaseItem(data as SupabaseItemRow) : null;
  }

  const db = await loadDatabase();
  return db.items.find((item) => item.id === itemId) ?? null;
}

export async function createItem(item: WishlistItemRecord): Promise<WishlistItemRecord> {
  if (getStorageMode() === 'supabase') {
    const client = getSupabaseClient();
    const { error } = await client.from('somnia_items').insert(toSupabaseItem(item, true));
    if (error) {
      if (isMissingV2ColumnError(error.message)) {
        const legacyRes = await client.from('somnia_items').insert(toSupabaseItem(item, false));
        if (!legacyRes.error) return item;
      }
      throw new Error(`Erro ao criar item no Supabase: ${error.message}`);
    }
    return item;
  }

  return runSerialized(async () => {
    const db = await readLocalDb();
    await writeLocalDb({ ...db, items: [item, ...db.items] });
    return item;
  });
}

export async function saveItem(updated: WishlistItemRecord): Promise<WishlistItemRecord> {
  if (getStorageMode() === 'supabase') {
    const client = getSupabaseClient();
    const { error } = await client
      .from('somnia_items')
      .update(toSupabaseItem(updated, true))
      .eq('id', updated.id);
    if (error) {
      if (isMissingV2ColumnError(error.message)) {
        const legacyRes = await client
          .from('somnia_items')
          .update(toSupabaseItem(updated, false))
          .eq('id', updated.id);
        if (!legacyRes.error) return updated;
      }
      throw new Error(`Erro ao atualizar item no Supabase: ${error.message}`);
    }
    return updated;
  }

  return runSerialized(async () => {
    const db = await readLocalDb();
    const items = db.items.map((item) => (item.id === updated.id ? updated : item));
    await writeLocalDb({ ...db, items });
    return updated;
  });
}

export async function deleteItem(itemId: string): Promise<boolean> {
  if (getStorageMode() === 'supabase') {
    const client = getSupabaseClient();
    const { error } = await client.from('somnia_items').delete().eq('id', itemId);
    if (error) {
      throw new Error(`Erro ao remover item no Supabase: ${error.message}`);
    }
    return true;
  }

  return runSerialized(async () => {
    const db = await readLocalDb();
    const filtered = db.items.filter((item) => item.id !== itemId);
    if (filtered.length === db.items.length) return false;
    await writeLocalDb({ ...db, items: filtered });
    return true;
  });
}

/**
 * Envia uma imagem comprimida para o Supabase Storage (`somnia-images`).
 * Retorna a URL pública ou `null` quando o Storage não estiver disponível (fallback inline).
 */
export async function uploadImageBuffer(
  memberId: MemberId,
  buffer: Buffer,
  contentType: string,
): Promise<string | null> {
  if (getStorageMode() !== 'supabase') return null;

  try {
    const client = getSupabaseClient();
    const { data: buckets } = await client.storage.listBuckets();
    const exists = (buckets ?? []).some((b) => b.id === STORAGE_BUCKET);
    if (!exists) {
      await client.storage.createBucket(STORAGE_BUCKET, {
        public: true,
        fileSizeLimit: 4 * 1024 * 1024,
      });
    }

    const mimeBase = contentType.split(';')[0].trim().toLowerCase();
    const extension = mimeBase.includes('png')
      ? 'png'
      : mimeBase.includes('webp')
        ? 'webp'
        : mimeBase.includes('gif')
          ? 'gif'
          : mimeBase.includes('avif')
            ? 'avif'
            : 'jpg';
    const filePath = `${memberId}/${Date.now()}-${randomUUID()}.${extension}`;

    const { error: uploadError } = await client.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, buffer, {
        contentType: mimeBase || 'image/jpeg',
        upsert: false,
      });

    if (uploadError) {
      console.warn('Falha no upload para Supabase Storage, usando fallback:', uploadError.message);
      return null;
    }

    const { data: publicData } = client.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
    return publicData.publicUrl || null;
  } catch (err) {
    console.warn('Erro ao enviar imagem para Supabase Storage:', err);
    return null;
  }
}
