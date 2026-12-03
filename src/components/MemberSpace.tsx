'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Archive, Eye, EyeOff, Gift, Plus, Sparkles } from 'lucide-react';
import {
  BACKGROUND_PATTERNS,
  CARD_RADIUS_META,
  FONT_STYLES,
  GRID_DENSITY_META,
  normalizeMemberTheme,
  PALETTES,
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
import { ConfirmDialog } from './ConfirmDialog';
import { CustomizeDrawer } from './CustomizeDrawer';
import { ImageLightbox } from './ImageLightbox';
import { ItemModal } from './ItemModal';
import { PersonalInfoModal } from './PersonalInfoModal';
import { ProfileHeader } from './ProfileHeader';
import { SecretChatModal } from './SecretChatModal';
import { StyledSelect } from './StyledSelect';
import { WishlistCard } from './WishlistCard';

interface MemberSpaceProps {
  owner: PublicMember;
  viewerId: MemberId;
  allMembers: PublicMember[];
  items: PublicWishlistItem[];
  initialChatItemId?: string | null;
  onClearInitialChat?: () => void;
  onRefresh: () => Promise<void>;
}

type SortMode = 'recentes' | 'prioridade' | 'menor_preco' | 'maior_preco';

const PRIORITY_RANK: Record<ItemPriority, number> = {
  sonho: 0,
  quero_muito: 1,
  lembrancinha: 2,
};

const SORT_OPTIONS: Array<{ value: SortMode; label: string }> = [
  { value: 'recentes', label: 'Ordenar: Mais recentes' },
  { value: 'prioridade', label: 'Ordenar: Prioridade' },
  { value: 'menor_preco', label: 'Ordenar: Menor preço' },
  { value: 'maior_preco', label: 'Ordenar: Maior preço' },
];

type PendingConfirmState =
  | { type: 'purchase'; item: PublicWishlistItem }
  | { type: 'received'; item: PublicWishlistItem }
  | { type: 'delete'; item: PublicWishlistItem }
  | null;

export function MemberSpace({
  owner,
  viewerId,
  allMembers,
  items,
  initialChatItemId = null,
  onClearInitialChat,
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
  const [chatItemId, setChatItemId] = useState<string | null>(initialChatItemId);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmState>(null);

  const [draftTheme, setDraftTheme] = useState<MemberTheme>(owner.theme);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (initialChatItemId && !isOwner) {
      setChatItemId(initialChatItemId);
      onClearInitialChat?.();
    }
  }, [initialChatItemId, isOwner, onClearInitialChat]);

  const activeTheme = normalizeMemberTheme(customizeOpen ? draftTheme : owner.theme);
  const palette = PALETTES[activeTheme.palette] ?? PALETTES['noite-astral'];
  const accent = resolveThemeAccent(activeTheme);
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

  const activeChatItem = useMemo(
    () => (chatItemId ? ownerItems.find((i) => i.id === chatItemId) ?? null : null),
    [chatItemId, ownerItems],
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

  const priorityCount = useMemo(
    () =>
      vitrineItems.filter((i) => i.priority === 'sonho' || i.priority === 'quero_muito').length,
    [vitrineItems],
  );

  // Usa apenas a atualização do próprio dono + criação dos itens da vitrine (sem vazar spoilers)
  const lastUpdatedIso = useMemo(() => {
    const timestamps = [owner.updatedAt, ...vitrineItems.map((i) => i.createdAt)]
      .map((iso) => Date.parse(iso))
      .filter((ms) => !Number.isNaN(ms));
    const latestMs =
      timestamps.length > 0 ? Math.max(...timestamps) : Date.parse(owner.updatedAt);
    return new Date(latestMs).toISOString();
  }, [owner.updatedAt, vitrineItems]);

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

  const computedCardSurfaceStyle: React.CSSProperties = (() => {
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
  })();

  const runItemAction = useCallback(
    async (
      itemId: string,
      action:
        | 'friend_reserve'
        | 'friend_check'
        | 'friend_uncheck'
        | 'friend_secret_chat_add'
        | 'friend_secret_chat_delete'
        | 'friend_reveal'
        | 'owner_received'
        | 'owner_restore',
      secretNote?: string,
    ): Promise<boolean> => {
      if (previewAsVisitor && action !== 'owner_received' && action !== 'owner_restore') {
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
    },
    [onRefresh, previewAsVisitor],
  );

  const executePendingConfirm = async () => {
    if (!pendingConfirm) return;
    const current = pendingConfirm;

    if (current.type === 'purchase') {
      const ok = await runItemAction(current.item.id, 'friend_check');
      if (ok) setPendingConfirm(null);
      return;
    }

    if (current.type === 'received') {
      const ok = await runItemAction(current.item.id, 'owner_received');
      if (ok) setPendingConfirm(null);
      return;
    }

    setBusyItemId(current.item.id);
    setFeedback('');
    try {
      const response = await fetch(`/api/items/${current.item.id}`, { method: 'DELETE' });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFeedback(data.error || 'Não foi possível remover o item.');
        return;
      }
      await onRefresh();
      setPendingConfirm(null);
    } catch {
      setFeedback('Erro de conexão ao remover item.');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleCopyProfileLink = async () => {
    const shareUrl = `${window.location.origin}/cantinho/${owner.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      setFeedback(`Link deste cantinho: ${shareUrl}`);
    }
  };

  const handleOpenChat = (item: PublicWishlistItem) => {
    if (previewAsVisitor) {
      setFeedback(
        'Modo visitante ativo: o chat da vaquinha fica oculto para você para não estragar a surpresa.',
      );
      return;
    }
    setChatItemId(item.id);
  };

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

        <ProfileHeader
          owner={owner}
          activeTheme={activeTheme}
          palette={palette}
          accent={accent}
          cardRadiusClass={cardRadiusClass}
          bentoCardStyle={bentoCardStyle}
          cardSurfaceStyle={computedCardSurfaceStyle}
          effectiveIsOwner={effectiveIsOwner}
          customizeOpen={customizeOpen}
          vitrineCount={vitrineItems.length}
          priorityCount={priorityCount}
          lastUpdatedIso={lastUpdatedIso}
          copiedLink={copiedLink}
          onUpdateDraftBannerPos={(nextX, nextY) =>
            setDraftTheme((prev) => ({
              ...normalizeMemberTheme(prev),
              bannerPosX: nextX,
              bannerPosY: nextY,
            }))
          }
          onOpenInfo={() => setInfoModalOpen(true)}
          onOpenCustomize={() => {
            setDraftTheme(owner.theme);
            setCustomizeOpen(true);
          }}
          onPreviewVisitor={() => setPreviewAsVisitor(true)}
          onAddItem={() => {
            setEditingItem(null);
            setItemModalOpen(true);
          }}
          onCopyProfileLink={() => void handleCopyProfileLink()}
        />

        {/* Barra de abas + aviso do Modo Surpresa */}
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
              ? 'Modo Surpresa ativo: você não vê reservas, chat da vaquinha nem compras dos amigos.'
              : `Modo Surpresa: reservas, chat da vaquinha e checks ficam invisíveis para ${owner.name}.`}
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

            <StyledSelect
              ariaLabel="Ordenar itens"
              value={sortMode}
              options={SORT_OPTIONS}
              onChange={(v) => setSortMode(v as SortMode)}
              accentHex={accent.hex}
              surfaceBg={palette.surfaceMutedBg}
              borderColor={palette.borderColor}
              textColor={palette.textPrimary}
              className="self-start sm:self-auto min-w-[195px]"
            />
          </div>
        )}

        {feedback && (
          <div className="mt-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-300">
            {feedback}
          </div>
        )}

        {/* Grade simétrica de itens */}
        {displayedItems.length === 0 ? (
          <div
            className={`mt-6 ${cardRadiusClass} p-10 text-center`}
            style={computedCardSurfaceStyle}
          >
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
            {displayedItems.map((item) => (
              <WishlistCard
                key={item.id}
                item={item}
                owner={owner}
                viewerId={viewerId}
                isOwner={isOwner}
                effectiveIsOwner={effectiveIsOwner}
                previewAsVisitor={previewAsVisitor}
                memberNameById={memberNameById}
                palette={palette}
                accent={accent}
                cardRadiusClass={cardRadiusClass}
                cardSurfaceStyle={computedCardSurfaceStyle}
                isBusy={busyItemId === item.id}
                onZoom={setZoomedItem}
                onOpenChat={handleOpenChat}
                onEdit={(target) => {
                  setEditingItem(target);
                  setItemModalOpen(true);
                }}
                onRequestReceived={(target) =>
                  setPendingConfirm({ type: 'received', item: target })
                }
                onRestoreToVitrine={(target) => void runItemAction(target.id, 'owner_restore')}
                onRequestDelete={(target) => setPendingConfirm({ type: 'delete', item: target })}
                onReserve={(target) => void runItemAction(target.id, 'friend_reserve')}
                onRequestPurchase={(target) => {
                  if (previewAsVisitor) {
                    setFeedback(
                      'Modo visitante ativo: os botões de reserva, vaquinha e compra ficam só de demonstração nesta prévia.',
                    );
                    return;
                  }
                  setPendingConfirm({ type: 'purchase', item: target });
                }}
                onUncheck={(target) => void runItemAction(target.id, 'friend_uncheck')}
                onReveal={(target) => void runItemAction(target.id, 'friend_reveal')}
              />
            ))}
          </div>
        )}
      </div>

      <ImageLightbox item={zoomedItem} accentHex={accent.hex} onClose={() => setZoomedItem(null)} />

      <SecretChatModal
        item={activeChatItem}
        owner={owner}
        viewerId={viewerId}
        allMembers={allMembers}
        accentHex={accent.hex}
        busy={Boolean(activeChatItem && busyItemId === activeChatItem.id)}
        onClose={() => setChatItemId(null)}
        onSendMessage={async (text) => {
          if (!activeChatItem) return false;
          return runItemAction(activeChatItem.id, 'friend_secret_chat_add', text);
        }}
        onDeleteMessage={async (msgId) => {
          if (!activeChatItem) return false;
          return runItemAction(activeChatItem.id, 'friend_secret_chat_delete', msgId);
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingConfirm)}
        accentHex={accent.hex}
        tone={pendingConfirm?.type === 'delete' ? 'danger' : 'accent'}
        busy={Boolean(pendingConfirm && busyItemId === pendingConfirm.item.id)}
        title={
          pendingConfirm?.type === 'delete'
            ? 'Excluir desejo?'
            : pendingConfirm?.type === 'received'
              ? 'Marcar como "Já ganhei!"?'
              : 'Confirmar compra do presente?'
        }
        description={
          pendingConfirm?.type === 'delete'
            ? `Tem certeza que deseja remover "${pendingConfirm.item.title}" da sua vitrine? Esta ação não pode ser desfeita.`
            : pendingConfirm?.type === 'received'
              ? `"${pendingConfirm?.item.title}" irá para o seu Arquivo · 60 dias. Se tiver clicado sem querer, você pode restaurá-lo de volta para a vitrine depois.`
              : `Ao confirmar, "${pendingConfirm?.item.title}" irá para o Arquivo de 60 dias sem que ${owner.name} veja (Modo Surpresa).`
        }
        confirmLabel={
          pendingConfirm?.type === 'delete'
            ? 'Sim, excluir'
            : pendingConfirm?.type === 'received'
              ? 'Sim, já ganhei!'
              : 'Sim, comprei!'
        }
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => void executePendingConfirm()}
      />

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
          pasteEnabled={!infoModalOpen && !itemModalOpen && !zoomedItem && !chatItemId}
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
