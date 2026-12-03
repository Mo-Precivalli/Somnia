'use client';

import { useMemo } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  Cake,
  Check,
  Gift,
  Link2,
  Lock,
  MessageSquareHeart,
  Sparkles,
} from 'lucide-react';
import {
  BACKGROUND_PATTERNS,
  CARD_RADIUS_META,
  FONT_STYLES,
  formatBirthdayShort,
  formatChatTime,
  formatRelativeUpdatedAt,
  getDaysUntilBirthday,
  getMemberPreposition,
  normalizeMemberTheme,
  PALETTES,
  parseSecretChat,
  resolveThemeAccent,
} from '@/lib/themes';
import type { MemberId, PublicMember, PublicWishlistItem } from '@/lib/types';
import { MemberAvatar } from './MemberAvatar';

interface GroupOverviewProps {
  currentViewer: PublicMember;
  members: PublicMember[];
  items: PublicWishlistItem[];
  storageMode: 'supabase' | 'local';
  copiedMyLink: boolean;
  onOpenMember: (memberId: MemberId) => void;
  onOpenChat: (ownerId: MemberId, itemId: string) => void;
  onCopyMyLink: () => void;
}

export function GroupOverview({
  currentViewer,
  members,
  items,
  storageMode,
  copiedMyLink,
  onOpenMember,
  onOpenChat,
  onCopyMyLink,
}: GroupOverviewProps) {
  const viewerTheme = normalizeMemberTheme(currentViewer.theme);
  const viewerPalette = PALETTES[viewerTheme.palette] ?? PALETTES['noite-astral'];
  const viewerAccent = resolveThemeAccent(viewerTheme);
  const viewerBgPattern = BACKGROUND_PATTERNS[viewerTheme.backgroundPattern].buildStyle(
    viewerAccent.hex,
    viewerPalette.isDark,
  );
  const viewerFont = FONT_STYLES[viewerTheme.font];
  const viewerRadius = CARD_RADIUS_META[viewerTheme.cardRadius].className;

  const memberById = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members],
  );

  const upcomingBirthdays = useMemo(() => {
    return members
      .map((member) => ({
        member,
        days: getDaysUntilBirthday(member.birthdayDay, member.birthdayMonth),
        short: formatBirthdayShort(member.birthdayDay, member.birthdayMonth),
      }))
      .filter((entry) => entry.days !== null)
      .sort((a, b) => (a.days ?? 999) - (b.days ?? 999));
  }, [members]);

  // Suas reservas e compras em andamento (nunca inclui itens do próprio cantinho)
  const myCommitments = useMemo(() => {
    return items
      .filter(
        (item) =>
          item.ownerId !== currentViewer.id &&
          item.checkedBy === currentViewer.id &&
          (item.purchaseStatus === 'reserved' || item.purchaseStatus === 'purchased'),
      )
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  }, [currentViewer.id, items]);

  // Vaquinhas e chats secretos ativos nos cantinhos dos amigos (nunca do próprio usuário)
  const activeVaquinhas = useMemo(() => {
    return items
      .filter((item) => item.ownerId !== currentViewer.id)
      .map((item) => {
        const messages = parseSecretChat(item.secretNote);
        if (messages.length === 0) return null;
        const latest = messages[messages.length - 1];
        const sortMs =
          (latest.createdAt ? Date.parse(latest.createdAt) : NaN) || Date.parse(item.updatedAt);
        return {
          item,
          messages,
          latest,
          sortMs: Number.isNaN(sortMs) ? 0 : sortMs,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
      .sort((a, b) => b.sortMs - a.sortMs);
  }, [currentViewer.id, items]);

  const viewerCardStyle: React.CSSProperties = {
    backgroundColor: viewerPalette.isDark ? 'rgba(18, 24, 43, 0.86)' : viewerPalette.surfaceBg,
    border: `1px solid ${viewerPalette.borderColor}`,
    color: viewerPalette.textPrimary,
    boxShadow: viewerPalette.isDark
      ? `0 18px 40px -24px ${viewerAccent.hex}55`
      : '0 10px 26px -14px rgba(15, 23, 42, 0.16)',
  };

  return (
    <div
      className="min-h-[calc(100vh-64px)] transition-colors duration-300"
      style={{
        backgroundColor: viewerPalette.pageBg,
        color: viewerPalette.textPrimary,
        fontFamily: viewerFont.fontFamily,
        ...viewerBgPattern,
      }}
    >
      <main className="mx-auto max-w-6xl px-4 py-7 pb-24 md:pb-12 sm:px-6">
        <section className={`${viewerRadius} p-6 sm:p-8`} style={viewerCardStyle}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold"
                style={{
                  backgroundColor: viewerAccent.softHex,
                  border: `1px solid ${viewerAccent.hex}55`,
                  color: viewerAccent.hex,
                }}
              >
                <Sparkles className="h-3 w-3" />
                Olá, {currentViewer.name}!
              </span>
              <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight">
                Mural dos Sonhos do Grupo
              </h1>
              <p
                className="mt-1.5 text-sm max-w-2xl"
                style={{ color: viewerPalette.textSecondary }}
              >
                Entre no seu cantinho para organizar desejos e personalizar seu tema, ou visite os
                amigos para reservar, conversar nas vaquinhas e garantir presentes sem estragar a
                surpresa.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onCopyMyLink}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl px-4 py-3 text-xs font-bold transition cursor-pointer"
                style={{
                  backgroundColor: copiedMyLink
                    ? viewerAccent.softHex
                    : viewerPalette.surfaceMutedBg,
                  color: copiedMyLink ? viewerAccent.hex : viewerPalette.textPrimary,
                  border: `1px solid ${copiedMyLink ? viewerAccent.hex : viewerPalette.borderColor}`,
                }}
              >
                {copiedMyLink ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                {copiedMyLink ? 'Link copiado!' : 'Link do meu perfil'}
              </button>

              <button
                type="button"
                onClick={() => onOpenMember(currentViewer.id)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold shadow-lg transition hover:opacity-95 cursor-pointer"
                style={{
                  backgroundColor: viewerAccent.hex,
                  color: viewerAccent.contrastText,
                }}
              >
                Ir para meu cantinho
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {upcomingBirthdays.length > 0 && (
            <div
              className="mt-6 pt-5 border-t"
              style={{ borderColor: viewerPalette.borderColor }}
            >
              <p
                className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 mb-3"
                style={{ color: viewerPalette.textSecondary }}
              >
                <Cake className="h-3.5 w-3.5 text-amber-400" />
                Próximos aniversários
              </p>
              <div className="flex flex-wrap gap-2">
                {upcomingBirthdays.map(({ member, days, short }) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => onOpenMember(member.id)}
                    className="inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-semibold cursor-pointer transition hover:opacity-90"
                    style={{
                      backgroundColor: viewerPalette.surfaceMutedBg,
                      border: `1px solid ${viewerPalette.borderColor}`,
                      color: viewerPalette.textPrimary,
                    }}
                  >
                    <span>{member.avatarEmoji}</span>
                    <span>{member.name}</span>
                    <span style={{ color: viewerPalette.textSecondary }}>· {short}</span>
                    <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-400">
                      {days === 0 ? 'Hoje!' : `${days}d`}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Painel secreto exclusivo para quem está logado */}
        <section className="mt-7">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <h2
              className="text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-2"
              style={{ color: viewerPalette.textSecondary }}
            >
              <Lock className="h-3.5 w-3.5" style={{ color: viewerAccent.hex }} />
              Seu painel secreto dos amigos
            </h2>
            <span className="text-[11px]" style={{ color: viewerPalette.textSecondary }}>
              Seus próprios desejos nunca aparecem aqui
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Suas reservas e compras */}
            <div className={`${viewerRadius} p-5`} style={viewerCardStyle}>
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <h3 className="text-sm font-extrabold flex items-center gap-2">
                  <BookmarkCheck className="h-4 w-4" style={{ color: viewerAccent.hex }} />
                  O que você reservou ou comprou
                </h3>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: viewerAccent.softHex,
                    color: viewerAccent.hex,
                  }}
                >
                  {myCommitments.length}
                </span>
              </div>

              {myCommitments.length === 0 ? (
                <div
                  className="rounded-2xl p-5 text-center text-xs"
                  style={{
                    backgroundColor: viewerPalette.surfaceMutedBg,
                    color: viewerPalette.textSecondary,
                  }}
                >
                  Você ainda não reservou nem marcou nenhum presente. Quando escolher algo no
                  cantinho de um amigo, ele fica listado aqui para você lembrar!
                </div>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {myCommitments.map((item) => {
                    const targetOwner = memberById.get(item.ownerId);
                    const isPurchased = item.purchaseStatus === 'purchased';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onOpenMember(item.ownerId)}
                        className="w-full flex items-center justify-between gap-3 rounded-2xl p-3 text-left transition hover:opacity-90 cursor-pointer"
                        style={{
                          backgroundColor: viewerPalette.surfaceMutedBg,
                          border: `1px solid ${viewerPalette.borderColor}`,
                        }}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold truncate">{item.title}</span>
                            {item.priceLabel && (
                              <span
                                className="shrink-0 text-[11px] font-semibold"
                                style={{ color: viewerPalette.textSecondary }}
                              >
                                · {item.priceLabel}
                              </span>
                            )}
                          </div>
                          <p
                            className="mt-0.5 text-[11px] truncate"
                            style={{ color: viewerPalette.textSecondary }}
                          >
                            Para {targetOwner?.avatarEmoji} <strong>{targetOwner?.name}</strong>
                          </p>
                        </div>

                        <span
                          className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold"
                          style={
                            isPurchased
                              ? {
                                  backgroundColor: 'rgba(16, 185, 129, 0.16)',
                                  color: '#10b981',
                                }
                              : {
                                  backgroundColor: 'rgba(245, 158, 11, 0.16)',
                                  color: viewerPalette.isDark ? '#fcd34d' : '#b45309',
                                }
                          }
                        >
                          {isPurchased ? '✓ Comprado' : '⏳ Reservado'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Vaquinhas e chats secretos rolando */}
            <div className={`${viewerRadius} p-5`} style={viewerCardStyle}>
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <h3 className="text-sm font-extrabold flex items-center gap-2">
                  <MessageSquareHeart className="h-4 w-4" style={{ color: viewerAccent.hex }} />
                  Vaquinhas e mensagens rolando
                </h3>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: viewerAccent.softHex,
                    color: viewerAccent.hex,
                  }}
                >
                  {activeVaquinhas.length}
                </span>
              </div>

              {activeVaquinhas.length === 0 ? (
                <div
                  className="rounded-2xl p-5 text-center text-xs"
                  style={{
                    backgroundColor: viewerPalette.surfaceMutedBg,
                    color: viewerPalette.textSecondary,
                  }}
                >
                  Nenhuma vaquinha aberta no momento. Clique em <strong>Vaquinha</strong> em
                  qualquer item dos seus amigos para combinar presentes em conjunto!
                </div>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {activeVaquinhas.map(({ item, messages, latest }) => {
                    const targetOwner = memberById.get(item.ownerId);
                    const author = latest.authorId ? memberById.get(latest.authorId) : null;
                    const authorLabel =
                      latest.authorId === currentViewer.id
                        ? 'Você'
                        : author?.name ?? 'Grupo';
                    const timeStr = formatChatTime(latest.createdAt);

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onOpenChat(item.ownerId, item.id)}
                        className="w-full rounded-2xl p-3 text-left transition hover:opacity-90 cursor-pointer"
                        style={{
                          backgroundColor: viewerPalette.surfaceMutedBg,
                          border: `1px solid ${viewerAccent.hex}44`,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold truncate">
                            {targetOwner?.avatarEmoji} Cantinho {getMemberPreposition(item.ownerId)}{' '}
                            {targetOwner?.name}: {item.title}
                          </span>
                          <span
                            className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                            style={{
                              backgroundColor: viewerAccent.hex,
                              color: viewerAccent.contrastText,
                            }}
                          >
                            {messages.length} {messages.length === 1 ? 'msg' : 'msgs'}
                          </span>
                        </div>
                        <p
                          className="mt-1 text-[11px] truncate"
                          style={{ color: viewerPalette.textSecondary }}
                        >
                          <strong style={{ color: viewerAccent.hex }}>{authorLabel}:</strong>{' '}
                          {latest.text}
                          {timeStr ? ` · ${timeStr}` : ''}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="mt-8">
          <h2
            className="text-sm font-bold uppercase tracking-wider mb-4"
            style={{ color: viewerPalette.textSecondary }}
          >
            Os 5 Cantinhos
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {members.map((member) => {
              const palette = PALETTES[member.theme.palette] ?? PALETTES['noite-astral'];
              const accent = resolveThemeAccent(member.theme);
              const memberItems = items.filter((i) => i.ownerId === member.id);
              const activeCount = memberItems.filter((i) => !i.isArchived).length;
              const archivedCount = memberItems.filter((i) => i.isArchived).length;
              const isMe = member.id === currentViewer.id;
              const birthdayShort = formatBirthdayShort(
                member.birthdayDay,
                member.birthdayMonth,
              );
              const daysLeft = getDaysUntilBirthday(member.birthdayDay, member.birthdayMonth);
              const updatedText = formatRelativeUpdatedAt(member.updatedAt);

              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => onOpenMember(member.id)}
                  className="group text-left rounded-3xl p-5 transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between cursor-pointer"
                  style={{
                    backgroundColor: palette.surfaceBg,
                    color: palette.textPrimary,
                    border: `1px solid ${accent.hex}55`,
                  }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <MemberAvatar
                          member={member}
                          sizeClass="h-14 w-14"
                          textSizeClass="text-2xl"
                          ringColor={accent.hex}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-extrabold">{member.name}</h3>
                            {isMe && (
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                                style={{
                                  backgroundColor: accent.softHex,
                                  color: accent.hex,
                                }}
                              >
                                Você
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                            <span style={{ color: palette.textSecondary }}>
                              {birthdayShort ? `🎂 ${birthdayShort}` : 'Sem aniversário'}
                            </span>
                            {daysLeft !== null && (
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                                style={{
                                  backgroundColor: accent.softHex,
                                  color: accent.hex,
                                  border: `1px solid ${accent.hex}55`,
                                }}
                              >
                                {daysLeft === 0 ? '🎉 É hoje!' : `🎉 ${daysLeft}d`}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span
                        className="rounded-xl p-2 transition-transform group-hover:translate-x-0.5"
                        style={{
                          backgroundColor: accent.softHex,
                          color: accent.hex,
                        }}
                      >
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </div>

                    <p
                      className="mt-4 text-xs leading-relaxed line-clamp-2 min-h-[2.25rem]"
                      style={{ color: palette.textSecondary }}
                    >
                      {member.bio || 'Cantinho pessoal pronto para novos desejos.'}
                    </p>
                  </div>

                  <div
                    className="mt-4 pt-3.5 border-t flex items-center justify-between gap-2 text-xs font-semibold"
                    style={{ borderColor: palette.borderColor }}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Gift className="h-3.5 w-3.5" style={{ color: accent.hex }} />
                      {activeCount} {activeCount === 1 ? 'desejo' : 'desejos'}
                    </span>
                    <span
                      className="text-[11px] font-medium truncate"
                      style={{ color: palette.textSecondary }}
                    >
                      {!isMe && archivedCount > 0
                        ? `${archivedCount} garantido${archivedCount > 1 ? 's' : ''} · `
                        : ''}
                      {updatedText}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <footer
          className="mt-10 text-center text-xs"
          style={{ color: viewerPalette.textSecondary }}
        >
          Modo de armazenamento:{' '}
          {storageMode === 'supabase' ? 'Nuvem (Supabase)' : 'Local (.data/somnia-db.json)'} ·
          Limpeza automática do arquivo após 60 dias.
        </footer>
      </main>
    </div>
  );
}
