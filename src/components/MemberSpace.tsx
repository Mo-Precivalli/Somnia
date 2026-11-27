'use client';

import { useMemo, useState } from 'react';
import {
  Archive,
  Cake,
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
  Gift,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trash2,
  UserRound,
} from 'lucide-react';
import {
  ACCENTS,
  BANNERS,
  formatBirthdayShort,
  getDaysUntilBirthday,
  PALETTES,
  PRIORITY_META,
} from '@/lib/themes';
import type {
  MemberId,
  MemberTheme,
  PublicMember,
  PublicWishlistItem,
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

function ItemCardImage({ title, imageUrl }: { title: string; imageUrl: string }) {
  const [failed, setFailed] = useState(false);

  if (!imageUrl || failed) {
    return (
      <div className="aspect-[4/3] w-full flex flex-col items-center justify-center gap-2 bg-slate-900/20 text-slate-400">
        <ShoppingBag className="h-8 w-8 opacity-55" />
        <span className="text-[11px] font-medium opacity-75">Sem foto do item</span>
      </div>
    );
  }

  return (
    <div className="aspect-[4/3] w-full overflow-hidden flex items-center justify-center bg-white/95 px-4 pb-3 pt-11">
      <img
        src={imageUrl}
        alt={title}
        className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
        onError={() => setFailed(true)}
      />
    </div>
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
  const [activeTab, setActiveTab] = useState<'vitrine' | 'arquivo'>('vitrine');
  const [editingItem, setEditingItem] = useState<PublicWishlistItem | null>(null);
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [draftTheme, setDraftTheme] = useState<MemberTheme>(owner.theme);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string>('');

  const activeTheme = customizeOpen ? draftTheme : owner.theme;
  const palette = PALETTES[activeTheme.palette];
  const accent = ACCENTS[activeTheme.accent];
  const bannerPreset = BANNERS[activeTheme.banner];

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

  const displayedItems = activeTab === 'vitrine' ? vitrineItems : archivedItems;

  const birthdayShort = formatBirthdayShort(owner.birthdayDay, owner.birthdayMonth);
  const daysUntilBirthday = getDaysUntilBirthday(owner.birthdayDay, owner.birthdayMonth);

  const infoChips = [
    owner.clothingSize ? { label: 'Roupa', value: owner.clothingSize } : null,
    owner.shoeSize ? { label: 'Calçado', value: owner.shoeSize } : null,
    owner.favoriteThings ? { label: 'Curte', value: owner.favoriteThings } : null,
    owner.avoidThings ? { label: 'Evitar', value: owner.avoidThings } : null,
  ].filter((chip): chip is { label: string; value: string } => Boolean(chip));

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
    return {
      backgroundColor: palette.isDark ? 'rgba(20, 27, 51, 0.72)' : 'rgba(255, 255, 255, 0.78)',
      backdropFilter: 'blur(12px)',
      border: `1px solid ${palette.borderColor}`,
    };
  };

  const runItemAction = async (
    itemId: string,
    action: 'friend_check' | 'friend_uncheck' | 'friend_reveal' | 'owner_received',
  ) => {
    setBusyItemId(itemId);
    setFeedback('');
    try {
      const response = await fetch(`/api/items/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFeedback(data.error || 'Não foi possível concluir a ação.');
        return;
      }
      await onRefresh();
    } catch {
      setFeedback('Erro de conexão ao atualizar item.');
    } finally {
      setBusyItemId(null);
    }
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

  return (
    <div
      className="min-h-[calc(100vh-64px)] transition-colors duration-300 pb-14"
      style={{ backgroundColor: palette.pageBg, color: palette.textPrimary }}
    >
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        {/* Cabeçalho simétrico do cantinho */}
        <section
          className="overflow-hidden rounded-3xl"
          style={cardSurfaceStyle()}
        >
          <div
            className="h-32 sm:h-44 w-full relative bg-cover bg-center"
            style={
              activeTheme.bannerUrl
                ? { backgroundImage: `url("${activeTheme.bannerUrl}")` }
                : {
                    backgroundImage: bannerPreset.buildBackground(
                      accent.hex,
                      palette.isDark,
                    ),
                    backgroundSize:
                      activeTheme.banner === 'grade-suave'
                        ? '24px 24px, 24px 24px, auto'
                        : 'cover',
                  }
            }
          >
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.38) 100%)',
              }}
            />
          </div>

          <div className="px-5 pb-5 sm:px-7 sm:pb-6">
            <div className="-mt-10 sm:-mt-12 relative flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <MemberAvatar
                  member={{ ...owner, theme: activeTheme }}
                  sizeClass="h-20 w-20 sm:h-24 sm:w-24"
                  textSizeClass="text-3xl sm:text-4xl"
                  ringColor={accent.hex}
                />
                <div className="pt-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                      Cantinho de {owner.name}
                    </h1>
                    {isOwner && (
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

                  {birthdayShort && (
                    <div
                      className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold"
                      style={{ color: palette.textSecondary }}
                    >
                      <Cake className="h-3.5 w-3.5" style={{ color: accent.hex }} />
                      <span>Aniversário: {birthdayShort}</span>
                      {daysUntilBirthday === 0 ? (
                        <span
                          className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                          style={{ backgroundColor: accent.hex, color: accent.contrastText }}
                        >
                          É hoje! 🎉
                        </span>
                      ) : daysUntilBirthday !== null ? (
                        <span>· faltam {daysUntilBirthday} dias</span>
                      ) : null}
                    </div>
                  )}
                </div>
              </div>

              {isOwner && (
                <div className="flex flex-wrap items-center gap-2">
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

            {owner.bio && (
              <p
                className="mt-4 text-sm leading-relaxed max-w-3xl"
                style={{ color: palette.textSecondary }}
              >
                {owner.bio}
              </p>
            )}

            {infoChips.length > 0 && (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {infoChips.map((chip) => (
                  <div
                    key={chip.label}
                    className="rounded-2xl px-3.5 py-2.5"
                    style={{
                      backgroundColor: palette.surfaceMutedBg,
                      border: `1px solid ${palette.borderColor}`,
                    }}
                  >
                    <span
                      className="block text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: accent.hex }}
                    >
                      {chip.label}
                    </span>
                    <span className="mt-0.5 block text-xs font-semibold truncate" title={chip.value}>
                      {chip.value}
                    </span>
                  </div>
                ))}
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
            {isOwner
              ? 'Modo Surpresa ativo: você não vê quando um amigo marca algo para te presentear.'
              : `Modo Surpresa: o que você der "Check" vai para o arquivo de 60 dias sem ${owner.name} saber.`}
          </p>
        </div>

        {feedback && (
          <div className="mt-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-300">
            {feedback}
          </div>
        )}

        {/* Grade simétrica de itens */}
        {displayedItems.length === 0 ? (
          <div
            className="mt-6 rounded-3xl p-10 text-center"
            style={cardSurfaceStyle()}
          >
            <Gift className="h-10 w-10 mx-auto opacity-50" style={{ color: accent.hex }} />
            <h3 className="mt-3 text-base font-bold">
              {activeTab === 'vitrine'
                ? isOwner
                  ? 'Sua vitrine ainda está vazia'
                  : `${owner.name} ainda não adicionou itens disponíveis`
                : 'Nenhum item esfriando no arquivo'}
            </h3>
            <p className="mt-1 text-xs max-w-md mx-auto" style={{ color: palette.textSecondary }}>
              {activeTab === 'vitrine'
                ? isOwner
                  ? 'Adicione links de lojas, fotos e observações para seus amigos acertarem em cheio no próximo presente.'
                  : 'Quando novos desejos forem cadastrados, eles aparecerão aqui em ordem.'
                : 'Itens marcados como comprados ficam arquivados aqui por 60 dias antes da limpeza automática.'}
            </p>
            {isOwner && activeTab === 'vitrine' && (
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
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayedItems.map((item) => {
              const priority = PRIORITY_META[item.priority];
              const buyerName = item.checkedBy
                ? memberNameById.get(item.checkedBy) ?? item.checkedBy
                : null;
              const isBusy = busyItemId === item.id;

              return (
                <article
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-3xl transition-transform duration-200 hover:-translate-y-0.5"
                  style={cardSurfaceStyle()}
                >
                  <div className="relative">
                    <ItemCardImage title={item.title} imageUrl={item.imageUrl} />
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

                    <p
                      className="mt-1.5 text-xs leading-relaxed line-clamp-2 min-h-[2.25rem]"
                      style={{ color: palette.textSecondary }}
                    >
                      {item.notes || 'Sem observações adicionais.'}
                    </p>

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

                    <div
                      className="mt-auto pt-4 flex flex-wrap items-center justify-between gap-2 border-t mt-4"
                      style={{ borderColor: palette.borderColor }}
                    >
                      {item.url ? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
                          style={{ color: accent.hex }}
                        >
                          Ver na loja
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <span
                          className="text-[11px]"
                          style={{ color: palette.textSecondary }}
                        >
                          Sem link externo
                        </span>
                      )}

                      {isOwner ? (
                        <div className="flex items-center gap-1.5">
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
                                className="rounded-xl p-2 transition cursor-pointer hover:opacity-80"
                                style={{ backgroundColor: palette.surfaceMutedBg }}
                              >
                                <Pencil className="h-3.5 w-3.5" />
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
                            title="Remover item"
                            className="rounded-xl p-2 text-rose-400 transition cursor-pointer hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : !item.isArchived ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => runItemAction(item.id, 'friend_check')}
                          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                          style={{
                            backgroundColor: accent.hex,
                            color: accent.contrastText,
                          }}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Dar Check (Comprei)
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          {!item.revealedToOwner && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => runItemAction(item.id, 'friend_reveal')}
                              title="Marcar que o presente já foi entregue ao dono"
                              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                              style={{ backgroundColor: palette.surfaceMutedBg }}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Já entregue
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => runItemAction(item.id, 'friend_uncheck')}
                            title="Desfazer check e voltar à vitrine"
                            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                            style={{ backgroundColor: palette.surfaceMutedBg }}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Desfazer
                          </button>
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
