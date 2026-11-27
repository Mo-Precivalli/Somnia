import { NextResponse } from 'next/server';
import {
  createPinRateLimiter,
  hashPin,
  isMemberId,
  isValidPin,
  verifyPin,
} from '@/lib/domain';
import {
  createSessionToken,
  getCurrentViewerId,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from '@/lib/session';
import { getMemberById, saveMember } from '@/lib/store';

const pinRateLimiter = createPinRateLimiter(5, 120_000);

function getClientKey(request: Request, memberId: string): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || request.headers.get('x-real-ip') || 'local';
  return `${ip}:${memberId}`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      memberId?: unknown;
      pin?: unknown;
      newPin?: unknown;
    };

    if (!isMemberId(body.memberId)) {
      return NextResponse.json({ error: 'Integrante inválido.' }, { status: 400 });
    }

    if (!isValidPin(body.pin)) {
      return NextResponse.json(
        { error: 'O PIN precisa ter exatamente 4 números.' },
        { status: 400 },
      );
    }

    const rateKey = getClientKey(request, body.memberId);
    const rateStatus = pinRateLimiter.checkAllowed(rateKey);
    if (!rateStatus.allowed) {
      return NextResponse.json(
        {
          error: `Muitas tentativas incorretas. Aguarde ${rateStatus.retryAfterSeconds}s e tente de novo.`,
        },
        { status: 429 },
      );
    }

    const member = await getMemberById(body.memberId);
    if (!member) {
      return NextResponse.json({ error: 'Perfil não encontrado.' }, { status: 404 });
    }

    const nowIso = new Date().toISOString();

    if (!member.pinHash) {
      await saveMember({
        ...member,
        pinHash: hashPin(member.id, body.pin),
        updatedAt: nowIso,
      });
    } else {
      const matches = verifyPin(member.id, body.pin, member.pinHash);
      if (!matches) {
        pinRateLimiter.recordFailure(rateKey);
        return NextResponse.json({ error: 'PIN incorreto. Tente novamente.' }, { status: 401 });
      }

      if (body.newPin !== undefined) {
        const currentViewer = await getCurrentViewerId();
        if (currentViewer !== member.id) {
          return NextResponse.json(
            { error: 'Entre no seu perfil antes de alterar o PIN.' },
            { status: 403 },
          );
        }
        if (!isValidPin(body.newPin)) {
          return NextResponse.json(
            { error: 'O novo PIN precisa ter exatamente 4 números.' },
            { status: 400 },
          );
        }
        await saveMember({
          ...member,
          pinHash: hashPin(member.id, body.newPin),
          updatedAt: nowIso,
        });
      }
    }

    pinRateLimiter.reset(rateKey);

    const response = NextResponse.json({ ok: true, memberId: member.id });
    response.cookies.set(SESSION_COOKIE_NAME, createSessionToken(member.id), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    return response;
  } catch (error) {
    console.error('Erro em POST /api/auth/pin:', error);
    return NextResponse.json(
      { error: 'Não foi possível validar o PIN agora.' },
      { status: 500 },
    );
  }
}
