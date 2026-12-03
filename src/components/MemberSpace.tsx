'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Archive,
  BookmarkCheck,
  Cake,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  Lock,
  MessageSquareHeart,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trash2,
  UserRound,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  BACKGROUND_PATTERNS,
  BANNERS,
  CARD_RADIUS_META,
  FONT_STYLES,
  formatBirthdayShort,
  formatRelativeUpdatedAt,
  getDaysUntilBirthday,
  getMemberPreposition,
  getStoreNameFromUrl,
  GRID_DENSITY_META,
  normalizeMemberTheme,
  PALETTES,
  parseCommaTags,
  parsePriceForSort,
  PRIORITY_META,
  resolveThemeAccent,
} from '@/lib/themes';
import {
  ITEM_PRIORITIES,
  type ItemPriority,
  type MemberId,
  type MemberTheme,
  type PublicMember,
  type PublicWishlistItem,
} from '@/lib/types';
import { CustomizeDrawer } from './CustomizeDrawer';
import { ItemModal } from './ItemModal';
import { MemberAvatar } from './MemberAvatar';
import { PersonalInfoModal } from './PersonalInfoModal';

interface MemberSpaceProps {
  owner: PublicMember;
  viewerId: MemberId;
  allMembers: PublicMember[];
  items: PublicWishlistItem[];
  onRefresh: () => Promise<void>;
}

type SortMode = 'recentes' | 'prioridade' | 'menor_preco' | 'maior_preco';

const PRIORITY_RANK: Record<ItemPriority, number> = {
  sonho: 0,
  quero_muito: 1,
  lembrancinha: 2,
};

function ItemCardImage({
  title,
  imageUrl,
  onZoom,
}: {
  title: string;
  imageUrl: string;
  onZoom: () => void;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  if (!imageUrl || failed) {
    return (
      <div className="aspect-[4/3] w-full flex flex-col items-center justify-center gap-2 bg-slate-900/20 text-slate-400">
        <ShoppingBag className="h-8 w-8 opacity-55" />
        <span className="text-[11px] font-medium opacity-75">Sem foto do item</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onZoom}
      title="Clique para ampliar a foto"
      className="relative aspect-[4/3] w-full overflow-hidden flex items-center justify-center bg-white/95 px-4 pb-3 pt-11 cursor-zoom-in"
    >
      <img
        src={imageUrl}
        alt={title}
        referrerPolicy="no-referrer"
        className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
        onError={() => setFailed(true)}
      />
      <span className="absolute right-2.5 bottom-2.5 rounded-full bg-slate-900/65 p-1.5 text-white opacity-0 transition-opacity group-hover:opacity-100">
        <ZoomIn className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}

export function MemberSpace({
  owner,
  viewerId,
  allMembers,
  items,
  onRefresh,
}: MemberSpaceProps) {
  const isOwner = viewerId === owner.id;
  const [previewAsVisitor, setPreviewAsVisitor] = useState(false);
  const effectiveIsOwner = isOwner && !previewAsVisitor;
  const [activeTab, setActiveTab] = useState<'vitrine' | 'arquivo'>('vitrine');
  const [priorityFilter, setPriorityFilter] = useState<'todas' | ItemPriority>('todas');
  const [sortMode, setSortMode] = useState<SortMode>('recentes');

  const [editingItem, setEditingItem] = useState<PublicWishlistItem | null>(null);
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [zoomedItem, setZoomedItem] = useState<PublicWishlistItem | null>(null);
  const [secretModalItem, setSecretModalItem] = useState<PublicWishlistItem | null>(null);
  const [secretDraft, setSecretDraft] = useState('');

  const [draftTheme, setDraftTheme] = useState<MemberTheme>(owner.theme);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string>('');

  const activeTheme = normalizeMemberTheme(customizeOpen ? draftTheme : owner.theme);
  useEffect(() => {
    setBannerImgFailed(false);
  }, [activeTheme.bannerUrl]);
  const hasWorkingBannerImage = Boolean(activeTheme.bannerUrl) && !bannerImgFailed;
  const palette = PALETTES[activeTheme.palette] ?? PALETTES['noite-astral'];
  const accent = resolveThemeAccent(activeTheme);
  const bannerPreset = BANNERS[activeTheme.banner];
  const bgPatternStyle = BACKGROUND_PATTERNS[activeTheme.backgroundPattern].buildStyle(
    accent.hex,
    palette.isDark,
  );
  const fontStyle = FONT_STYLES[activeTheme.font];
  const cardRadiusClass = CARD_RADIUS_META[activeTheme.cardRadius].className;
  const gridDensityClass = GRID_DENSITY_META[activeTheme.gridDensity].gridClass;

  const memberNameById = useMemo(
    () => new Map(allMembers.map((m) => [m.id, m.name])),
    [allMembers],
  );

  const ownerItems = useMemo(
    () => items.filter((item) => item.ownerId === owner.id),
    [items, owner.id],
  );

  const vitrineItems = useMemo(
    () => ownerItems.filter((item) => !item.isArchived),
    [ownerItems],
  );

  const archivedItems = useMemo(
    () => ownerItems.filter((item) => item.isArchived),
    [ownerItems],
  );

  const displayedItems = useMemo(() => {
    const base = activeTab === 'vitrine' ? vitrineItems : archivedItems;
    const filtered =
      activeTab === 'vitrine' && priorityFilter !== 'todas'
        ? base.filter((item) => item.priority === priorityFilter)
        : base;

    const sorted = [...filtered];
    if (sortMode === 'prioridade') {
      sorted.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
    } else if (sortMode === 'menor_preco') {
      sorted.sort((a, b) => {
        const pa = parsePriceForSort(a.priceLabel);
        const pb = parsePriceForSort(b.priceLabel);
        if (pa === null && pb === null) return 0;
        if (pa === null) return 1;
        if (pb === null) return -1;
        return pa - pb;
      });
    } else if (sortMode === 'maior_preco') {
      sorted.sort((a, b) => {
        const pa = parsePriceForSort(a.priceLabel);
        const pb = parsePriceForSort(b.priceLabel);
        if (pa === null && pb === null) return 0;
        if (pa === null) return 1;
        if (pb === null) return -1;
        return pb - pa;
      });
    }
    return sorted;
  }, [activeTab, archivedItems, priorityFilter, sortMode, vitrineItems]);

  const birthdayShort = formatBirthdayShort(owner.birthdayDay, owner.birthdayMonth);
  const daysUntilBirthday = getDaysUntilBirthday(owner.birthdayDay, owner.birthdayMonth);

  const priorityCount = useMemo(
    () =>
      vitrineItems.filter((i) => i.priority === 'sonho' || i.priority === 'quero_muito')
        .length,
    [vitrineItems],
  );

  // Usa apenas a atualização do próprio dono + criação dos itens da vitrine (sem vazar spoilers)
  const lastUpdatedText = useMemo(() => {
    const timestamps = [owner.updatedAt, ...vitrineItems.map((i) => i.createdAt)]
      .map((iso) => Date.parse(iso))
      .filter((ms) => !Number.isNaN(ms));
    const latestMs = timestamps.length > 0 ? Math.max(...timestamps) : Date.parse(owner.updatedAt);
    return formatRelativeUpdatedAt(new Date(latestMs).toISOString());
  }, [owner.updatedAt, vitrineItems]);

  const sizingDetailTags = useMemo(
    () => parseCommaTags(owner.sizingDetails),
    [owner.sizingDetails],
  );
  const hasBasicSizing = Boolean(owner.clothingSize || owner.shoeSize);
  const hasSizingBlock = hasBasicSizing || sizingDetailTags.length > 0;
  const favoriteTags = useMemo(
    () => parseCommaTags(owner.favoriteThings),
    [owner.favoriteThings],
  );
  const avoidTags = useMemo(() => parseCommaTags(owner.avoidThings), [owner.avoidThings]);
  const treatTags = useMemo(() => parseCommaTags(owner.quickTreats), [owner.quickTreats]);
  const universeTags = useMemo(
    () => parseCommaTags(owner.favoriteUniverses),
    [owner.favoriteUniverses],
  );

  const bentoCardStyle: React.CSSProperties = palette.isDark
    ? {
        backgroundColor: 'rgba(255, 255, 255, 0.055)',
        border: '1px solid rgba(255, 255, 255, 0.11)',
        boxShadow:
          'inset 0 1px 0 rgba(255, 255, 255, 0.09), 0 10px 22px -14px rgba(0, 0, 0, 0.5)',
      }
    : {
        backgroundColor: palette.surfaceMutedBg,
        border: `1px solid ${palette.borderColor}`,
        boxShadow:
          'inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 6px 14px -10px rgba(15, 23, 42, 0.14)',
      };

  const cardSurfaceStyle = (): React.CSSProperties => {
    if (activeTheme.cardStyle === 'solido') {
      return {
        backgroundColor: palette.surfaceBg,
        border: `1px solid ${palette.borderColor}`,
        boxShadow: '0 10px 26px -14px rgba(15, 23, 42, 0.35)',
      };
    }
    if (activeTheme.cardStyle === 'contorno') {
      return {
        backgroundColor: palette.isDark ? 'rgba(15, 23, 42, 0.35)' : 'rgba(255, 255, 255, 0.65)',
        border: `2px solid ${accent.hex}66`,
      };
    }
    if (activeTheme.cardStyle === 'elevado') {
      return {
        backgroundColor: palette.surfaceBg,
        border: `1px solid ${accent.hex}55`,
        boxShadow: `0 16px 38px -14px ${accent.hex}66`,
      };
    }
    return {
      backgroundColor: palette.isDark ? 'rgba(20, 27, 51, 0.72)' : 'rgba(255, 255, 255, 0.78)',
      backdropFilter: 'blur(12px)',
      border: `1px solid ${palette.borderColor}`,
    };
  };

  const runItemAction = async (
    itemId: string,
    action:
      | 'friend_reserve'
      | 'friend_check'
      | 'friend_uncheck'
      | 'friend_secret_note'
      | 'friend_reveal'
      | 'owner_received',
    secretNote?: string,
  ): Promise<boolean> => {
    if (previewAsVisitor && action !== 'owner_received') {
      setFeedback(
        'Modo visitante ativo: os botões de reserva, vaquinha e compra ficam só de demonstração nesta prévia.',
      );
      return false;
    }
    setBusyItemId(itemId);
    setFeedback('');
    try {
      const response = await fetch(`/api/items/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, secretNote }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFeedback(data.error || 'Não foi possível concluir a ação.');
        return false;
      }
      await onRefresh();
      return true;
    } catch {
      setFeedback('Erro de conexão ao atualizar item.');
      return false;
    } finally {
      setBusyItemId(null);
    }
  };

  const handleSaveSecretNote = async (event: FormEvent) => {
    event.preventDefault();
    if (!secretModalItem) return;
    const ok = await runItemAction(secretModalItem.id, 'friend_secret_note', secretDraft);
    if (ok) {
      setSecretModalItem(null);
      setSecretDraft('');
    }
  };

  const handleFriendPurchase = async (item: PublicWishlistItem) => {
    if (previewAsVisitor) {
      setFeedback(
        'Modo visitante ativo: os botões de reserva, vaquinha e compra ficam só de demonstração nesta prévia.',
      );
      return;
    }
    const confirmed = window.confirm(
      `Confirmar que você comprou "${item.title}"? Ele irá para o arquivo de 60 dias sem ${owner.name} ver.`,
    );
    if (!confirmed) return;
    await runItemAction(item.id, 'friend_check');
  };

  const handleDeleteItem = async (item: PublicWishlistItem) => {
    if (!window.confirm(`Remover "${item.title}" da sua vitrine?`)) return;
    setBusyItemId(item.id);
    setFeedback('');
    try {
      const response = await fetch(`/api/items/${item.id}`, { method: 'DELETE' });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFeedback(data.error || 'Não foi possível remover o item.');
        return;
      }
      await onRefresh();
    } catch {
      setFeedback('Erro de conexão ao remover item.');
    } finally {
      setBusyItemId(null);
    }
  };

  const bannerDragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  return (
    <div
      className={`min-h-[calc(100vh-64px)] transition-all duration-300 ${
        customizeOpen ? 'pb-[60vh] md:pb-14 md:pr-[400px]' : 'pb-24 md:pb-14'
      }`}
      style={{
        backgroundColor: palette.pageBg,
        color: palette.textPrimary,
        fontFamily: fontStyle.fontFamily,
        ...bgPatternStyle,
      }}
    >
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        {previewAsVisitor && (
          <div
            className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold"
            style={{
              backgroundColor: accent.softHex,
              border: `1px solid ${accent.hex}88`,
              color: palette.textPrimary,
            }}
          >
            <span className="inline-flex items-center gap-2">
              <Eye className="h-4 w-4 shrink-0" style={{ color: accent.hex }} />
              <span>
                Prévia de visitante: é exatamente assim que seus amigos veem o seu cantinho.
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                setPreviewAsVisitor(false);
                setFeedback('');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: accent.hex,
                color: accent.contrastText,
              }}
            >
              <EyeOff className="h-3.5 w-3.5" />
              Sair da prévia
            </button>
          </div>
        )}

        {/* Cabeçalho simétrico do cantinho */}
        <section className={`overflow-hidden ${cardRadiusClass}`} style={cardSurfaceStyle()}>
          <div
            onPointerDown={(event) => {
              if (!customizeOpen || !hasWorkingBannerImage) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              bannerDragRef.current = {
                startX: event.clientX,
                startY: event.clientY,
                origX: activeTheme.bannerPosX,
                origY: activeTheme.bannerPosY,
              };
            }}
            onPointerMove={(event) => {
              const drag = bannerDragRef.current;
              if (!drag || !customizeOpen || !hasWorkingBannerImage) return;
              const dx = event.clientX - drag.startX;
              const dy = event.clientY - drag.startY;
              const nextX = Math.min(100, Math.max(0, Math.round(drag.origX - (dx / 240) * 100)));
              const nextY = Math.min(100, Math.max(0, Math.round(drag.origY - (dy / 140) * 100)));
              setDraftTheme((prev) => ({
                ...normalizeMemberTheme(prev),
                bannerPosX: nextX,
                bannerPosY: nextY,
              }));
            }}
            onPointerUp={() => {
              bannerDragRef.current = null;
            }}
            onPointerCancel={() => {
              bannerDragRef.current = null;
            }}
            className={`h-32 sm:h-44 w-full relative overflow-hidden ${
              customizeOpen && hasWorkingBannerImage
                ? 'touch-none cursor-grab active:cursor-grabbing'
                : ''
            }`}
            style={
              hasWorkingBannerImage
                ? undefined
                : {
                    backgroundImage: bannerPreset.buildBackground(
                      accent.hex,
                      palette.isDark,
                    ),
                    backgroundSize: bannerPreset.backgroundSize ?? 'cover',
                  }
            }
          >
            {hasWorkingBannerImage && (
              <img
                src={activeTheme.bannerUrl}
                alt={`Capa do cantinho ${getMemberPreposition(owner.id)} ${owner.name}`}
                referrerPolicy="no-referrer"
                onError={() => setBannerImgFailed(true)}
                draggable={false}
                className="h-full w-full object-cover select-none pointer-events-none"
                style={{
                  objectPosition: `${activeTheme.bannerPosX}% ${activeTheme.bannerPosY}%`,
                  transform: `scale(${activeTheme.bannerZoom / 100})`,
                  transformOrigin: `${activeTheme.bannerPosX}% ${activeTheme.bannerPosY}%`,
                }}
              />
            )}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.38) 100%)',
              }}
            />
            {customizeOpen && hasWorkingBannerImage && (
              <span className="pointer-events-none absolute right-3 top-3 rounded-full border border-white/20 bg-slate-950/75 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                ↕ Arraste para ajustar a capa
              </span>
            )}
          </div>

          <div className="px-5 pb-5 sm:px-7 sm:pb-6">
            <div className="-mt-10 sm:-mt-12 relative flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="flex items-start sm:items-end gap-4 min-w-0">
                <MemberAvatar
                  member={{ ...owner, theme: activeTheme }}
                  sizeClass="h-20 w-20 sm:h-24 sm:w-24"
                  textSizeClass="text-3xl sm:text-4xl"
                  ringColor={accent.hex}
                />
                <div className="pt-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                      Cantinho {getMemberPreposition(owner.id)} {owner.name}
                    </h1>
                    {effectiveIsOwner && (
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: accent.softHex,
                          color: accent.hex,
                        }}
                      >
                        Seu espaço
                      </span>
                    )}
                  </div>

                  {/* Faixa de status vivo: aniversário festivo + resumo da vitrine + atualizado */}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    {birthdayShort && (
                      <span
                        className="inline-flex items-center gap-1.5 font-semibold"
                        style={{ color: palette.textSecondary }}
                      >
                        <Cake className="h-3.5 w-3.5" style={{ color: accent.hex }} />
                        <span>{birthdayShort}</span>
                      </span>
                    )}

                    {daysUntilBirthday !== null && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: accent.softHex,
                          color: accent.hex,
                          border: `1px solid ${accent.hex}88`,
                          boxShadow: `0 0 16px -6px ${accent.hex}`,
                        }}
                      >
                        {daysUntilBirthday === 0
                          ? '🎉 É hoje!'
                          : `🎉 Faltam ${daysUntilBirthday} dias`}
                      </span>
                    )}

                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: palette.isDark
                          ? 'rgba(255,255,255,0.06)'
                          : palette.surfaceMutedBg,
                        border: `1px solid ${palette.borderColor}`,
                        color: palette.textPrimary,
                      }}
                    >
                      <span>
                        ✨ {vitrineItems.length}{' '}
                        {vitrineItems.length === 1 ? 'desejo' : 'desejos'}
                      </span>
                      {priorityCount > 0 && (
                        <>
                          <span style={{ color: palette.textSecondary }}>·</span>
                          <span>
                            💜 {priorityCount}{' '}
                            {priorityCount === 1 ? 'prioridade' : 'prioridades'}
                          </span>
                        </>
                      )}
                    </span>

                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-medium"
                      style={{ color: palette.textSecondary }}
                    >
                      <Clock className="h-3 w-3" />
                      {lastUpdatedText}
                    </span>
                  </div>

                  {/* Bio aproximada do bloco do nome, estilo citação */}
                  {owner.bio && (
                    <p
                      className="mt-3 border-l-2 pl-3 text-sm leading-relaxed max-w-2xl"
                      style={{
                        borderColor: accent.hex,
                        color: palette.textSecondary,
                      }}
                    >
                      {owner.bio}
                    </p>
                  )}
                </div>
              </div>

              {effectiveIsOwner && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setInfoModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer"
                    style={{
                      backgroundColor: palette.surfaceMutedBg,
                      color: palette.textPrimary,
                      border: `1px solid ${palette.borderColor}`,
                    }}
                  >
                    <UserRound className="h-3.5 w-3.5" />
                    Minha Ficha
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftTheme(owner.theme);
                      setCustomizeOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer"
                    style={{
                      backgroundColor: palette.surfaceMutedBg,
                      color: palette.textPrimary,
                      border: `1px solid ${palette.borderColor}`,
                    }}
                  >
                    <Palette className="h-3.5 w-3.5" />
                    Personalizar
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewAsVisitor(true)}
                    title="Visualizar seu perfil exatamente como seus amigos veem"
                    className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer"
                    style={{
                      backgroundColor: palette.surfaceMutedBg,
                      color: palette.textPrimary,
                      border: `1px solid ${palette.borderColor}`,
                    }}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Ver como visitante
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingItem(null);
                      setItemModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition hover:opacity-95 cursor-pointer"
                    style={{
                      backgroundColor: accent.hex,
                      color: accent.contrastText,
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    Adicionar Desejo
                  </button>
                </div>
              )}
            </div>

            {/* Bento Grid proporcional de preferências e medidas */}
            {(hasSizingBlock ||
              favoriteTags.length > 0 ||
              avoidTags.length > 0 ||
              treatTags.length > 0 ||
              universeTags.length > 0) && (
              <div className="mt-5 space-y-3">
                {(hasSizingBlock || favoriteTags.length > 0 || avoidTags.length > 0) && (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    {hasSizingBlock && (
                      <div
                        className={`${
                          favoriteTags.length > 0 && avoidTags.length > 0
                            ? 'md:col-span-3'
                            : favoriteTags.length > 0 || avoidTags.length > 0
                              ? 'md:col-span-4'
                              : 'md:col-span-12'
                        } flex flex-col ${
                          sizingDetailTags.length === 0 ? 'justify-center' : ''
                        } rounded-2xl px-4 py-3`}
                        style={bentoCardStyle}
                      >
                        {hasBasicSizing && (
                          <div>
                            <span
                              className="block text-[10px] font-bold uppercase tracking-wider mb-2"
                              style={{ color: accent.hex }}
                            >
                              Medidas
                            </span>
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                              {owner.clothingSize && (
                                <div>
                                  <span
                                    className="block text-[10px] uppercase"
                                    style={{ color: palette.textSecondary }}
                                  >
                                    Roupa
                                  </span>
                                  <span className="text-sm font-extrabold">
                                    {owner.clothingSize}
                                  </span>
                                </div>
                              )}
                              {owner.shoeSize && (
                                <div>
                                  <span
                                    className="block text-[10px] uppercase"
                                    style={{ color: palette.textSecondary }}
                                  >
                                    Calçado
                                  </span>
                                  <span className="text-sm font-extrabold">{owner.shoeSize}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {sizingDetailTags.length > 0 && (
                          <div
                            className={hasBasicSizing ? 'mt-3 pt-3 border-t' : ''}
                            style={
                              hasBasicSizing ? { borderColor: palette.borderColor } : undefined
                            }
                          >
                            <span
                              className="block text-[10px] font-bold uppercase tracking-wider mb-2"
                              style={{ color: accent.hex }}
                            >
                              Detalhes adicionais
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {sizingDetailTags.map((tag, idx) => (
                                <span
                                  key={`${tag}-${idx}`}
                                  className="rounded-full px-2.5 py-1 text-xs font-semibold"
                                  style={{
                                    backgroundColor: accent.softHex,
                                    border: `1px solid ${accent.hex}44`,
                                    color: palette.textPrimary,
                                  }}
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {favoriteTags.length > 0 && (
                      <div
                        className={`${
                          hasSizingBlock && avoidTags.length > 0
                            ? 'md:col-span-5'
                            : hasSizingBlock
                              ? 'md:col-span-8'
                              : avoidTags.length > 0
                                ? 'md:col-span-6'
                                : 'md:col-span-12'
                        } rounded-2xl px-4 py-3`}
                        style={bentoCardStyle}
                      >
                        <span
                          className="block text-[10px] font-bold uppercase tracking-wider mb-2"
                          style={{ color: accent.hex }}
                        >
                          Curte
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {favoriteTags.map((tag, idx) => (
                            <span
                              key={`${tag}-${idx}`}
                              className="rounded-full px-2.5 py-1 text-xs font-semibold"
                              style={{
                                backgroundColor: accent.softHex,
                                border: `1px solid ${accent.hex}44`,
                                color: palette.textPrimary,
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {avoidTags.length > 0 && (
                      <div
                        className={`${
                          hasSizingBlock && favoriteTags.length > 0
                            ? 'md:col-span-4'
                            : hasSizingBlock
                              ? 'md:col-span-8'
                              : favoriteTags.length > 0
                                ? 'md:col-span-6'
                                : 'md:col-span-12'
                        } rounded-2xl px-4 py-3`}
                        style={bentoCardStyle}
                      >
                        <span className="block text-[10px] font-bold uppercase tracking-wider mb-2 text-rose-400">
                          Evitar
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {avoidTags.map((tag, idx) => (
                            <span
                              key={`${tag}-${idx}`}
                              className="rounded-full px-2.5 py-1 text-xs font-semibold"
                              style={{
                                backgroundColor: 'rgba(244, 63, 94, 0.14)',
                                border: '1px solid rgba(244, 63, 94, 0.32)',
                                color: palette.textPrimary,
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {(treatTags.length > 0 || universeTags.length > 0) && (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    {treatTags.length > 0 && (
                      <div
                        className={`${
                          universeTags.length > 0 ? 'md:col-span-6' : 'md:col-span-12'
                        } rounded-2xl px-4 py-3`}
                        style={bentoCardStyle}
                      >
                        <span className="block text-[10px] font-bold uppercase tracking-wider mb-2 text-amber-400">
                          Mimos coringas · Não tem erro
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {treatTags.map((tag, idx) => (
                            <span
                              key={`${tag}-${idx}`}
                              className="rounded-full px-2.5 py-1 text-xs font-semibold"
                              style={{
                                backgroundColor: 'rgba(245, 158, 11, 0.14)',
                                border: '1px solid rgba(245, 158, 11, 0.3)',
                                color: palette.textPrimary,
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {universeTags.length > 0 && (
                      <div
                        className={`${
                          treatTags.length > 0 ? 'md:col-span-6' : 'md:col-span-12'
                        } rounded-2xl px-4 py-3`}
                        style={bentoCardStyle}
                      >
                        <span className="block text-[10px] font-bold uppercase tracking-wider mb-2 text-violet-400">
                          Coleções, jogos &amp; universos
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {universeTags.map((tag, idx) => (
                            <span
                              key={`${tag}-${idx}`}
                              className="rounded-full px-2.5 py-1 text-xs font-semibold"
                              style={{
                                backgroundColor: 'rgba(139, 92, 246, 0.15)',
                                border: '1px solid rgba(139, 92, 246, 0.32)',
                                color: palette.textPrimary,
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Barra de abas simétrica + explicação do modo surpresa */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            className="inline-flex rounded-2xl p-1 self-start"
            style={{
              backgroundColor: palette.surfaceMutedBg,
              border: `1px solid ${palette.borderColor}`,
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('vitrine')}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer"
              style={
                activeTab === 'vitrine'
                  ? { backgroundColor: accent.hex, color: accent.contrastText }
                  : { color: palette.textSecondary }
              }
            >
              <Sparkles className="h-3.5 w-3.5" />
              Vitrine ({vitrineItems.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('arquivo')}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer"
              style={
                activeTab === 'arquivo'
                  ? { backgroundColor: accent.hex, color: accent.contrastText }
                  : { color: palette.textSecondary }
              }
            >
              <Archive className="h-3.5 w-3.5" />
              Arquivo · 60 dias ({archivedItems.length})
            </button>
          </div>

          <p className="text-xs" style={{ color: palette.textSecondary }}>
            {effectiveIsOwner
              ? 'Modo Surpresa ativo: você não vê reservas, recados nem compras dos seus amigos.'
              : `Modo Surpresa: reservas, recados e checks ficam invisíveis para ${owner.name}.`}
          </p>
        </div>

        {/* Filtros e ordenação na Vitrine */}
        {activeTab === 'vitrine' && vitrineItems.length > 0 && (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPriorityFilter('todas')}
                className="rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer"
                style={
                  priorityFilter === 'todas'
                    ? {
                        backgroundColor: accent.softHex,
                        color: accent.hex,
                        border: `1px solid ${accent.hex}66`,
                      }
                    : {
                        backgroundColor: palette.surfaceMutedBg,
                        color: palette.textSecondary,
                        border: `1px solid ${palette.borderColor}`,
                      }
                }
              >
                Todos ({vitrineItems.length})
              </button>
              {ITEM_PRIORITIES.map((prio) => {
                const count = vitrineItems.filter((i) => i.priority === prio).length;
                if (count === 0) return null;
                const active = priorityFilter === prio;
                return (
                  <button
                    key={prio}
                    type="button"
                    onClick={() => setPriorityFilter(prio)}
                    className="rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: accent.softHex,
                            color: accent.hex,
                            border: `1px solid ${accent.hex}66`,
                          }
                        : {
                            backgroundColor: palette.surfaceMutedBg,
                            color: palette.textSecondary,
                            border: `1px solid ${palette.borderColor}`,
                          }
                    }
                  >
                    {PRIORITY_META[prio].emoji} {PRIORITY_META[prio].label} ({count})
                  </button>
                );
              })}
            </div>

            <select
              aria-label="Ordenar itens"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="self-start sm:self-auto rounded-xl px-3 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer"
              style={{
                backgroundColor: palette.surfaceMutedBg,
                color: palette.textPrimary,
                border: `1px solid ${palette.borderColor}`,
              }}
            >
              <option value="recentes">Ordenar: Mais recentes</option>
              <option value="prioridade">Ordenar: Prioridade</option>
              <option value="menor_preco">Ordenar: Menor preço</option>
              <option value="maior_preco">Ordenar: Maior preço</option>
            </select>
          </div>
        )}

        {feedback && (
          <div className="mt-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-300">
            {feedback}
          </div>
        )}

        {/* Grade simétrica de itens */}
        {displayedItems.length === 0 ? (
          <div className={`mt-6 ${cardRadiusClass} p-10 text-center`} style={cardSurfaceStyle()}>
            <Gift className="h-10 w-10 mx-auto opacity-50" style={{ color: accent.hex }} />
            <h3 className="mt-3 text-base font-bold">
              {activeTab === 'vitrine'
                ? priorityFilter !== 'todas'
                  ? 'Nenhum item nessa categoria'
                  : effectiveIsOwner
                    ? 'Sua vitrine ainda está vazia'
                    : `${owner.name} ainda não adicionou itens disponíveis`
                : 'Nenhum item esfriando no arquivo'}
            </h3>
            <p className="mt-1 text-xs max-w-md mx-auto" style={{ color: palette.textSecondary }}>
              {activeTab === 'vitrine'
                ? priorityFilter !== 'todas'
                  ? 'Limpe o filtro para ver todos os itens da vitrine.'
                  : effectiveIsOwner
                    ? 'Adicione links de lojas, fotos e observações para seus amigos acertarem em cheio no próximo presente.'
                    : 'Quando novos desejos forem cadastrados, eles aparecerão aqui em ordem.'
                : 'Itens marcados como comprados ficam arquivados aqui por 60 dias antes da limpeza automática.'}
            </p>
            {effectiveIsOwner && activeTab === 'vitrine' && priorityFilter === 'todas' && (
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setItemModalOpen(true);
                }}
                className="mt-5 inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer"
                style={{ backgroundColor: accent.hex, color: accent.contrastText }}
              >
                <Plus className="h-4 w-4" />
                Adicionar primeiro desejo
              </button>
            )}
          </div>
        ) : (
          <div className={`mt-6 grid ${gridDensityClass} gap-5`}>
            {displayedItems.map((item) => {
              const priority = PRIORITY_META[item.priority];
              const buyerName = item.checkedBy
                ? memberNameById.get(item.checkedBy) ?? item.checkedBy
                : null;
              const isBusy = busyItemId === item.id;
              const storeName = getStoreNameFromUrl(item.url);

              return (
                <article
                  key={item.id}
                  className={`group flex flex-col overflow-hidden ${cardRadiusClass} transition-transform duration-200 hover:-translate-y-0.5`}
                  style={cardSurfaceStyle()}
                >
                  <div className="relative">
                    <ItemCardImage
                      title={item.title}
                      imageUrl={item.imageUrl}
                      onZoom={() => setZoomedItem(item)}
                    />
                    <span
                      className="absolute left-3 top-3 rounded-full border border-slate-900/10 px-2.5 py-1 text-[11px] font-bold shadow-sm backdrop-blur-md"
                      style={{
                        backgroundColor: palette.isDark
                          ? 'rgba(15, 23, 42, 0.88)'
                          : 'rgba(255, 255, 255, 0.94)',
                        color: priority.badgeText,
                      }}
                    >
                      {priority.emoji} {priority.label}
                    </span>
                    {item.priceLabel && (
                      <span
                        className="absolute right-3 top-3 rounded-full border border-slate-900/10 px-2.5 py-1 text-[11px] font-bold shadow-sm backdrop-blur-md"
                        style={{
                          backgroundColor: palette.isDark
                            ? 'rgba(15, 23, 42, 0.9)'
                            : 'rgba(255, 255, 255, 0.96)',
                          color: palette.textPrimary,
                        }}
                      >
                        {item.priceLabel}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <h3 className="text-base font-bold leading-snug line-clamp-2 min-h-[2.75rem]">
                      {item.title}
                    </h3>

                    {item.notes && (
                      <p
                        className="mt-1.5 text-xs leading-relaxed line-clamp-2"
                        style={{ color: palette.textSecondary }}
                      >
                        {item.notes}
                      </p>
                    )}

                    {!isOwner && item.purchaseStatus === 'reserved' && (
                      <div
                        className="mt-3 rounded-2xl px-3 py-2 text-[11px] font-semibold flex items-center justify-between gap-2"
                        style={{
                          backgroundColor: 'rgba(245, 158, 11, 0.14)',
                          border: '1px solid rgba(245, 158, 11, 0.35)',
                          color: palette.isDark ? '#fcd34d' : '#92400e',
                        }}
                      >
                        <span className="truncate">
                          ⏳ Reservado por {buyerName}
                        </span>
                        <span className="shrink-0 opacity-85">Ainda na vitrine</span>
                      </div>
                    )}

                    {item.isArchived && (
                      <div
                        className="mt-3 rounded-2xl px-3 py-2 text-[11px] font-semibold flex items-center justify-between gap-2"
                        style={{
                          backgroundColor: palette.surfaceMutedBg,
                          border: `1px solid ${palette.borderColor}`,
                        }}
                      >
                        <span className="truncate">
                          {item.checkedBy === owner.id
                            ? '🎉 Marcado como recebido'
                            : `🎁 Garantido por ${buyerName}`}
                        </span>
                        {item.daysUntilCleanup !== null && (
                          <span className="shrink-0 opacity-80">
                            Limpa em {item.daysUntilCleanup}d
                          </span>
                        )}
                      </div>
                    )}

                    {!isOwner && item.secretNote && (
                      <div
                        className="mt-2.5 rounded-2xl px-3 py-2 text-[11px] leading-relaxed"
                        style={{
                          backgroundColor: accent.softHex,
                          border: `1px solid ${accent.hex}44`,
                        }}
                      >
                        <span className="font-bold flex items-center gap-1 mb-0.5" style={{ color: accent.hex }}>
                          <Lock className="h-3 w-3" />
                          Recado secreto dos amigos:
                        </span>
                        <span style={{ color: palette.textPrimary }}>{item.secretNote}</span>
                      </div>
                    )}

                    <div
                      className="mt-auto pt-3.5 flex flex-col gap-2.5 border-t mt-4"
                      style={{ borderColor: palette.borderColor }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        {item.url ? (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-w-0 truncate inline-flex items-center gap-1 text-xs font-bold hover:underline"
                            style={{ color: accent.hex }}
                          >
                            <span className="truncate">Ver na {storeName}</span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </a>
                        ) : (
                          <span
                            className="text-[11px]"
                            style={{ color: palette.textSecondary }}
                          >
                            Sem link externo
                          </span>
                        )}

                        {!effectiveIsOwner &&
                          (() => {
                            const hasSecret = !previewAsVisitor && Boolean(item.secretNote.trim());
                            const noteCount = hasSecret
                              ? item.secretNote.split(/\n+/).filter((l) => l.trim()).length
                              : 0;
                            return (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  if (previewAsVisitor) {
                                    setFeedback(
                                      'Modo visitante ativo: os recados secretos dos amigos ficam ocultos para você para não estragar a surpresa.',
                                    );
                                    return;
                                  }
                                  setSecretModalItem(item);
                                  setSecretDraft(item.secretNote);
                                }}
                                title="Combinar vaquinha / Recados secretos"
                                className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-bold transition cursor-pointer"
                                style={{
                                  backgroundColor: hasSecret
                                    ? accent.softHex
                                    : palette.surfaceMutedBg,
                                  color: hasSecret ? accent.hex : palette.textPrimary,
                                  border: hasSecret
                                    ? `1px solid ${accent.hex}`
                                    : `1px solid ${palette.borderColor}`,
                                }}
                              >
                                <MessageSquareHeart className="h-3.5 w-3.5 shrink-0" />
                                <span>{hasSecret ? 'Recado' : 'Vaquinha'}</span>
                                {hasSecret && (
                                  <span
                                    className="inline-flex items-center justify-center min-w-[1.1rem] h-4 rounded-full px-1 text-[10px] font-extrabold"
                                    style={{
                                      backgroundColor: accent.hex,
                                      color: accent.contrastText,
                                    }}
                                  >
                                    {noteCount}
                                  </span>
                                )}
                              </button>
                            );
                          })()}
                      </div>

                      {effectiveIsOwner ? (
                        <div className="flex items-center gap-2 w-full">
                          {!item.isArchived && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setEditingItem(item);
                                  setItemModalOpen(true);
                                }}
                                title="Editar desejo"
                                className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer hover:opacity-80"
                                style={{ backgroundColor: palette.surfaceMutedBg }}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Editar
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => runItemAction(item.id, 'owner_received')}
                                className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer"
                                style={{
                                  backgroundColor: accent.softHex,
                                  color: accent.hex,
                                }}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Já ganhei!
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteItem(item)}
                            title="Excluir item da vitrine"
                            aria-label={`Excluir ${item.title}`}
                            className="ml-auto rounded-xl border border-rose-500/25 p-2 text-rose-400 transition cursor-pointer hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2 w-full">
                          {item.purchaseStatus === 'available' && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => runItemAction(item.id, 'friend_reserve')}
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                                style={{
                                  backgroundColor: accent.hex,
                                  color: accent.contrastText,
                                }}
                              >
                                <BookmarkCheck className="h-3.5 w-3.5 shrink-0" />
                                Reservar
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleFriendPurchase(item)}
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                                style={{
                                  backgroundColor: palette.surfaceMutedBg,
                                  color: palette.textPrimary,
                                  border: `1px solid ${palette.borderColor}`,
                                }}
                              >
                                <Check className="h-3.5 w-3.5 shrink-0" />
                                Comprei
                              </button>
                            </>
                          )}

                          {item.purchaseStatus === 'reserved' && !item.isArchived && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleFriendPurchase(item)}
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                                style={{
                                  backgroundColor: accent.hex,
                                  color: accent.contrastText,
                                }}
                              >
                                <Check className="h-3.5 w-3.5 shrink-0" />
                                Comprei
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => runItemAction(item.id, 'friend_uncheck')}
                                title="Liberar reserva"
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer"
                                style={{
                                  backgroundColor: palette.surfaceMutedBg,
                                  border: `1px solid ${palette.borderColor}`,
                                }}
                              >
                                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                                Liberar
                              </button>
                            </>
                          )}

                          {item.isArchived && (
                            <>
                              {!item.revealedToOwner && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => runItemAction(item.id, 'friend_reveal')}
                                  title="Marcar que o presente já foi entregue ao dono"
                                  className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer"
                                  style={{
                                    backgroundColor: palette.surfaceMutedBg,
                                    border: `1px solid ${palette.borderColor}`,
                                  }}
                                >
                                  <Eye className="h-3.5 w-3.5 shrink-0" />
                                  Já entregue
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => runItemAction(item.id, 'friend_uncheck')}
                                title="Desfazer check e voltar à vitrine"
                                className={`${
                                  item.revealedToOwner ? 'col-span-2' : ''
                                } inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer`}
                                style={{
                                  backgroundColor: palette.surfaceMutedBg,
                                  border: `1px solid ${palette.borderColor}`,
                                }}
                              >
                                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                                Desfazer
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal de foto ampliada */}
      {zoomedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomedItem(null)}
        >
          <div
            className="relative w-full max-w-2xl rounded-3xl border border-slate-700 bg-[#12182b] p-4 sm:p-5 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomedItem(null)}
              aria-label="Fechar foto ampliada"
              className="absolute right-3 top-3 rounded-full bg-slate-800/80 p-2 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center justify-center rounded-2xl bg-white p-4 max-h-[68vh] overflow-hidden">
              <img
                src={zoomedItem.imageUrl}
                alt={zoomedItem.title}
                referrerPolicy="no-referrer"
                className="max-h-[60vh] max-w-full object-contain"
              />
            </div>

            <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white">{zoomedItem.title}</h3>
                {zoomedItem.priceLabel && (
                  <p className="text-xs font-semibold text-slate-400">{zoomedItem.priceLabel}</p>
                )}
              </div>
              {zoomedItem.url && (
                <a
                  href={zoomedItem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold self-start"
                  style={{ backgroundColor: accent.hex, color: accent.contrastText }}
                >
                  Abrir na {getStoreNameFromUrl(zoomedItem.url)}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de recado secreto entre os amigos */}
      {secretModalItem && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-slate-700 bg-[#12182b] p-5 sm:p-6 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Lock className="h-4 w-4" style={{ color: accent.hex }} />
                Recado secreto dos amigos
              </h3>
              <button
                type="button"
                onClick={() => setSecretModalItem(null)}
                aria-label="Fechar"
                className="rounded-full p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-3">
              Item: <strong className="text-slate-200">{secretModalItem.title}</strong>. Esse
              recado fica invisível para <strong>{owner.name}</strong> — perfeito para
              combinar vaquinha ou avisar onde comprou.
            </p>

            <form onSubmit={handleSaveSecretNote} className="space-y-3">
              <textarea
                rows={3}
                maxLength={220}
                value={secretDraft}
                onChange={(e) => setSecretDraft(e.target.value)}
                placeholder="Ex: Vou pegar esse na sexta! Se alguém quiser rachar comigo me chama no zap."
                className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 resize-none"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSecretDraft('')}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  Limpar texto
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSecretModalItem(null)}
                    className="rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={busyItemId === secretModalItem.id}
                    className="rounded-xl px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
                    style={{ backgroundColor: accent.hex, color: accent.contrastText }}
                  >
                    Salvar recado
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {itemModalOpen && (
        <ItemModal
          initialItem={editingItem}
          accentHex={accent.hex}
          onClose={() => {
            setItemModalOpen(false);
            setEditingItem(null);
          }}
          onSaved={onRefresh}
        />
      )}

      {infoModalOpen && (
        <PersonalInfoModal
          member={owner}
          accentHex={accent.hex}
          onClose={() => setInfoModalOpen(false)}
          onSaved={onRefresh}
        />
      )}

      {customizeOpen && (
        <CustomizeDrawer
          member={owner}
          draftTheme={draftTheme}
          pasteEnabled={!infoModalOpen && !itemModalOpen}
          onDraftChange={setDraftTheme}
          onClose={() => {
            setDraftTheme(owner.theme);
            setCustomizeOpen(false);
          }}
          onSaved={onRefresh}
        />
      )}
    </div>
  );
}
