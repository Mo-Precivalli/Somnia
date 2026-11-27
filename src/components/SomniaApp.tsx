'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  ArrowRight,
  Cake,
  Gift,
  LayoutGrid,
  LogOut,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ACCENTS,
  formatBirthdayShort,
  getDaysUntilBirthday,
  PALETTES,
} from '@/lib/themes';
import type { MemberId, PublicAppState, PublicMember } from '@/lib/types';
import { MemberAvatar } from './MemberAvatar';
import { MemberSpace } from './MemberSpace';
import { ProfileGate } from './ProfileGate';

interface SomniaAppProps {
  initialState: PublicAppState;
}

export function SomniaApp({ initialState }: SomniaAppProps) {
  const [state, setState] = useState<PublicAppState>(initialState);
  const [selectedView, setSelectedView] = useState<'overview' | MemberId>(
    initialState.viewerId ?? 'overview',
  );
  const [installHelpOpen, setInstallHelpOpen] = useState(false);

  const refreshState = useCallback(async (switchToMember?: MemberId) => {
    const response = await fetch('/api/state', { cache: 'no-store' });
    if (!response.ok) return;
    const nextState = (await response.json()) as PublicAppState;
    setState(nextState);
    if (switchToMember) {
      setSelectedView(switchToMember);
    }
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    await refreshState();
  };

  const currentViewer = useMemo(
    () => state.members.find((m) => m.id === state.viewerId) ?? null,
    [state.members, state.viewerId],
  );

  const upcomingBirthdays = useMemo(() => {
    return state.members
      .map((member) => ({
        member,
        days: getDaysUntilBirthday(member.birthdayDay, member.birthdayMonth),
        short: formatBirthdayShort(member.birthdayDay, member.birthdayMonth),
      }))
      .filter((entry) => entry.days !== null)
      .sort((a, b) => (a.days ?? 999) - (b.days ?? 999));
  }, [state.members]);

  if (!state.viewerId || !currentViewer) {
    return (
      <ProfileGate
        members={state.members}
        onAuthenticated={async (memberId) => {
          await refreshState(memberId);
        }}
      />
    );
  }

  const activeMember: PublicMember | null =
    selectedView === 'overview'
      ? null
      : state.members.find((m) => m.id === selectedView) ?? null;

  return (
    <div className="min-h-screen bg-[#0b1020] text-slate-100">
      {/* Barra de navegação fixa e simétrica */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#0b1020]/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedView('overview')}
              className="flex items-center gap-2 rounded-xl px-2 py-1 hover:bg-slate-800/70 transition cursor-pointer"
            >
              <span className="h-8 w-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-sm font-bold shadow-sm">
                ✦
              </span>
              <span className="font-extrabold tracking-tight text-base sm:text-lg text-white">
                Somnia
              </span>
            </button>
          </div>

          <nav
            aria-label="Cantinhos do grupo"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1"
          >
            <button
              type="button"
              onClick={() => setSelectedView('overview')}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                selectedView === 'overview'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800/80'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Grupo</span>
            </button>

            {state.members.map((member) => {
              const isSelected = selectedView === member.id;
              const accent = ACCENTS[member.theme.accent];
              const isMe = member.id === currentViewer.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => setSelectedView(member.id)}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer"
                  style={
                    isSelected
                      ? { backgroundColor: accent.hex, color: accent.contrastText }
                      : {
                          color: '#cbd5e1',
                          backgroundColor: isMe ? 'rgba(255,255,255,0.06)' : 'transparent',
                        }
                  }
                >
                  <span>{member.avatarEmoji}</span>
                  <span>{member.name}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setInstallHelpOpen(true)}
              title="Como colocar no celular"
              className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-2 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <Smartphone className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Trocar pessoa"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/70 px-2.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Trocar ({currentViewer.name})</span>
            </button>
          </div>
        </div>
      </header>

      {activeMember ? (
        <MemberSpace
          key={activeMember.id}
          owner={activeMember}
          viewerId={currentViewer.id}
          allMembers={state.members}
          items={state.items}
          onRefresh={() => refreshState()}
        />
      ) : (
        <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
          <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#141b33] via-[#10162b] to-[#0d1222] p-6 sm:p-8 shadow-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 px-3 py-1 text-[11px] font-bold text-indigo-300">
                  <Sparkles className="h-3 w-3" />
                  Olá, {currentViewer.name}!
                </span>
                <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Mural dos Sonhos do Grupo
                </h1>
                <p className="mt-1.5 text-sm text-slate-300 max-w-2xl">
                  Entre no seu cantinho para organizar desejos e personalizar seu tema, ou
                  visite os amigos para garantir presentes sem estragar a surpresa.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedView(currentViewer.id)}
                className="shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: ACCENTS[currentViewer.theme.accent].hex }}
              >
                Ir para meu cantinho
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {upcomingBirthdays.length > 0 && (
              <div className="mt-6 pt-5 border-t border-slate-800/80">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-3">
                  <Cake className="h-3.5 w-3.5 text-amber-400" />
                  Próximos aniversários
                </p>
                <div className="flex flex-wrap gap-2">
                  {upcomingBirthdays.map(({ member, days, short }) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => setSelectedView(member.id)}
                      className="inline-flex items-center gap-2 rounded-2xl border border-slate-700/70 bg-slate-900/60 hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 cursor-pointer transition"
                    >
                      <span>{member.avatarEmoji}</span>
                      <span>{member.name}</span>
                      <span className="text-slate-400">· {short}</span>
                      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                        {days === 0 ? 'Hoje!' : `${days}d`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="mt-7">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
              Os 5 Cantinhos
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {state.members.map((member) => {
                const palette = PALETTES[member.theme.palette];
                const accent = ACCENTS[member.theme.accent];
                const memberItems = state.items.filter((i) => i.ownerId === member.id);
                const activeCount = memberItems.filter((i) => !i.isArchived).length;
                const archivedCount = memberItems.filter((i) => i.isArchived).length;
                const isMe = member.id === currentViewer.id;
                const birthdayShort = formatBirthdayShort(
                  member.birthdayDay,
                  member.birthdayMonth,
                );

                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setSelectedView(member.id)}
                    className="group text-left rounded-3xl p-5 transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between cursor-pointer"
                    style={{
                      backgroundColor: palette.surfaceBg,
                      color: palette.textPrimary,
                      border: `1px solid ${accent.hex}55`,
                    }}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <MemberAvatar
                            member={member}
                            sizeClass="h-14 w-14"
                            textSizeClass="text-2xl"
                            ringColor={accent.hex}
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-lg font-extrabold">{member.name}</h3>
                              {isMe && (
                                <span
                                  className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                                  style={{
                                    backgroundColor: accent.softHex,
                                    color: accent.hex,
                                  }}
                                >
                                  Você
                                </span>
                              )}
                            </div>
                            <p
                              className="text-xs mt-0.5"
                              style={{ color: palette.textSecondary }}
                            >
                              {birthdayShort
                                ? `🎂 Aniversário ${birthdayShort}`
                                : 'Sem data de aniversário'}
                            </p>
                          </div>
                        </div>

                        <span
                          className="rounded-xl p-2 transition-transform group-hover:translate-x-0.5"
                          style={{
                            backgroundColor: accent.softHex,
                            color: accent.hex,
                          }}
                        >
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      </div>

                      <p
                        className="mt-4 text-xs leading-relaxed line-clamp-2 min-h-[2.25rem]"
                        style={{ color: palette.textSecondary }}
                      >
                        {member.bio || 'Cantinho pessoal pronto para novos desejos.'}
                      </p>
                    </div>

                    <div
                      className="mt-4 pt-3.5 border-t flex items-center justify-between text-xs font-semibold"
                      style={{ borderColor: palette.borderColor }}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Gift className="h-3.5 w-3.5" style={{ color: accent.hex }} />
                        {activeCount} {activeCount === 1 ? 'item na vitrine' : 'itens na vitrine'}
                      </span>
                      {!isMe && archivedCount > 0 && (
                        <span style={{ color: palette.textSecondary }}>
                          {archivedCount} garantido{archivedCount > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <footer className="mt-10 text-center text-xs text-slate-500">
            Modo de armazenamento:{' '}
            {state.storageMode === 'supabase'
              ? 'Nuvem (Supabase)'
              : 'Local (.data/somnia-db.json)'}{' '}
            · Limpeza automática do arquivo após 60 dias.
          </footer>
        </main>
      )}

      {installHelpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-md rounded-3xl border border-slate-700 bg-[#12182b] p-6 text-slate-100 shadow-2xl">
            <button
              type="button"
              onClick={() => setInstallHelpOpen(false)}
              aria-label="Fechar"
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-indigo-400" />
              Usar o Somnia como App no Celular
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Funciona direto pelo link no navegador, mas também dá para colocar o ícone na
              tela inicial sem precisar de loja de aplicativos:
            </p>

            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-2xl border border-slate-700/70 bg-slate-900/60 p-3.5">
                <p className="font-bold text-white mb-1">🍎 No iPhone (Amanda — Safari)</p>
                <p className="text-slate-300 leading-relaxed">
                  Abra este link no <strong>Safari</strong>, toque no botão{' '}
                  <strong>Compartilhar</strong> (quadrado com seta para cima) e escolha{' '}
                  <strong>&ldquo;Adicionar à Tela de Início&rdquo;</strong>.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-700/70 bg-slate-900/60 p-3.5">
                <p className="font-bold text-white mb-1">🤖 No Android (Chrome)</p>
                <p className="text-slate-300 leading-relaxed">
                  Abra no <strong>Google Chrome</strong>, toque nos <strong>3 pontinhos</strong>{' '}
                  no canto superior direito e selecione{' '}
                  <strong>&ldquo;Instalar aplicativo&rdquo;</strong> ou{' '}
                  <strong>&ldquo;Adicionar à tela inicial&rdquo;</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
