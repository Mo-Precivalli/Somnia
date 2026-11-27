import { NextResponse } from 'next/server';
import { getCurrentViewerId } from '@/lib/session';
import { uploadImageBuffer } from '@/lib/store';

const MAX_UPLOAD_BYTES = 1_500_000; // 1.5 MB após compressão no navegador

export async function POST(request: Request) {
  try {
    const viewerId = await getCurrentViewerId();
    if (!viewerId) {
      return NextResponse.json({ error: 'Sessão não autenticada.' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof Blob)) {
      return NextResponse.json({ error: 'Nenhuma imagem enviada.' }, { status: 400 });
    }

    if (file.type && !file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Formato de arquivo não suportado.' }, { status: 400 });
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'A imagem ficou muito grande mesmo após compressão.' },
        { status: 413 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const publicUrl = await uploadImageBuffer(
      viewerId,
      buffer,
      file.type || 'image/jpeg',
    );

    if (publicUrl) {
      return NextResponse.json({ url: publicUrl, storage: 'supabase' });
    }

    return NextResponse.json({ url: null, storage: 'inline' });
  } catch (error) {
    console.error('Erro em POST /api/upload:', error);
    return NextResponse.json({ url: null, storage: 'inline' });
  }
}
