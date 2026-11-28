import { lookup } from 'node:dns/promises';
import { NextResponse } from 'next/server';
import { isPrivateOrReservedIp } from '@/lib/link-preview-utils';
import { getCurrentViewerId } from '@/lib/session';
import { uploadImageBuffer } from '@/lib/store';

export const runtime = 'nodejs';

const MAX_UPLOAD_BYTES = 3_500_000; // 3.5 MB
const MAX_REDIRECTS = 3;

async function assertPublicImageUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Link de imagem inválido.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Apenas links http ou https são aceitos.');
  }

  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local')) {
    throw new Error('Endereço não permitido.');
  }

  const addresses = await lookup(parsed.hostname, { all: true });
  if (!addresses.length || addresses.some((entry) => isPrivateOrReservedIp(entry.address))) {
    throw new Error('Endereço privado ou bloqueado.');
  }

  return parsed;
}

async function fetchExternalImageSafely(
  rawUrl: string,
): Promise<{ ok: true; buffer: Buffer; contentType: string } | { ok: false; reason: string }> {
  let currentUrl: URL;
  try {
    currentUrl = await assertPublicImageUrl(rawUrl);
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'Link de imagem inválido.',
    };
  }

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    let response: Response;
    try {
      response = await fetch(currentUrl.toString(), {
        redirect: 'manual',
        signal: AbortSignal.timeout(8000),
        headers: {
          Accept: 'image/webp,image/avif,image/apng,image/*,*/*;q=0.8',
          'User-Agent': 'Mozilla/5.0 (compatible; SomniaImageMirror/1.0)',
        },
      });
    } catch {
      return {
        ok: false,
        reason: 'O site de origem demorou para responder ou recusou a conexão.',
      };
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location || hop === MAX_REDIRECTS) {
        return {
          ok: false,
          reason: 'O link redirecionou demais e não pôde ser baixado.',
        };
      }
      try {
        currentUrl = await assertPublicImageUrl(new URL(location, currentUrl).toString());
        continue;
      } catch {
        return {
          ok: false,
          reason: 'Redirecionamento para endereço não permitido.',
        };
      }
    }

    if (!response.ok) {
      return {
        ok: false,
        reason: 'O site de origem bloqueou o download automático desta imagem.',
      };
    }

    const contentTypeRaw = response.headers.get('content-type') || '';
    const mimeBase = contentTypeRaw.split(';')[0].trim().toLowerCase();
    if (!mimeBase.startsWith('image/') || mimeBase === 'image/svg+xml') {
      return {
        ok: false,
        reason: 'O link informado não retornou uma imagem compatível.',
      };
    }

    const arr = await response.arrayBuffer();
    if (arr.byteLength === 0) {
      return { ok: false, reason: 'A imagem retornada está vazia.' };
    }
    if (arr.byteLength > MAX_UPLOAD_BYTES) {
      return { ok: false, reason: 'A imagem externa excede o limite de 3,5 MB.' };
    }

    return {
      ok: true,
      buffer: Buffer.from(arr),
      contentType: mimeBase,
    };
  }

  return {
    ok: false,
    reason: 'O site de origem bloqueou o download automático desta imagem.',
  };
}

export async function POST(request: Request) {
  try {
    const viewerId = await getCurrentViewerId();
    if (!viewerId) {
      return NextResponse.json({ error: 'Sessão não autenticada.' }, { status: 401 });
    }

    const reqContentType = (request.headers.get('content-type') || '').toLowerCase();

    if (reqContentType.includes('application/json')) {
      const body = (await request.json().catch(() => null)) as { imageUrl?: unknown } | null;
      const imageUrl = typeof body?.imageUrl === 'string' ? body.imageUrl.trim() : '';
      if (!imageUrl) {
        return NextResponse.json({ error: 'Link de imagem não informado.' }, { status: 400 });
      }

      const fetched = await fetchExternalImageSafely(imageUrl);
      if (!fetched.ok) {
        return NextResponse.json({
          url: null,
          storage: 'external',
          mirrored: false,
          message: fetched.reason,
        });
      }

      const publicUrl = await uploadImageBuffer(viewerId, fetched.buffer, fetched.contentType);
      if (publicUrl) {
        return NextResponse.json({
          url: publicUrl,
          storage: 'supabase',
          mirrored: true,
        });
      }

      return NextResponse.json({
        url: null,
        storage: 'inline',
        mirrored: false,
        message: 'Modo local ativo: mantendo o link original.',
      });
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
