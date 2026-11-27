import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyItemAction,
  hashPin,
  isValidPin,
  projectStateForViewer,
  purgeExpiredArchivedItems,
  SIXTY_DAYS_MS,
  verifyPin,
} from '../src/lib/domain.ts';
import {
  isGenericStorePlaceholder,
  isPrivateOrReservedIp,
} from '../src/lib/link-preview-utils.ts';
import { getDaysUntilBirthday } from '../src/lib/themes.ts';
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
  assert.equal(thiagoView.items[0].checkedBy, null);
  assert.equal(thiagoView.items[0].checkedAt, null);

  // Monique (amiga) vê no arquivo com contagem de limpeza de 60 dias
  const moniqueView = projectStateForViewer(db, 'monique', nowMs);
  assert.equal(moniqueView.items.length, 1);
  assert.equal(moniqueView.items[0].isArchived, true);
  assert.equal(moniqueView.items[0].checkedBy, 'amanda');
  assert.equal(moniqueView.items[0].daysUntilCleanup, 53);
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

  const recentItem = makeItem({ id: 'recent', checkedBy: 'lucas', checkedAt: day59 });
  const expiredItem = makeItem({ id: 'expired', checkedBy: 'rafael', checkedAt: day61 });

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

test('Validação e verificação de PIN de 4 dígitos', () => {
  assert.equal(isValidPin('1234'), true);
  assert.equal(isValidPin('123'), false);
  assert.equal(isValidPin('12ab'), false);

  const hash = hashPin('monique', '2580');
  assert.equal(verifyPin('monique', '2580', hash), true);
  assert.equal(verifyPin('monique', '0000', hash), false);
  assert.equal(verifyPin('amanda', '2580', hash), false);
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
