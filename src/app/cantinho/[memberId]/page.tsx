import { redirect } from 'next/navigation';
import { SomniaApp } from '@/components/SomniaApp';
import { isMemberId, projectStateForViewer } from '@/lib/domain';
import { getCurrentViewerId } from '@/lib/session';
import { getStorageMode, loadDatabase } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function CantinhoPage({
  params,
}: {
  params: Promise<{ memberId: string }>;
}) {
  const { memberId } = await params;
  if (!isMemberId(memberId)) {
    redirect('/');
  }

  const [viewerId, db] = await Promise.all([getCurrentViewerId(), loadDatabase()]);
  const projected = projectStateForViewer(db, viewerId);

  return (
    <SomniaApp
      initialView={memberId}
      initialState={{
        viewerId,
        storageMode: getStorageMode(),
        members: projected.members,
        items: projected.items,
      }}
    />
  );
}
