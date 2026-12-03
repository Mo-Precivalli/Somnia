import { SomniaApp } from '@/components/SomniaApp';
import { isMemberId, projectStateForViewer } from '@/lib/domain';
import { getCurrentViewerId } from '@/lib/session';
import { getStorageMode, loadDatabase } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<{ cantinho?: string }>;
}) {
  const resolvedSearch = searchParams ? await searchParams : undefined;
  const cantinhoParam = resolvedSearch?.cantinho;
  const initialView = isMemberId(cantinhoParam) ? cantinhoParam : 'overview';

  const [viewerId, db] = await Promise.all([getCurrentViewerId(), loadDatabase()]);
  const projected = projectStateForViewer(db, viewerId);

  return (
    <SomniaApp
      initialView={initialView}
      initialState={{
        viewerId,
        storageMode: getStorageMode(),
        members: projected.members,
        items: projected.items,
      }}
    />
  );
}
