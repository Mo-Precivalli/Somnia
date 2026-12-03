'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Cake, Check, Clock, Eye, Link2, Palette, Plus, UserRound } from 'lucide-react';
import {
  BANNERS,
  formatBirthdayShort,
  formatRelativeUpdatedAt,
  getDaysUntilBirthday,
  getMemberPreposition,
  normalizeMemberTheme,
  parseCommaTags,
  resolveThemeAccent,
  type PaletteTokens,
} from '@/lib/themes';
import type { MemberTheme, PublicMember } from '@/lib/types';
import { MemberAvatar } from './MemberAvatar';

interface ProfileHeaderProps {
  owner: PublicMember;
  activeTheme: Required<MemberTheme>;
  palette: PaletteTokens;
  accent: ReturnType<typeof resolveThemeAccent>;
  cardRadiusClass: string;
  bentoCardStyle: React.CSSProperties;
  cardSurfaceStyle: React.CSSProperties;
  effectiveIsOwner: boolean;
  customizeOpen: boolean;
  vitrineCount: number;
  priorityCount: number;
  lastUpdatedIso: string;
  copiedLink: boolean;
  onUpdateDraftBannerPos: (nextX: number, nextY: number) => void;
  onOpenInfo: () => void;
  onOpenCustomize: () => void;
  onPreviewVisitor: () => void;
  onAddItem: () => void;
  onCopyProfileLink: () => void;
}

export function ProfileHeader({
  owner,
  activeTheme,
  palette,
  accent,
  cardRadiusClass,
  bentoCardStyle,
  cardSurfaceStyle,
  effectiveIsOwner,
  customizeOpen,
  vitrineCount,
  priorityCount,
  lastUpdatedIso,
  copiedLink,
  onUpdateDraftBannerPos,
  onOpenInfo,
  onOpenCustomize,
  onPreviewVisitor,
  onAddItem,
  onCopyProfileLink,
}: ProfileHeaderProps) {
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  useEffect(() => {
    setBannerImgFailed(false);
  }, [activeTheme.bannerUrl]);

  const hasWorkingBannerImage = Boolean(activeTheme.bannerUrl) && !bannerImgFailed;
  const bannerPreset = BANNERS[activeTheme.banner];
  const birthdayShort = formatBirthdayShort(owner.birthdayDay, owner.birthdayMonth);
  const daysUntilBirthday = getDaysUntilBirthday(owner.birthdayDay, owner.birthdayMonth);
  const lastUpdatedText = formatRelativeUpdatedAt(lastUpdatedIso);

  const sizingDetailTags = useMemo(
    () => parseCommaTags(owner.sizingDetails),
    [owner.sizingDetails],
  );
  const hasBasicSizing = Boolean(owner.clothingSize || owner.shoeSize);
  const hasSizingBlock = hasBasicSizing || sizingDetailTags.length > 0;
  const favoriteTags = useMemo(() => parseCommaTags(owner.favoriteThings), [owner.favoriteThings]);
  const avoidTags = useMemo(() => parseCommaTags(owner.avoidThings), [owner.avoidThings]);
  const treatTags = useMemo(() => parseCommaTags(owner.quickTreats), [owner.quickTreats]);
  const universeTags = useMemo(
    () => parseCommaTags(owner.favoriteUniverses),
    [owner.favoriteUniverses],
  );

  const bannerDragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  return (
    <section className={`overflow-hidden ${cardRadiusClass}`} style={cardSurfaceStyle}>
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
          onUpdateDraftBannerPos(nextX, nextY);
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
                backgroundImage: bannerPreset.buildBackground(accent.hex, palette.isDark),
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
            background: 'linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.38) 100%)',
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
              member={{ ...owner, theme: normalizeMemberTheme(activeTheme) }}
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
                    ✨ {vitrineCount} {vitrineCount === 1 ? 'desejo' : 'desejos'}
                  </span>
                  {priorityCount > 0 && (
                    <>
                      <span style={{ color: palette.textSecondary }}>·</span>
                      <span>
                        💜 {priorityCount} {priorityCount === 1 ? 'prioridade' : 'prioridades'}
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

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onCopyProfileLink}
              title={`Copiar link direto do Cantinho ${getMemberPreposition(owner.id)} ${owner.name}`}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer"
              style={{
                backgroundColor: copiedLink ? accent.softHex : palette.surfaceMutedBg,
                color: copiedLink ? accent.hex : palette.textPrimary,
                border: `1px solid ${copiedLink ? accent.hex : palette.borderColor}`,
              }}
            >
              {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
              {copiedLink ? 'Link copiado!' : 'Copiar link'}
            </button>

            {effectiveIsOwner && (
              <>
                <button
                  type="button"
                  onClick={onOpenInfo}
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
                  onClick={onOpenCustomize}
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
                  onClick={onPreviewVisitor}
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
                  onClick={onAddItem}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition hover:opacity-95 cursor-pointer"
                  style={{
                    backgroundColor: accent.hex,
                    color: accent.contrastText,
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Adicionar Desejo
                </button>
              </>
            )}
          </div>
        </div>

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
                              <span className="text-sm font-extrabold">{owner.clothingSize}</span>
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
                        style={hasBasicSizing ? { borderColor: palette.borderColor } : undefined}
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
  );
}
