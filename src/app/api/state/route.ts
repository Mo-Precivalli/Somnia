import { NextResponse } from 'next/server';
import { projectStateForViewer } from '@/lib/domain';
import { getCurrentViewerId } from '@/lib/session';
import { getStorageMode, loadDatabase } from '@/lib/store';
import type { PublicAppState } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [viewerId, db] = await Promise.all([getCurrentViewerId(), loadDatabase()]);
    const projected = projectStateForViewer(db, viewerId);

    const payload: PublicAppState = {
      viewerId,
      storageMode: getStorageMode(),
      members: projected.members,
      items: projected.items,
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error('Erro em GET /api/state:', error);
    return NextResponse.json(
      { error: 'Não foi possível carregar os dados do Somnia.' },
      { status: 500 },
    );
  }
}
