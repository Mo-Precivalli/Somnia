import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  sanitizeHttpOrDataUrl,
  sanitizeHttpUrl,
  sanitizePriority,
  sanitizeText,
  toPublicWishlistItem,
} from '@/lib/domain';
import { getCurrentViewerId } from '@/lib/session';
import { createItem } from '@/lib/store';
import { formatPriceLabel } from '@/lib/themes';

export async function POST(request: Request) {
  try {
    const viewerId = await getCurrentViewerId();
    if (!viewerId) {
      return NextResponse.json(
        { error: 'Entre com seu perfil e PIN para adicionar um desejo.' },
        { status: 401 },
      );
    }

    const body = (await request.json()) as {
      title?: unknown;
      url?: unknown;
      imageUrl?: unknown;
      priceLabel?: unknown;
      priority?: unknown;
      notes?: unknown;
    };

    const title = sanitizeText(body.title, 90);
    if (!title) {
      return NextResponse.json(
        { error: 'Dê um nome para o item que você deseja.' },
        { status: 400 },
      );
    }

    const nowIso = new Date().toISOString();
    const item = await createItem({
      id: randomUUID(),
      ownerId: viewerId,
      title,
      url: sanitizeHttpUrl(body.url),
      imageUrl: sanitizeHttpOrDataUrl(body.imageUrl, 320_000),
      priceLabel: formatPriceLabel(sanitizeText(body.priceLabel, 36)),
      priority: sanitizePriority(body.priority),
      notes: sanitizeText(body.notes, 220),
      createdAt: nowIso,
      updatedAt: nowIso,
      purchaseStatus: 'available',
      secretNote: '',
      checkedBy: null,
      checkedAt: null,
      revealedToOwner: false,
    });

    return NextResponse.json(
      { item: toPublicWishlistItem(item, viewerId) },
      { status: 201 },
    );
  } catch (error) {
    console.error('Erro em POST /api/items:', error);
    return NextResponse.json(
      { error: 'Não foi possível adicionar o desejo agora.' },
      { status: 500 },
    );
  }
}
