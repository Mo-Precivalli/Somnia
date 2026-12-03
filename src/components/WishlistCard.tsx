'use client';

import { useEffect, useState } from 'react';
import {
  BookmarkCheck,
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
  Lock,
  MessageSquareHeart,
  Pencil,
  RotateCcw,
  ShoppingBag,
  Trash2,
  ZoomIn,
} from 'lucide-react';
import {
  getStoreNameFromUrl,
  parseSecretChat,
  PRIORITY_META,
  resolveThemeAccent,
  type PaletteTokens,
} from '@/lib/themes';
import type { MemberId, PublicMember, PublicWishlistItem } from '@/lib/types';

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

interface WishlistCardProps {
  item: PublicWishlistItem;
  owner: PublicMember;
  viewerId: MemberId;
  isOwner: boolean;
  effectiveIsOwner: boolean;
  previewAsVisitor: boolean;
  memberNameById: Map<MemberId, string>;
  palette: PaletteTokens;
  accent: ReturnType<typeof resolveThemeAccent>;
  cardRadiusClass: string;
  cardSurfaceStyle: React.CSSProperties;
  isBusy: boolean;
  onZoom: (item: PublicWishlistItem) => void;
  onOpenChat: (item: PublicWishlistItem) => void;
  onEdit: (item: PublicWishlistItem) => void;
  onRequestReceived: (item: PublicWishlistItem) => void;
  onRestoreToVitrine: (item: PublicWishlistItem) => void;
  onRequestDelete: (item: PublicWishlistItem) => void;
  onReserve: (item: PublicWishlistItem) => void;
  onRequestPurchase: (item: PublicWishlistItem) => void;
  onUncheck: (item: PublicWishlistItem) => void;
  onReveal: (item: PublicWishlistItem) => void;
}

export function WishlistCard({
  item,
  owner,
  viewerId,
  isOwner,
  effectiveIsOwner,
  previewAsVisitor,
  memberNameById,
  palette,
  accent,
  cardRadiusClass,
  cardSurfaceStyle,
  isBusy,
  onZoom,
  onOpenChat,
  onEdit,
  onRequestReceived,
  onRestoreToVitrine,
  onRequestDelete,
  onReserve,
  onRequestPurchase,
  onUncheck,
  onReveal,
}: WishlistCardProps) {
  const priority = PRIORITY_META[item.priority];
  const buyerName = item.checkedBy ? memberNameById.get(item.checkedBy) ?? item.checkedBy : null;
  const isReservedByMe = item.checkedBy === viewerId;
  const isReservedByOther = Boolean(item.checkedBy) && item.checkedBy !== viewerId;
  const storeName = getStoreNameFromUrl(item.url);

  const chatMessages = !isOwner ? parseSecretChat(item.secretNote) : [];
  const chatCount = chatMessages.length;
  const latestMsg = chatCount > 0 ? chatMessages[chatCount - 1] : null;
  const latestAuthor =
    latestMsg?.authorId === viewerId
      ? 'Você'
      : latestMsg?.authorId
        ? memberNameById.get(latestMsg.authorId) ?? latestMsg.authorId
        : 'Grupo';

  return (
    <article
      className={`group flex flex-col overflow-hidden ${cardRadiusClass} transition-transform duration-200 hover:-translate-y-0.5`}
      style={cardSurfaceStyle}
    >
      <div className="relative">
        <ItemCardImage
          title={item.title}
          imageUrl={item.imageUrl}
          onZoom={() => onZoom(item)}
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
              backgroundColor: isReservedByOther
                ? 'rgba(245, 158, 11, 0.16)'
                : accent.softHex,
              border: `1px solid ${
                isReservedByOther ? 'rgba(245, 158, 11, 0.42)' : `${accent.hex}66`
              }`,
              color: isReservedByOther
                ? palette.isDark
                  ? '#fcd34d'
                  : '#92400e'
                : accent.hex,
            }}
          >
            <span className="truncate">
              {isReservedByMe
                ? '⏳ Reservado por você'
                : `🔒 Reservado por ${buyerName}`}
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
                : item.checkedBy === viewerId
                  ? '🎁 Garantido por você'
                  : `🔒 Garantido por ${buyerName}`}
            </span>
            {item.daysUntilCleanup !== null && (
              <span className="shrink-0 opacity-80">Limpa em {item.daysUntilCleanup}d</span>
            )}
          </div>
        )}

        {!isOwner && latestMsg && (
          <button
            type="button"
            onClick={() => onOpenChat(item)}
            className="mt-2.5 w-full text-left rounded-2xl px-3 py-2 text-[11px] leading-relaxed transition hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: accent.softHex,
              border: `1px solid ${accent.hex}44`,
            }}
          >
            <span className="font-bold flex items-center justify-between gap-1 mb-0.5" style={{ color: accent.hex }}>
              <span className="inline-flex items-center gap-1">
                <Lock className="h-3 w-3" />
                Vaquinha ({chatCount} {chatCount === 1 ? 'msg' : 'msgs'})
              </span>
              <span className="text-[10px] underline">Abrir chat</span>
            </span>
            <span className="block truncate" style={{ color: palette.textPrimary }}>
              <strong>{latestAuthor}:</strong> {latestMsg.text}
            </span>
          </button>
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
              <span className="text-[11px]" style={{ color: palette.textSecondary }}>
                Sem link externo
              </span>
            )}

            {!effectiveIsOwner && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onOpenChat(item)}
                title="Combinar vaquinha / Chat secreto"
                className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-bold transition cursor-pointer"
                style={{
                  backgroundColor: !previewAsVisitor && chatCount > 0
                    ? accent.softHex
                    : palette.surfaceMutedBg,
                  color: !previewAsVisitor && chatCount > 0 ? accent.hex : palette.textPrimary,
                  border: !previewAsVisitor && chatCount > 0
                    ? `1px solid ${accent.hex}`
                    : `1px solid ${palette.borderColor}`,
                }}
              >
                <MessageSquareHeart className="h-3.5 w-3.5 shrink-0" />
                <span>{!previewAsVisitor && chatCount > 0 ? 'Chat' : 'Vaquinha'}</span>
                {!previewAsVisitor && chatCount > 0 && (
                  <span
                    className="inline-flex items-center justify-center min-w-[1.1rem] h-4 rounded-full px-1 text-[10px] font-extrabold"
                    style={{
                      backgroundColor: accent.hex,
                      color: accent.contrastText,
                    }}
                  >
                    {chatCount}
                  </span>
                )}
              </button>
            )}
          </div>

          {effectiveIsOwner ? (
            <div className="flex items-center gap-2 w-full">
              {!item.isArchived ? (
                <>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onEdit(item)}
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
                    onClick={() => onRequestReceived(item)}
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
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onRestoreToVitrine(item)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer hover:opacity-90"
                  style={{
                    backgroundColor: accent.softHex,
                    color: accent.hex,
                    border: `1px solid ${accent.hex}55`,
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Voltar à vitrine
                </button>
              )}
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onRequestDelete(item)}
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
                    onClick={() => onReserve(item)}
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
                    onClick={() => onRequestPurchase(item)}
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
                  {isReservedByOther ? (
                    <>
                      <span
                        title={`Reservado por ${buyerName} — apenas ${buyerName} pode liberar ou concluir`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-semibold opacity-80 select-none cursor-not-allowed"
                        style={{
                          backgroundColor: palette.surfaceMutedBg,
                          border: `1px solid ${palette.borderColor}`,
                          color: palette.textSecondary,
                        }}
                      >
                        <Lock className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">De {buyerName}</span>
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onOpenChat(item)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer"
                        style={{
                          backgroundColor: accent.softHex,
                          color: accent.hex,
                          border: `1px solid ${accent.hex}66`,
                        }}
                      >
                        <MessageSquareHeart className="h-3.5 w-3.5 shrink-0" />
                        Combinar
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onRequestPurchase(item)}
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
                        onClick={() => onUncheck(item)}
                        title="Liberar sua reserva"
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
                </>
              )}

              {item.isArchived && (
                <>
                  {isReservedByOther ? (
                    <span
                      title={`Garantido por ${buyerName}`}
                      className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold opacity-80 select-none cursor-not-allowed"
                      style={{
                        backgroundColor: palette.surfaceMutedBg,
                        border: `1px solid ${palette.borderColor}`,
                        color: palette.textSecondary,
                      }}
                    >
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                      Garantido por {buyerName}
                    </span>
                  ) : (
                    <>
                      {!item.revealedToOwner && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onReveal(item)}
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
                        onClick={() => onUncheck(item)}
                        title="Desfazer compra e voltar à vitrine"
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
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
