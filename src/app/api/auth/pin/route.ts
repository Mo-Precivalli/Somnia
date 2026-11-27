import { NextResponse } from 'next/server';
import { hashPin, isMemberId, isValidPin, verifyPin } from '@/lib/domain';
import {
  createSessionToken,
  getCurrentViewerId,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from '@/lib/session';
import { getMemberById, saveMember } from '@/lib/store';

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

    const member = await getMemberById(body.memberId);
    if (!member) {
      return NextResponse.json({ error: 'Perfil não encontrado.' }, { status: 404 });
    }

    const nowIso = new Date().toISOString();

    if (!member.pinHash) {
      // Primeiro acesso: define o PIN inicial do integrante
      await saveMember({
        ...member,
        pinHash: hashPin(member.id, body.pin),
        updatedAt: nowIso,
      });
    } else {
      const matches = verifyPin(member.id, body.pin, member.pinHash);
      if (!matches) {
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
