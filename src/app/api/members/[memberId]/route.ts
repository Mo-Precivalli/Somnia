import { NextResponse } from 'next/server';
import {
  isMemberId,
  sanitizeHttpOrDataUrl,
  sanitizeText,
  sanitizeTheme,
  toPublicMember,
} from '@/lib/domain';
import { getCurrentViewerId } from '@/lib/session';
import { deleteUnusedStorageImage, getMemberById, saveMember } from '@/lib/store';
import type { MemberTheme } from '@/lib/types';

function parseNullableInt(value: unknown, min: number, max: number): number | null {
  if (value === null || value === '' || value === undefined) return null;
  const num = Number(value);
  if (!Number.isInteger(num) || num < min || num > max) return null;
  return num;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ memberId: string }> },
) {
  try {
    const { memberId } = await context.params;
    if (!isMemberId(memberId)) {
      return NextResponse.json({ error: 'Integrante inválido.' }, { status: 400 });
    }

    const viewerId = await getCurrentViewerId();
    if (!viewerId || viewerId !== memberId) {
      return NextResponse.json(
        { error: 'Você só pode editar e personalizar o seu próprio cantinho.' },
        { status: 403 },
      );
    }

    const existing = await getMemberById(memberId);
    if (!existing) {
      return NextResponse.json({ error: 'Perfil não encontrado.' }, { status: 404 });
    }

    const body = (await request.json()) as {
      name?: unknown;
      birthdayDay?: unknown;
      birthdayMonth?: unknown;
      bio?: unknown;
      avatarUrl?: unknown;
      avatarEmoji?: unknown;
      clothingSize?: unknown;
      shoeSize?: unknown;
      sizingDetails?: unknown;
      favoriteThings?: unknown;
      avoidThings?: unknown;
      quickTreats?: unknown;
      favoriteUniverses?: unknown;
      theme?: Partial<MemberTheme>;
    };

    const nextDay =
      body.birthdayDay !== undefined
        ? parseNullableInt(body.birthdayDay, 1, 31)
        : existing.birthdayDay;
    const nextMonth =
      body.birthdayMonth !== undefined
        ? parseNullableInt(body.birthdayMonth, 1, 12)
        : existing.birthdayMonth;

    const cleanName =
      body.name !== undefined ? sanitizeText(body.name, 28) || existing.name : existing.name;

    const updated = await saveMember({
      ...existing,
      name: cleanName,
      birthdayDay: nextDay && nextMonth ? nextDay : null,
      birthdayMonth: nextDay && nextMonth ? nextMonth : null,
      bio: body.bio !== undefined ? sanitizeText(body.bio, 110) : existing.bio,
      avatarUrl:
        body.avatarUrl !== undefined
          ? sanitizeHttpOrDataUrl(body.avatarUrl, 240_000)
          : existing.avatarUrl,
      avatarEmoji:
        body.avatarEmoji !== undefined
          ? sanitizeText(body.avatarEmoji, 8) || existing.avatarEmoji
          : existing.avatarEmoji,
      clothingSize:
        body.clothingSize !== undefined
          ? sanitizeText(body.clothingSize, 24)
          : existing.clothingSize,
      shoeSize:
        body.shoeSize !== undefined ? sanitizeText(body.shoeSize, 16) : existing.shoeSize,
      sizingDetails:
        body.sizingDetails !== undefined
          ? sanitizeText(body.sizingDetails, 1000)
          : existing.sizingDetails,
      favoriteThings:
        body.favoriteThings !== undefined
          ? sanitizeText(body.favoriteThings, 10_000)
          : existing.favoriteThings,
      avoidThings:
        body.avoidThings !== undefined
          ? sanitizeText(body.avoidThings, 10_000)
          : existing.avoidThings,
      quickTreats:
        body.quickTreats !== undefined
          ? sanitizeText(body.quickTreats, 10_000)
          : existing.quickTreats,
      favoriteUniverses:
        body.favoriteUniverses !== undefined
          ? sanitizeText(body.favoriteUniverses, 10_000)
          : existing.favoriteUniverses,
      theme: sanitizeTheme(body.theme, existing.theme),
      updatedAt: new Date().toISOString(),
    });

    if (existing.avatarUrl && existing.avatarUrl !== updated.avatarUrl) {
      await deleteUnusedStorageImage(existing.avatarUrl);
    }
    if (existing.theme.bannerUrl && existing.theme.bannerUrl !== updated.theme.bannerUrl) {
      await deleteUnusedStorageImage(existing.theme.bannerUrl);
    }

    return NextResponse.json({ member: toPublicMember(updated) });
  } catch (error) {
    console.error('Erro em PATCH /api/members/[memberId]:', error);
    return NextResponse.json(
      { error: 'Não foi possível salvar as alterações do perfil.' },
      { status: 500 },
    );
  }
}
