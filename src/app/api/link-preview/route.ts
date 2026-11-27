import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { NextResponse } from 'next/server';
import {
  extractTitleFromUrlSlug,
  isGenericStorePlaceholder,
  isPrivateOrReservedIp,
} from '@/lib/link-preview-utils';
import { getCurrentViewerId } from '@/lib/session';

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

function buildSlugFallbackResponse(url: string, reason: string) {
  const slugTitle = extractTitleFromUrlSlug(url);
  if (slugTitle) {
    return NextResponse.json({
      ok: true,
      partialFromUrl: true,
      title: slugTitle,
      imageUrl: '',
      priceLabel: '',
      fallbackMessage:
        'A loja bloqueou a foto automática, mas preenchemos o nome pelo link! Cole um print (Ctrl+V) ou envie a foto abaixo.',
    });
  }
  return NextResponse.json({
    ok: false,
    fallbackMessage: reason,
  });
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

    const rawUrl = body.url.trim();
    let targetUrl: URL;
    try {
      targetUrl = await assertPublicTarget(rawUrl);
    } catch {
      return buildSlugFallbackResponse(
        rawUrl,
        'Esse link não pôde ser lido. Preencha os detalhes manualmente abaixo!',
      );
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
        return buildSlugFallbackResponse(
          targetUrl.toString(),
          'A loja bloqueou a leitura automática — sem problemas, preencha os campos ou cole um print (Ctrl+V) abaixo!',
        );
      }

      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('text/html')) {
        return buildSlugFallbackResponse(
          targetUrl.toString(),
          'O link não retornou uma página de produto legível.',
        );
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

      const filtered = isGenericStorePlaceholder(title, imageUrl);
      const priceLabel = priceAmount ? `R$ ${priceAmount.replace('.', ',')}` : '';

      if (!filtered.title && !filtered.imageUrl) {
        return buildSlugFallbackResponse(
          targetUrl.toString(),
          'Essa loja não liberou os dados do produto automaticamente — preencha o nome e cole a foto (ou Ctrl+V) abaixo!',
        );
      }

      const resolvedTitle = filtered.title || extractTitleFromUrlSlug(targetUrl.toString());

      return NextResponse.json({
        ok: true,
        partialFromUrl: !filtered.title && Boolean(resolvedTitle),
        title: resolvedTitle.slice(0, 90),
        imageUrl: filtered.imageUrl,
        priceLabel: priceLabel.slice(0, 28),
      });
    } catch {
      return buildSlugFallbackResponse(
        targetUrl.toString(),
        'A loja demorou para responder — preencha o nome e cole a foto (ou Ctrl+V) abaixo!',
      );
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
