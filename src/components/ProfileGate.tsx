'use client';

import { useCallback, useEffect, useState } from 'react';
import { Delete, KeyRound, Lock, Sparkles, X } from 'lucide-react';
import {
  formatBirthdayShort,
  getDaysUntilBirthday,
  getMemberPreposition,
  PALETTES,
  resolveThemeAccent,
} from '@/lib/themes';
import type { MemberId, PublicMember } from '@/lib/types';
import { MemberAvatar } from './MemberAvatar';

interface ProfileGateProps {
  members: PublicMember[];
  targetMember?: PublicMember | null;
  onAuthenticated: (memberId: MemberId) => Promise<void>;
}

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function ProfileGate({ members, targetMember, onAuthenticated }: ProfileGateProps) {
  const [selectedMember, setSelectedMember] = useState<PublicMember | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!selectedMember) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (submitting) return;
      if (/^\d$/.test(event.key)) {
        setError('');
        setPin((prev) => (prev.length < 4 ? prev + event.key : prev));
      } else if (event.key === 'Backspace') {
        setError('');
        setPin((prev) => prev.slice(0, -1));
      } else if (event.key === 'Escape') {
        setSelectedMember(null);
        setPin('');
        setError('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedMember, submitting]);

  const submitPin = useCallback(
    async (member: PublicMember, code: string) => {
      setSubmitting(true);
      setError('');
      try {
        const response = await fetch('/api/auth/pin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ memberId: member.id, pin: code }),
        });
        const data = (await response.json()) as { error?: string };
        if (!response.ok) {
          setError(data.error || 'PIN inválido.');
          setPin('');
          setSubmitting(false);
          return;
        }
        await onAuthenticated(member.id);
      } catch {
        setError('Sem conexão no momento. Tente novamente.');
        setPin('');
        setSubmitting(false);
      }
    },
    [onAuthenticated],
  );

  useEffect(() => {
    if (selectedMember && pin.length === 4 && !submitting) {
      void submitPin(selectedMember, pin);
    }
  }, [pin, selectedMember, submitting, submitPin]);

  const handleDigitClick = (digit: string) => {
    if (submitting || pin.length >= 4) return;
    setError('');
    setPin((prev) => prev + digit);
  };

  return (
    <div className="min-h-screen bg-[#080c19] text-slate-100 flex flex-col justify-between px-4 py-8 sm:px-8">
      <div className="mx-auto w-full max-w-5xl flex-1 flex flex-col justify-center">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-indigo-300 mb-4">
            <Sparkles className="h-3.5 w-3.5" />
            Somnia · Grupo dos 5
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Quem está entrando?
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-400 max-w-xl mx-auto">
            Escolha seu perfil para montar seu cantinho, ver os desejos da galera e manter as
            surpresas em segredo.
          </p>
          {targetMember && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-indigo-400/35 bg-indigo-500/15 px-4 py-1.5 text-xs font-semibold text-indigo-200">
              <span>{targetMember.avatarEmoji}</span>
              <span>
                Você abriu o link do Cantinho {getMemberPreposition(targetMember.id)}{' '}
                <strong>{targetMember.name}</strong> — entre com seu perfil para acessar!
              </span>
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {members.map((member) => {
            const accent = resolveThemeAccent(member.theme);
            const palette = PALETTES[member.theme.palette] ?? PALETTES['noite-astral'];
            const birthdayStr = formatBirthdayShort(member.birthdayDay, member.birthdayMonth);
            const daysLeft = getDaysUntilBirthday(member.birthdayDay, member.birthdayMonth);

            return (
              <button
                key={member.id}
                type="button"
                onClick={() => {
                  setSelectedMember(member);
                  setPin('');
                  setError('');
                }}
                className="group relative flex flex-col items-center text-center rounded-3xl p-6 transition-all duration-200 hover:-translate-y-1 active:scale-[0.98] cursor-pointer"
                style={{
                  background: `linear-gradient(160deg, ${palette.surfaceBg} 0%, #10162b 100%)`,
                  border: `1px solid ${accent.hex}44`,
                  boxShadow: `0 16px 40px -20px ${accent.hex}66`,
                }}
              >
                <div
                  className="absolute inset-x-6 top-0 h-1 rounded-b-full opacity-80 transition-opacity group-hover:opacity-100"
                  style={{ backgroundColor: accent.hex }}
                />

                <MemberAvatar
                  member={member}
                  sizeClass="h-20 w-20"
                  textSizeClass="text-3xl"
                  ringColor={accent.hex}
                />

                <h2 className="mt-4 text-lg font-bold text-white">{member.name}</h2>

                {birthdayStr ? (
                  <p className="mt-1 text-xs font-medium text-slate-300">
                    🎂 {birthdayStr}
                    {daysLeft === 0
                      ? ' · Hoje!'
                      : daysLeft !== null
                        ? ` · ${daysLeft}d`
                        : ''}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-slate-400">Cantinho pessoal</p>
                )}

                <span
                  className="mt-5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor: accent.softHex,
                    color: palette.isDark ? '#e2e8f0' : '#f8fafc',
                    border: `1px solid ${accent.hex}55`,
                  }}
                >
                  {member.hasPin ? (
                    <>
                      <Lock className="h-3 w-3" />
                      PIN de 4 dígitos
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-3 w-3" />
                      1º acesso · Criar PIN
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <footer className="mt-10 text-center text-xs text-slate-500">
        Somnia significa &ldquo;sonhos&rdquo; em latim · Acesso exclusivo para Thiago, Monique,
        Amanda, Lucas e Rafael
      </footer>

      {selectedMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pin-dialog-title"
          onClick={() => {
            if (!submitting) {
              setSelectedMember(null);
              setPin('');
              setError('');
            }
          }}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl border border-slate-700/70 bg-[#11172b] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setSelectedMember(null);
                setPin('');
                setError('');
              }}
              aria-label="Fechar teclado de PIN"
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex flex-col items-center text-center">
              <MemberAvatar
                member={selectedMember}
                sizeClass="h-16 w-16"
                textSizeClass="text-2xl"
              />
              <h3 id="pin-dialog-title" className="mt-3 text-xl font-bold text-white">
                {selectedMember.hasPin
                  ? `Olá, ${selectedMember.name}!`
                  : `Criar PIN ${getMemberPreposition(selectedMember.id)} ${selectedMember.name}`}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                {selectedMember.hasPin
                  ? 'Digite seu PIN de 4 números para entrar.'
                  : 'Escolha 4 números fáceis de lembrar para proteger seu cantinho.'}
              </p>

              <div className="mt-5 flex items-center justify-center gap-3">
                {[0, 1, 2, 3].map((slot) => {
                  const filled = slot < pin.length;
                  return (
                    <div
                      key={slot}
                      className="h-12 w-11 rounded-2xl border flex items-center justify-center text-xl font-bold transition-all"
                      style={{
                        borderColor: filled
                          ? resolveThemeAccent(selectedMember.theme).hex
                          : 'rgba(148,163,184,0.28)',
                        backgroundColor: filled
                          ? resolveThemeAccent(selectedMember.theme).softHex
                          : 'rgba(15,23,42,0.7)',
                      }}
                    >
                      {filled ? '•' : ''}
                    </div>
                  );
                })}
              </div>

              {error ? (
                <p className="mt-3 text-xs font-medium text-rose-400">{error}</p>
              ) : (
                <p className="mt-3 text-xs text-slate-500">
                  {submitting ? 'Verificando...' : 'Toque nos números ou digite no teclado'}
                </p>
              )}

              <div className="mt-5 grid grid-cols-3 gap-2.5 w-full max-w-[260px]">
                {KEYPAD_DIGITS.map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDigitClick(digit)}
                    className="h-13 rounded-2xl bg-slate-800/80 hover:bg-slate-700/80 active:scale-95 text-lg font-bold text-white transition cursor-pointer disabled:opacity-50"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={submitting || pin.length === 0}
                  onClick={() => {
                    setPin('');
                    setError('');
                  }}
                  className="h-13 rounded-2xl bg-slate-800/40 hover:bg-slate-800 text-xs font-semibold text-slate-300 transition cursor-pointer disabled:opacity-40"
                >
                  Limpar
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDigitClick('0')}
                  className="h-13 rounded-2xl bg-slate-800/80 hover:bg-slate-700/80 active:scale-95 text-lg font-bold text-white transition cursor-pointer disabled:opacity-50"
                >
                  0
                </button>
                <button
                  type="button"
                  disabled={submitting || pin.length === 0}
                  onClick={() => {
                    setError('');
                    setPin((prev) => prev.slice(0, -1));
                  }}
                  aria-label="Apagar último dígito"
                  className="h-13 rounded-2xl bg-slate-800/40 hover:bg-slate-800 flex items-center justify-center text-slate-300 transition cursor-pointer disabled:opacity-40"
                >
                  <Delete className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
