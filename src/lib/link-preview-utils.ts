import { isIP } from 'node:net';

/**
 * Verifica se um IP (IPv4 ou IPv6) pertence a faixas privadas, loopback ou reservadas.
 * Endereços IPv6 públicos retornam false para não bloquear servidores na nuvem (ex.: Vercel).
 */
export function isPrivateOrReservedIp(ip: string): boolean {
  const withoutZone = ip.split('%')[0].trim().toLowerCase();
  if (!withoutZone) return true;

  if (withoutZone === '::1' || withoutZone === '::') return true;

  const clean = withoutZone.startsWith('::ffff:') ? withoutZone.slice(7) : withoutZone;
  const family = isIP(clean);

  if (family === 4) {
    const parts = clean.split('.').map((n) => Number(n));
    if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (family === 6) {
    // Bloqueia ULA (fc00::/7), link-local (fe80::/10), site-local (fec0::/10), multicast (ff00::/8) e IPv4-compatível
    const firstSegmentHex = clean.split(':')[0] || '0';
    const firstWord = Number.parseInt(firstSegmentHex, 16);
    if (Number.isNaN(firstWord)) return true;

    if ((firstWord & 0xfe00) === 0xfc00) return true; // fc00::/7 (ULA)
    if ((firstWord & 0xffc0) === 0xfe80) return true; // fe80::/10 (link-local)
    if ((firstWord & 0xffc0) === 0xfec0) return true; // fec0::/10 (site-local)
    if ((firstWord & 0xff00) === 0xff00) return true; // ff00::/8 (multicast)
    if (clean === '::' || clean === '::1') return true;

    return false;
  }

  return true;
}

const GENERIC_TITLES = new Set([
  'amazon',
  'amazon.com',
  'amazon.com.br',
  'robot check',
  'sorry! something went wrong!',
  'sorry! something went wrong',
  'access denied',
  'just a moment...',
  'attention required! | cloudflare',
  'mercado livre',
  'mercadolivre',
  'shopee',
  'shopee brasil',
]);

/**
 * Remove títulos genéricos de páginas de bloqueio/home de loja e logos institucionais
 * (ex.: logo da Amazon no social_share) para não preencher o card com dados falsos.
 */
export function isGenericStorePlaceholder(
  title: string,
  imageUrl: string,
): { title: string; imageUrl: string } {
  const normalizedTitle = title.trim().toLowerCase();
  const cleanTitle = GENERIC_TITLES.has(normalizedTitle) ? '' : title.trim();

  const normalizedImage = imageUrl.trim().toLowerCase();
  const isGenericImage =
    normalizedImage.includes('/images/g/01/social_share/amazon_logo') ||
    normalizedImage.includes('amazon_logo');

  return {
    title: cleanTitle,
    imageUrl: isGenericImage ? '' : imageUrl.trim(),
  };
}
