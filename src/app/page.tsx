import { SomniaApp } from '@/components/SomniaApp';
import { projectStateForViewer } from '@/lib/domain';
import { getCurrentViewerId } from '@/lib/session';
import { getStorageMode, loadDatabase } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [viewerId, db] = await Promise.all([getCurrentViewerId(), loadDatabase()]);
  const projected = projectStateForViewer(db, viewerId);

  return (
    <SomniaApp
      initialState={{
        viewerId,
        storageMode: getStorageMode(),
        members: projected.members,
        items: projected.items,
      }}
    />
  );
}
