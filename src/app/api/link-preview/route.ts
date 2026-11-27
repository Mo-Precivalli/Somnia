import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { NextResponse } from 'next/server';
import { getCurrentViewerId } from '@/lib/session';

function isPrivateOrReservedIp(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === '::1' || lower === '::') return true;
  if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80:')) {
    return true;
  }
  const clean = lower.startsWith('::ffff:') ? lower.slice(7) : lower;
  const parts = clean.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) {
    return isIP(clean) === 0 ? false : true;
  }
  const [a, b] = parts;
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

async function assertPublicTarget(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Protocolo inválido.');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('Endereço local bloqueado.');
  }

  if (isIP(hostname) !== 0) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error('IP privado bloqueado.');
    }
    return parsed;
  }

  const resolved = await lookup(hostname, { all: true });
  if (resolved.length === 0 || resolved.some((entry) => isPrivateOrReservedIp(entry.address))) {
    throw new Error('Destino de rede não permitido.');
  }

  return parsed;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function extractMetaContent(html: string, keys: string[]): string {
  const metaTags = html.match(/<meta\s+[^>]*>/gi) ?? [];
  for (const tag of metaTags) {
    const propMatch = tag.match(/(?:property|name)=["']([^"']+)["']/i);
    if (!propMatch) continue;
    const propName = propMatch[1].toLowerCase();
    if (!keys.includes(propName)) continue;
    const contentMatch = tag.match(/content=["']([^"']*)["']/i);
    if (contentMatch && contentMatch[1].trim()) {
      return decodeHtmlEntities(contentMatch[1]);
    }
  }
  return '';
}

function extractTitleTag(html: string): string {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? decodeHtmlEntities(match[1].replace(/\s+/g, ' ')) : '';
}

export async function POST(request: Request) {
  try {
    const viewerId = await getCurrentViewerId();
    if (!viewerId) {
      return NextResponse.json({ error: 'Sessão não autenticada.' }, { status: 401 });
    }

    const body = (await request.json()) as { url?: unknown };
    if (typeof body.url !== 'string' || !body.url.trim()) {
      return NextResponse.json({ error: 'Informe um link válido.' }, { status: 400 });
    }

    let targetUrl: URL;
    try {
      targetUrl = await assertPublicTarget(body.url.trim());
    } catch {
      return NextResponse.json({
        ok: false,
        fallbackMessage: 'Esse link não pôde ser lido. Preencha os detalhes manualmente abaixo!',
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    try {
      const response = await fetch(targetUrl.toString(), {
        signal: controller.signal,
        headers: {
          'user-agent':
            'Mozilla/5.0 (compatible; SomniaWishlistBot/1.0; +https://github.com/Mo-Precivalli/Somnia)',
          accept: 'text/html,application/xhtml+xml',
        },
        redirect: 'follow',
      });

      if (!response.ok) {
        return NextResponse.json({
          ok: false,
          fallbackMessage:
            'A loja bloqueou a leitura automática — sem problemas, preencha os campos abaixo rapidinho!',
        });
      }

      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('text/html')) {
        return NextResponse.json({
          ok: false,
          fallbackMessage: 'O link não retornou uma página de produto legível.',
        });
      }

      const html = (await response.text()).slice(0, 350_000);
      const title =
        extractMetaContent(html, ['og:title', 'twitter:title']) || extractTitleTag(html);
      const rawImage = extractMetaContent(html, ['og:image', 'twitter:image']);
      const priceAmount = extractMetaContent(html, [
        'product:price:amount',
        'og:price:amount',
      ]);

      let imageUrl = '';
      if (rawImage) {
        try {
          imageUrl = new URL(rawImage, targetUrl).toString();
        } catch {
          imageUrl = '';
        }
      }

      const priceLabel = priceAmount ? `R$ ${priceAmount.replace('.', ',')}` : '';

      if (!title && !imageUrl) {
        return NextResponse.json({
          ok: false,
          fallbackMessage:
            'Não encontramos foto/título nesse link — você pode colar a imagem e o nome abaixo.',
        });
      }

      return NextResponse.json({
        ok: true,
        title: title.slice(0, 90),
        imageUrl,
        priceLabel: priceLabel.slice(0, 28),
      });
    } catch {
      return NextResponse.json({
        ok: false,
        fallbackMessage:
          'A loja demorou para responder — preencha o nome e a imagem manualmente abaixo!',
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (error) {
    console.error('Erro em POST /api/link-preview:', error);
    return NextResponse.json({
      ok: false,
      fallbackMessage: 'Não foi possível ler o link agora — preencha manualmente abaixo.',
    });
  }
}
