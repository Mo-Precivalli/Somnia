import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { isMemberId } from './domain';
import type { MemberId } from './types';

export const SESSION_COOKIE_NAME = 'somnia_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 90; // 90 dias

function getSessionSecret(): string {
  return (
    process.env.SOMNIA_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    'somnia-local-dev-secret-change-in-production'
  );
}

interface SessionPayload {
  memberId: MemberId;
  iat: number;
}

function signPayload(encodedPayload: string): string {
  return createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export function createSessionToken(memberId: MemberId): string {
  const payload: SessionPayload = {
    memberId,
    iat: Date.now(),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): MemberId | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  const expected = signPayload(encoded);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      memberId?: unknown;
      iat?: unknown;
    };
    if (!isMemberId(parsed.memberId) || typeof parsed.iat !== 'number') {
      return null;
    }
    const maxAgeMs = SESSION_MAX_AGE_SECONDS * 1000;
    if (Date.now() - parsed.iat > maxAgeMs) {
      return null;
    }
    return parsed.memberId;
  } catch {
    return null;
  }
}

export async function getCurrentViewerId(): Promise<MemberId | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
