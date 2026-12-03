import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyItemAction,
  createPinRateLimiter,
  hashPin,
  isValidPin,
  projectStateForViewer,
  purgeExpiredArchivedItems,
  sanitizeTheme,
  SIXTY_DAYS_MS,
  verifyPin,
} from '../src/lib/domain.ts';
import {
  extractTitleFromUrlSlug,
  isGenericStorePlaceholder,
  isPrivateOrReservedIp,
} from '../src/lib/link-preview-utils.ts';
import {
  extractSomniaStoragePath,
  formatPriceLabel,
  formatRelativeUpdatedAt,
  getContrastTextColor,
  getDaysUntilBirthday,
  getMemberPreposition,
  getStoreNameFromUrl,
  isExternalMirrorableUrl,
  normalizeMemberTheme,
  parseCommaTags,
  parsePriceForSort,
  parseSecretChat,
  serializeSecretChat,
  splitPriceCurrency,
} from '../src/lib/themes.ts';
import type { MemberRecord, SomniaDatabase, WishlistItemRecord } from '../src/lib/types.ts';

function makeMember(id: MemberRecord['id'], name: string): MemberRecord {
  return {
    id,
    name,
    pinHash: null,
    birthdayDay: null,
    birthdayMonth: null,
    bio: '',
    avatarUrl: '',
    avatarEmoji: '✨',
    clothingSize: '',
    shoeSize: '',
    favoriteThings: '',
    avoidThings: '',
    theme: {
      palette: 'noite-astral',
      accent: 'indigo',
      banner: 'constelacao',
      bannerUrl: '',
      cardStyle: 'vidro',
    },
    updatedAt: '2026-11-27T12:00:00.000Z',
  };
}

function makeItem(overrides: Partial<WishlistItemRecord> = {}): WishlistItemRecord {
  return {
    id: 'item-1',
    ownerId: 'thiago',
    title: 'Teclado Mecânico',
    url: 'https://exemplo.com/teclado',
    imageUrl: '',
    priceLabel: 'R$ 350,00',
    priority: 'sonho',
    notes: 'Switch marrom',
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-11-01T10:00:00.000Z',
    purchaseStatus: 'available',
    secretNote: '',
    checkedBy: null,
    checkedAt: null,
    revealedToOwner: false,
    ...overrides,
  };
}

test('Modo Surpresa: amigos veem item marcado no arquivo, dono continua vendo na vitrine sem spoiler', () => {
  const checkedAt = '2026-11-20T12:00:00.000Z';
  const nowMs = Date.parse('2026-11-27T12:00:00.000Z');

  const baseItem = makeItem();
  const checkResult = applyItemAction(baseItem, 'amanda', 'friend_check', checkedAt);
  assert.equal(checkResult.ok, true);
  if (!checkResult.ok) return;

  const db: SomniaDatabase = {
    members: [
      makeMember('thiago', 'Thiago'),
      makeMember('monique', 'Monique'),
      makeMember('amanda', 'Amanda'),
      makeMember('lucas', 'Lucas'),
      makeMember('rafael', 'Rafael'),
    ],
    items: [checkResult.item],
  };

  // Thiago (dono) não vê quem comprou nem que foi arquivado
  const thiagoView = projectStateForViewer(db, 'thiago', nowMs);
  assert.equal(thiagoView.items.length, 1);
  assert.equal(thiagoView.items[0].isArchived, false);
  assert.equal(thiagoView.items[0].purchaseStatus, 'available');
  assert.equal(thiagoView.items[0].checkedBy, null);
  assert.equal(thiagoView.items[0].checkedAt, null);

  // Monique (amiga) vê no arquivo com contagem de limpeza de 60 dias
  const moniqueView = projectStateForViewer(db, 'monique', nowMs);
  assert.equal(moniqueView.items.length, 1);
  assert.equal(moniqueView.items[0].isArchived, true);
  assert.equal(moniqueView.items[0].purchaseStatus, 'purchased');
  assert.equal(moniqueView.items[0].checkedBy, 'amanda');
  assert.equal(moniqueView.items[0].daysUntilCleanup, 53);
});

test('Reserva e recado secreto ficam visíveis só para os amigos e ocultos do dono até depois de entregue', () => {
  const nowIso = '2026-11-27T12:00:00.000Z';
  const nowMs = Date.parse(nowIso);

  const reserveRes = applyItemAction(makeItem(), 'lucas', 'friend_reserve', nowIso);
  assert.equal(reserveRes.ok, true);
  if (!reserveRes.ok) return;

  const noteRes = applyItemAction(
    reserveRes.item,
    'monique',
    'friend_secret_note',
    nowIso,
    'Vou rachar metade com o Lucas!',
  );
  assert.equal(noteRes.ok, true);
  if (!noteRes.ok) return;

  const db: SomniaDatabase = {
    members: [makeMember('thiago', 'Thiago'), makeMember('rafael', 'Rafael')],
    items: [noteRes.item],
  };

  // Rafael (amigo) vê reserva na vitrine (não arquivada) + recado secreto
  const friendView = projectStateForViewer(db, 'rafael', nowMs);
  assert.equal(friendView.items[0].isArchived, false);
  assert.equal(friendView.items[0].purchaseStatus, 'reserved');
  assert.equal(friendView.items[0].checkedBy, 'lucas');
  assert.equal(friendView.items[0].secretNote, 'Vou rachar metade com o Lucas!');

  // Thiago (dono) não vê reserva nem recado secreto
  const ownerView = projectStateForViewer(db, 'thiago', nowMs);
  assert.equal(ownerView.items[0].purchaseStatus, 'available');
  assert.equal(ownerView.items[0].secretNote, '');

  // Mesmo se marcado como entregue ao dono, o recado secreto continua privado dos amigos
  const ownerAfterReveal = projectStateForViewer(
    {
      ...db,
      items: [{ ...noteRes.item, purchaseStatus: 'purchased', checkedAt: nowIso, revealedToOwner: true }],
    },
    'thiago',
    nowMs,
  );
  assert.equal(ownerAfterReveal.items[0].isArchived, true);
  assert.equal(ownerAfterReveal.items[0].secretNote, '');
});

test('Dono pode marcar item como "Já ganhei!" e vê-lo no arquivo', () => {
  const nowIso = '2026-11-27T12:00:00.000Z';
  const item = makeItem();
  const res = applyItemAction(item, 'thiago', 'owner_received', nowIso);
  assert.equal(res.ok, true);
  if (!res.ok) return;

  const db: SomniaDatabase = {
    members: [makeMember('thiago', 'Thiago')],
    items: [res.item],
  };

  const thiagoView = projectStateForViewer(db, 'thiago', Date.parse(nowIso));
  assert.equal(thiagoView.items[0].isArchived, true);
  assert.equal(thiagoView.items[0].revealedToOwner, true);
});

test('Limpeza automática de 60 dias remove apenas itens expirados', () => {
  const nowMs = Date.parse('2026-11-27T12:00:00.000Z');
  const day59 = new Date(nowMs - (SIXTY_DAYS_MS - 24 * 60 * 60 * 1000)).toISOString();
  const day61 = new Date(nowMs - (SIXTY_DAYS_MS + 24 * 60 * 60 * 1000)).toISOString();

  const recentItem = makeItem({
    id: 'recent',
    purchaseStatus: 'purchased',
    checkedBy: 'lucas',
    checkedAt: day59,
  });
  const expiredItem = makeItem({
    id: 'expired',
    purchaseStatus: 'purchased',
    checkedBy: 'rafael',
    checkedAt: day61,
  });

  const { activeOrRecent, removedCount } = purgeExpiredArchivedItems(
    [recentItem, expiredItem],
    nowMs,
  );

  assert.equal(removedCount, 1);
  assert.deepEqual(
    activeOrRecent.map((item) => item.id),
    ['recent'],
  );
});

test('Validação e verificação de PIN de 4 dígitos + rate limiter contra chutes', () => {
  assert.equal(isValidPin('1234'), true);
  assert.equal(isValidPin('123'), false);
  assert.equal(isValidPin('12ab'), false);

  const hash = hashPin('monique', '2580');
  assert.equal(verifyPin('monique', '2580', hash), true);
  assert.equal(verifyPin('monique', '0000', hash), false);
  assert.equal(verifyPin('amanda', '2580', hash), false);

  const limiter = createPinRateLimiter(5, 60_000);
  const t0 = 1_000_000;
  for (let i = 0; i < 4; i += 1) {
    limiter.recordFailure('ip:monique', t0);
    assert.equal(limiter.checkAllowed('ip:monique', t0 + 100).allowed, true);
  }
  limiter.recordFailure('ip:monique', t0 + 200);
  const blocked = limiter.checkAllowed('ip:monique', t0 + 1000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds > 0);

  limiter.reset('ip:monique');
  assert.equal(limiter.checkAllowed('ip:monique', t0 + 1000).allowed, true);
});

test('Formatação de preço, ordenação e detecção de loja/slug funcionam corretamente', () => {
  assert.equal(formatPriceLabel('200'), 'R$ 200');
  assert.equal(formatPriceLabel('149.90'), 'R$ 149,90');
  assert.equal(formatPriceLabel('R$ 89,90'), 'R$ 89,90');
  assert.equal(formatPriceLabel('Até 100'), 'Até 100');

  assert.equal(parsePriceForSort('R$ 200'), 200);
  assert.equal(parsePriceForSort('R$ 1.249,90'), 1249.9);
  assert.equal(parsePriceForSort(''), null);

  assert.equal(getStoreNameFromUrl('https://www.amazon.com.br/dp/B09123'), 'Amazon');
  assert.equal(getStoreNameFromUrl('https://produto.mercadolivre.com.br/MLB-123'), 'Mercado Livre');
  assert.equal(
    extractTitleFromUrlSlug(
      'https://www.amazon.com.br/castelo-animado-diana-wynne-jones/dp/B09ABCDEFG',
    ),
    'Castelo Animado Diana Wynne Jones',
  );
});

test('Cálculo de dias até o próximo aniversário trata hoje e virada de ano', () => {
  const ref = new Date(2026, 10, 27); // 27 de novembro de 2026
  assert.equal(getDaysUntilBirthday(27, 11, ref), 0);
  assert.equal(getDaysUntilBirthday(30, 11, ref), 3);
  assert.equal(getDaysUntilBirthday(5, 1, ref), 39);
});

test('Validação de IP permite IPv6 público e bloqueia endereços locais/privados', () => {
  assert.equal(isPrivateOrReservedIp('2600:9000:21f8:1200::1'), false);
  assert.equal(isPrivateOrReservedIp('2001:4860:4860::8888'), false);
  assert.equal(isPrivateOrReservedIp('54.239.28.85'), false);

  assert.equal(isPrivateOrReservedIp('::1'), true);
  assert.equal(isPrivateOrReservedIp('fe80::1'), true);
  assert.equal(isPrivateOrReservedIp('fc00::1'), true);
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedIp('10.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('::ffff:127.0.0.1'), true);
});

test('Filtro de placeholders descarta títulos genéricos e logo da Amazon, preservando produtos reais', () => {
  const generic = isGenericStorePlaceholder(
    'Amazon',
    'https://m.media-amazon.com/images/G/01/social_share/amazon_logo._CB635397845_.png',
  );
  assert.equal(generic.title, '');
  assert.equal(generic.imageUrl, '');

  const realProduct = isGenericStorePlaceholder(
    'Box O Castelo Animado - Capa Dura',
    'https://m.media-amazon.com/images/I/81abc123.jpg',
  );
  assert.equal(realProduct.title, 'Box O Castelo Animado - Capa Dura');
  assert.equal(realProduct.imageUrl, 'https://m.media-amazon.com/images/I/81abc123.jpg');
});

test('Personalização valida novos temas, cor livre HEX, contraste automático e retrocompatibilidade', () => {
  const baseFallback = normalizeMemberTheme(undefined);
  assert.equal(baseFallback.palette, 'noite-astral');
  assert.equal(baseFallback.backgroundPattern, 'liso');
  assert.equal(baseFallback.font, 'jakarta');

  const sanitized = sanitizeTheme(
    {
      palette: 'veludo-ameixa',
      customAccentHex: '#FF6B9D',
      backgroundPattern: 'estrelas',
      font: 'playfair',
      cardStyle: 'elevado',
      cardRadius: 'pilula',
      gridDensity: 'compacto',
    },
    baseFallback,
  );
  assert.equal(sanitized.palette, 'veludo-ameixa');
  assert.equal(sanitized.customAccentHex, '#ff6b9d');
  assert.equal(sanitized.backgroundPattern, 'estrelas');
  assert.equal(sanitized.font, 'playfair');
  assert.equal(sanitized.cardStyle, 'elevado');
  assert.equal(sanitized.cardRadius, 'pilula');
  assert.equal(sanitized.gridDensity, 'compacto');

  const invalidHex = sanitizeTheme({ customAccentHex: 'javascript:alert(1)' }, baseFallback);
  assert.equal(invalidHex.customAccentHex, '');

  assert.equal(getContrastTextColor('#ffffff'), '#0f172a');
  assert.equal(getContrastTextColor('#facc15'), '#0f172a');
  assert.equal(getContrastTextColor('#ab88fb'), '#0f172a');
  assert.equal(getContrastTextColor('#4f46e5'), '#ffffff');
  assert.equal(getContrastTextColor('#6366f1'), '#ffffff');
  assert.equal(getContrastTextColor('#1e1b4b'), '#ffffff');

  assert.equal(getMemberPreposition('thiago'), 'do');
  assert.equal(getMemberPreposition('lucas'), 'do');
  assert.equal(getMemberPreposition('rafael'), 'do');
  assert.equal(getMemberPreposition('amanda'), 'da');
  assert.equal(getMemberPreposition('monique'), 'da');

  // Posição e zoom da capa: valores válidos e clamp fora do intervalo
  assert.equal(baseFallback.bannerPosX, 50);
  assert.equal(baseFallback.bannerPosY, 50);
  assert.equal(baseFallback.bannerZoom, 100);

  const clampedBanner = sanitizeTheme(
    { bannerPosX: -10, bannerPosY: 82, bannerZoom: 250 },
    baseFallback,
  );
  assert.equal(clampedBanner.bannerPosX, 0);
  assert.equal(clampedBanner.bannerPosY, 82);
  assert.equal(clampedBanner.bannerZoom, 160);
});

test('parseCommaTags e formatRelativeUpdatedAt formatam tags e datas relativas corretamente', () => {
  assert.deepEqual(parseCommaTags(' Lilás, Azul claro ; Gatos , '), [
    'Lilás',
    'Azul claro',
    'Gatos',
  ]);
  assert.deepEqual(parseCommaTags('   '), []);

  const refNow = Date.parse('2026-11-27T18:00:00.000Z');
  assert.equal(formatRelativeUpdatedAt('2026-11-27T12:00:00.000Z', refNow), 'Atualizado hoje');
  assert.equal(formatRelativeUpdatedAt('2026-11-26T12:00:00.000Z', refNow), 'Atualizado ontem');
  assert.equal(
    formatRelativeUpdatedAt('2026-11-24T12:00:00.000Z', refNow),
    'Atualizado há 3 dias',
  );
  assert.equal(
    formatRelativeUpdatedAt('2026-11-18T12:00:00.000Z', refNow),
    'Atualizado há 1 semana',
  );
});

test('isExternalMirrorableUrl identifica apenas links externos de terceiros para espelhamento', () => {
  assert.equal(
    isExternalMirrorableUrl('https://cdn.discordapp.com/attachments/123/456/banner.webp'),
    true,
  );
  assert.equal(
    isExternalMirrorableUrl(
      'https://xcmixlrazfafeogbnipo.supabase.co/storage/v1/object/public/somnia-images/thiago/123.jpg',
    ),
    false,
  );
  assert.equal(isExternalMirrorableUrl('data:image/jpeg;base64,/9j/4AAQ'), false);
  assert.equal(isExternalMirrorableUrl(''), false);
  assert.equal(isExternalMirrorableUrl('ftp://exemplo.com/a.webp'), false);
});

test('formatPriceLabel e splitPriceCurrency suportam Real e outras moedas internacionais', () => {
  assert.equal(formatPriceLabel('49.90', 'US$'), 'US$ 49,90');
  assert.equal(formatPriceLabel('35,00', '€'), '€ 35,00');
  assert.equal(formatPriceLabel('3500', '¥'), '¥ 3500');
  assert.equal(formatPriceLabel('29.90', '£'), '£ 29,90');
  assert.equal(formatPriceLabel('CAD 40', ''), 'CAD 40');
  assert.equal(formatPriceLabel('US$ 59.90'), 'US$ 59.90');

  assert.deepEqual(splitPriceCurrency('US$ 49,90'), { currency: 'US$', amount: '49,90' });
  assert.deepEqual(splitPriceCurrency('€ 35,00'), { currency: '€', amount: '35,00' });
  assert.deepEqual(splitPriceCurrency('¥ 3500'), { currency: '¥', amount: '3500' });
  assert.deepEqual(splitPriceCurrency('£ 29,90'), { currency: '£', amount: '29,90' });
  assert.deepEqual(splitPriceCurrency('R$ 200'), { currency: 'R$', amount: '200' });
  assert.deepEqual(splitPriceCurrency('200'), { currency: 'R$', amount: '200' });
  assert.deepEqual(splitPriceCurrency('CAD 40'), { currency: '', amount: 'CAD 40' });
  assert.deepEqual(splitPriceCurrency(''), { currency: 'R$', amount: '' });
});

test('Proteção de reserva/compra, chat da vaquinha, restauração do dono e limpeza de URL do Storage', () => {
  const nowIso = '2026-12-03T18:00:00.000Z';
  const baseItem = makeItem();

  // Lucas reserva
  const reservedRes = applyItemAction(baseItem, 'lucas', 'friend_reserve', nowIso);
  assert.equal(reservedRes.ok, true);
  if (!reservedRes.ok) return;

  // Rafael não pode liberar nem comprar por cima da reserva do Lucas
  const otherUncheck = applyItemAction(reservedRes.item, 'rafael', 'friend_uncheck', nowIso);
  assert.equal(otherUncheck.ok, false);
  if (!otherUncheck.ok) assert.equal(otherUncheck.status, 403);

  const otherBuy = applyItemAction(reservedRes.item, 'rafael', 'friend_check', nowIso);
  assert.equal(otherBuy.ok, false);
  if (!otherBuy.ok) assert.equal(otherBuy.status, 409);

  // Chat da vaquinha permite múltiplos autores sem apagar recados anteriores
  const chat1 = applyItemAction(
    reservedRes.item,
    'monique',
    'friend_secret_chat_add',
    nowIso,
    'Racha metade comigo, Lucas?',
  );
  assert.equal(chat1.ok, true);
  if (!chat1.ok) return;

  const chat2 = applyItemAction(
    chat1.item,
    'lucas',
    'friend_secret_chat_add',
    nowIso,
    'Fechado! Eu pago agora e você me faz o Pix.',
  );
  assert.equal(chat2.ok, true);
  if (!chat2.ok) return;

  // Dono não pode mandar mensagem no chat secreto nem apagar mensagem
  const ownerAdd = applyItemAction(chat2.item, 'thiago', 'friend_secret_chat_add', nowIso, 'Oi');
  assert.equal(ownerAdd.ok, false);

  const parsed = parseSecretChat(chat2.item.secretNote);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].authorId, 'monique');
  assert.equal(parsed[1].authorId, 'lucas');

  // Rafael não pode apagar mensagem da Monique
  const wrongDelete = applyItemAction(
    chat2.item,
    'rafael',
    'friend_secret_chat_delete',
    nowIso,
    parsed[0].id,
  );
  assert.equal(wrongDelete.ok, false);

  // Monique pode apagar a própria mensagem
  const moniqueDelete = applyItemAction(
    chat2.item,
    'monique',
    'friend_secret_chat_delete',
    nowIso,
    parsed[0].id,
  );
  assert.equal(moniqueDelete.ok, true);
  if (!moniqueDelete.ok) return;
  assert.equal(parseSecretChat(moniqueDelete.item.secretNote).length, 1);

  // Liberar a própria reserva preserva o chat da vaquinha
  const lucasUncheck = applyItemAction(moniqueDelete.item, 'lucas', 'friend_uncheck', nowIso);
  assert.equal(lucasUncheck.ok, true);
  if (!lucasUncheck.ok) return;
  assert.equal(lucasUncheck.item.purchaseStatus, 'available');
  assert.equal(parseSecretChat(lucasUncheck.item.secretNote).length, 1);

  // Retrocompatibilidade com texto legado
  assert.equal(parseSecretChat('Recado antigo')[0].text, 'Recado antigo');
  assert.equal(serializeSecretChat([]), '');

  // Dono pode restaurar item marcado com "Já ganhei!" de volta à vitrine
  const received = applyItemAction(baseItem, 'thiago', 'owner_received', nowIso);
  assert.equal(received.ok, true);
  if (!received.ok) return;
  const restored = applyItemAction(received.item, 'thiago', 'owner_restore', nowIso);
  assert.equal(restored.ok, true);
  if (!restored.ok) return;
  assert.equal(restored.item.revealedToOwner, false);
  assert.equal(restored.item.purchaseStatus, 'available');

  // Extração de caminho no bucket somnia-images para limpeza de órfãs
  assert.equal(
    extractSomniaStoragePath(
      'https://xcmixlrazfafeogbnipo.supabase.co/storage/v1/object/public/somnia-images/thiago/1700-foto.jpg',
    ),
    'thiago/1700-foto.jpg',
  );
  assert.equal(extractSomniaStoragePath('https://site-externo.com/foto.webp'), null);
});
