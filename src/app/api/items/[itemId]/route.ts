import { NextResponse } from 'next/server';
import {
  applyItemAction,
  sanitizeHttpOrDataUrl,
  sanitizeHttpUrl,
  sanitizePriority,
  sanitizeText,
  toPublicWishlistItem,
  type ItemAction,
} from '@/lib/domain';
import { getCurrentViewerId } from '@/lib/session';
import { deleteItem, deleteUnusedStorageImage, getItemById, saveItem } from '@/lib/store';
import { formatPriceLabel } from '@/lib/themes';

const VALID_ACTIONS = new Set<ItemAction>([
  'friend_reserve',
  'friend_check',
  'friend_uncheck',
  'friend_secret_note',
  'friend_secret_chat_add',
  'friend_secret_chat_delete',
  'friend_reveal',
  'owner_received',
  'owner_restore',
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ itemId: string }> },
) {
  try {
    const viewerId = await getCurrentViewerId();
    if (!viewerId) {
      return NextResponse.json({ error: 'Sessão não autenticada.' }, { status: 401 });
    }

    const { itemId } = await context.params;
    const existing = await getItemById(itemId);
    if (!existing) {
      return NextResponse.json({ error: 'Item não encontrado.' }, { status: 404 });
    }

    const body = (await request.json()) as {
      action?: unknown;
      secretNote?: unknown;
      title?: unknown;
      url?: unknown;
      imageUrl?: unknown;
      priceLabel?: unknown;
      priority?: unknown;
      notes?: unknown;
    };

    if (typeof body.action === 'string' && VALID_ACTIONS.has(body.action as ItemAction)) {
      const secretNoteArg =
        typeof body.secretNote === 'string' ? body.secretNote : undefined;
      const result = applyItemAction(
        existing,
        viewerId,
        body.action as ItemAction,
        new Date().toISOString(),
        secretNoteArg,
      );
      if (!result.ok) {
        return NextResponse.json({ error: result.error }, { status: result.status });
      }
      const saved = await saveItem(result.item);
      return NextResponse.json({ item: toPublicWishlistItem(saved, viewerId) });
    }

    // Edição normal dos dados do item (exclusiva do dono do cantinho)
    if (viewerId !== existing.ownerId) {
      return NextResponse.json(
        { error: 'Você não pode editar itens do cantinho de outro amigo.' },
        { status: 403 },
      );
    }

    const nextTitle =
      body.title !== undefined ? sanitizeText(body.title, 90) : existing.title;
    if (!nextTitle) {
      return NextResponse.json({ error: 'O nome do item não pode ficar vazio.' }, { status: 400 });
    }

    const updated = await saveItem({
      ...existing,
      title: nextTitle,
      url: body.url !== undefined ? sanitizeHttpUrl(body.url) : existing.url,
      imageUrl:
        body.imageUrl !== undefined
          ? sanitizeHttpOrDataUrl(body.imageUrl, 320_000)
          : existing.imageUrl,
      priceLabel:
        body.priceLabel !== undefined
          ? formatPriceLabel(sanitizeText(body.priceLabel, 36))
          : existing.priceLabel,
      priority:
        body.priority !== undefined ? sanitizePriority(body.priority) : existing.priority,
      notes: body.notes !== undefined ? sanitizeText(body.notes, 220) : existing.notes,
      updatedAt: new Date().toISOString(),
    });

    if (existing.imageUrl && existing.imageUrl !== updated.imageUrl) {
      await deleteUnusedStorageImage(existing.imageUrl);
    }

    return NextResponse.json({ item: toPublicWishlistItem(updated, viewerId) });
  } catch (error) {
    console.error('Erro em PATCH /api/items/[itemId]:', error);
    return NextResponse.json(
      { error: 'Não foi possível atualizar este item.' },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ itemId: string }> },
) {
  try {
    const viewerId = await getCurrentViewerId();
    if (!viewerId) {
      return NextResponse.json({ error: 'Sessão não autenticada.' }, { status: 401 });
    }

    const { itemId } = await context.params;
    const existing = await getItemById(itemId);
    if (!existing) {
      return NextResponse.json({ error: 'Item não encontrado.' }, { status: 404 });
    }

    if (viewerId !== existing.ownerId) {
      return NextResponse.json(
        { error: 'Somente o dono do cantinho pode remover este item.' },
        { status: 403 },
      );
    }

    await deleteItem(itemId);
    if (existing.imageUrl) {
      await deleteUnusedStorageImage(existing.imageUrl);
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Erro em DELETE /api/items/[itemId]:', error);
    return NextResponse.json(
      { error: 'Não foi possível remover este item.' },
      { status: 500 },
    );
  }
}
