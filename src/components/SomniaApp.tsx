'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGrid, LogOut, RefreshCw, Smartphone, X } from 'lucide-react';
import { isClientMemberId, PALETTES, resolveThemeAccent } from '@/lib/themes';
import type { MemberId, PublicAppState, PublicMember } from '@/lib/types';
import { GroupOverview } from './GroupOverview';
import { MemberSpace } from './MemberSpace';
import { ProfileGate } from './ProfileGate';

interface SomniaAppProps {
  initialState: PublicAppState;
  initialView?: 'overview' | MemberId;
}

const AUTO_SYNC_INTERVAL_MS = 20_000;

function readViewFromLocation(): 'overview' | MemberId {
  if (typeof window === 'undefined') return 'overview';
  const match = window.location.pathname.match(/^\/cantinho\/([^/]+)\/?$/);
  if (match && isClientMemberId(match[1])) {
    return match[1];
  }
  const params = new URLSearchParams(window.location.search);
  const queryMember = params.get('cantinho');
  if (queryMember && isClientMemberId(queryMember)) {
    return queryMember;
  }
  return 'overview';
}

export function SomniaApp({ initialState, initialView = 'overview' }: SomniaAppProps) {
  const [state, setState] = useState<PublicAppState>(initialState);
  const [selectedView, setSelectedView] = useState<'overview' | MemberId>(initialView);
  const [pendingChatItemId, setPendingChatItemId] = useState<string | null>(null);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [copiedMyLink, setCopiedMyLink] = useState(false);
  const lastSyncRef = useRef<number>(Date.now());
  const stateSignatureRef = useRef<string>(JSON.stringify(initialState));

  const navigateToView = useCallback((nextView: 'overview' | MemberId) => {
    setSelectedView(nextView);
    if (typeof window === 'undefined') return;
    const targetPath = nextView === 'overview' ? '/' : `/cantinho/${nextView}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ view: nextView }, '', targetPath);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPendingChatItemId(null);
      setSelectedView(readViewFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!installHelpOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        setInstallHelpOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [installHelpOpen]);

  const refreshState = useCallback(
    async (options?: { switchToView?: 'overview' | MemberId; silent?: boolean }) => {
      const silent = options?.silent ?? false;
      if (!silent) setSyncing(true);
      try {
        const response = await fetch('/api/state', { cache: 'no-store' });
        if (!response.ok) return;
        const nextState = (await response.json()) as PublicAppState;
        lastSyncRef.current = Date.now();
        const signature = JSON.stringify(nextState);
        if (signature !== stateSignatureRef.current) {
          stateSignatureRef.current = signature;
          setState(nextState);
        }
        if (options?.switchToView) {
          navigateToView(options.switchToView);
        }
      } finally {
        if (!silent) setSyncing(false);
      }
    },
    [navigateToView],
  );

  // Sincronização autônoma: polling periódico + atualização ao voltar para a aba
  useEffect(() => {
    if (!state.viewerId) return;

    const maybeSync = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastSyncRef.current < 8_000) return;
      void refreshState({ silent: true });
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      void refreshState({ silent: true });
    }, AUTO_SYNC_INTERVAL_MS);

    window.addEventListener('focus', maybeSync);
    document.addEventListener('visibilitychange', maybeSync);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', maybeSync);
      document.removeEventListener('visibilitychange', maybeSync);
    };
  }, [refreshState, state.viewerId]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setPendingChatItemId(null);
    await refreshState();
  };

  const currentViewer = useMemo(
    () => state.members.find((m) => m.id === state.viewerId) ?? null,
    [state.members, state.viewerId],
  );

  const requestedTargetMember = useMemo(
    () =>
      initialView !== 'overview'
        ? state.members.find((m) => m.id === initialView) ?? null
        : null,
    [initialView, state.members],
  );

  if (!state.viewerId || !currentViewer) {
    return (
      <ProfileGate
        members={state.members}
        targetMember={requestedTargetMember}
        onAuthenticated={async () => {
          // Se entrou por um link direto /cantinho/[id], vai direto a ele; senão vai à Home Grupo
          await refreshState({ switchToView: initialView });
        }}
      />
    );
  }

  const activeMember: PublicMember | null =
    selectedView === 'overview'
      ? null
      : state.members.find((m) => m.id === selectedView) ?? null;

  // Tema da barra superior/inferior acompanha o espaço atual (cantinho visitado ou seu tema na Home)
  const chromeTheme = activeMember?.theme ?? currentViewer.theme;
  const chromePalette = PALETTES[chromeTheme.palette] ?? PALETTES['noite-astral'];
  const chromeAccent = resolveThemeAccent(chromeTheme);
  const viewerAccent = resolveThemeAccent(currentViewer.theme);

  const handleCopyMyLink = async () => {
    const shareUrl = `${window.location.origin}/cantinho/${currentViewer.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedMyLink(true);
      window.setTimeout(() => setCopiedMyLink(false), 2400);
    } catch {
      // fallback silencioso
    }
  };

  return (
    <div
      className="min-h-screen transition-colors duration-300"
      style={{
        backgroundColor: chromePalette.pageBg,
        color: chromePalette.textPrimary,
      }}
    >
      {/* Barra superior responsiva seguindo o tema atual */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-300"
        style={{
          backgroundColor: chromePalette.isDark
            ? `${chromePalette.surfaceBg}e6`
            : `${chromePalette.surfaceBg}eb`,
          borderColor: chromePalette.borderColor,
          color: chromePalette.textPrimary,
        }}
      >
        <div className="mx-auto max-w-6xl px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigateToView('overview')}
              className="flex items-center gap-2 rounded-xl px-2 py-1 hover:opacity-85 transition cursor-pointer"
            >
              <span
                className="h-8 w-8 rounded-xl flex items-center justify-center text-sm font-bold shadow-sm"
                style={{
                  backgroundColor: chromeAccent.hex,
                  color: chromeAccent.contrastText,
                }}
              >
                ✦
              </span>
              <span className="font-extrabold tracking-tight text-base sm:text-lg">Somnia</span>
            </button>
          </div>

          {/* Navegação no desktop/tablet */}
          <nav aria-label="Cantinhos do grupo" className="hidden md:flex items-center gap-1 py-1">
            <button
              type="button"
              onClick={() => navigateToView('overview')}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer"
              style={
                selectedView === 'overview'
                  ? { backgroundColor: chromeAccent.hex, color: chromeAccent.contrastText }
                  : { color: chromePalette.textSecondary }
              }
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Grupo</span>
            </button>

            {state.members.map((member) => {
              const isSelected = selectedView === member.id;
              const accent = resolveThemeAccent(member.theme);
              const isMe = member.id === currentViewer.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    setPendingChatItemId(null);
                    navigateToView(member.id);
                  }}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer"
                  style={
                    isSelected
                      ? { backgroundColor: accent.hex, color: accent.contrastText }
                      : {
                          color: chromePalette.textPrimary,
                          backgroundColor: isMe ? chromePalette.surfaceMutedBg : 'transparent',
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
              onClick={() => void refreshState()}
              disabled={syncing}
              title="Sincronizar novidades agora"
              className="rounded-xl p-2 transition hover:opacity-85 cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: chromePalette.surfaceMutedBg,
                border: `1px solid ${chromePalette.borderColor}`,
                color: chromePalette.textPrimary,
              }}
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setInstallHelpOpen(true)}
              title="Como colocar no celular"
              className="rounded-xl p-2 transition hover:opacity-85 cursor-pointer"
              style={{
                backgroundColor: chromePalette.surfaceMutedBg,
                border: `1px solid ${chromePalette.borderColor}`,
                color: chromePalette.textPrimary,
              }}
            >
              <Smartphone className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title={`Logado como ${currentViewer.name}. Clique para trocar de perfil`}
              className="inline-flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: chromePalette.surfaceMutedBg,
                border: `1px solid ${viewerAccent.hex}66`,
                color: chromePalette.textPrimary,
              }}
            >
              <span
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[11px] font-bold"
                style={{
                  backgroundColor: viewerAccent.softHex,
                  color: viewerAccent.hex,
                }}
              >
                <span>{currentViewer.avatarEmoji}</span>
                <span>Você: {currentViewer.name}</span>
              </span>
              <span
                className="hidden sm:inline-flex items-center gap-1"
                style={{ color: chromePalette.textSecondary }}
              >
                <LogOut className="h-3.5 w-3.5" />
                Trocar
              </span>
              <LogOut
                className="h-3.5 w-3.5 sm:hidden"
                style={{ color: chromePalette.textSecondary }}
              />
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
          initialChatItemId={pendingChatItemId}
          onClearInitialChat={() => setPendingChatItemId(null)}
          onRefresh={() => refreshState()}
        />
      ) : (
        <GroupOverview
          currentViewer={currentViewer}
          members={state.members}
          items={state.items}
          storageMode={state.storageMode}
          copiedMyLink={copiedMyLink}
          onCopyMyLink={() => void handleCopyMyLink()}
          onOpenMember={(memberId) => {
            setPendingChatItemId(null);
            navigateToView(memberId);
          }}
          onOpenChat={(ownerId, itemId) => {
            setPendingChatItemId(itemId);
            navigateToView(ownerId);
          }}
        />
      )}

      {/* Barra inferior fixa exclusiva para celular seguindo o tema */}
      <nav
        aria-label="Navegação rápida no celular"
        className="fixed bottom-0 inset-x-0 z-40 md:hidden border-t backdrop-blur-md px-1.5 py-1.5 transition-colors duration-300"
        style={{
          backgroundColor: chromePalette.isDark
            ? `${chromePalette.surfaceBg}f2`
            : `${chromePalette.surfaceBg}f5`,
          borderColor: chromePalette.borderColor,
        }}
      >
        <div className="grid grid-cols-6 gap-1">
          <button
            type="button"
            onClick={() => navigateToView('overview')}
            className="flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-bold transition cursor-pointer"
            style={
              selectedView === 'overview'
                ? { backgroundColor: chromeAccent.hex, color: chromeAccent.contrastText }
                : { color: chromePalette.textSecondary }
            }
          >
            <LayoutGrid className="h-4 w-4 mb-0.5" />
            <span>Grupo</span>
          </button>

          {state.members.map((member) => {
            const isSelected = selectedView === member.id;
            const accent = resolveThemeAccent(member.theme);
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => {
                  setPendingChatItemId(null);
                  navigateToView(member.id);
                }}
                className="flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-bold transition cursor-pointer"
                style={
                  isSelected
                    ? { backgroundColor: accent.hex, color: accent.contrastText }
                    : { color: chromePalette.textPrimary }
                }
              >
                <span className="text-sm leading-none mb-0.5">{member.avatarEmoji}</span>
                <span className="truncate max-w-[52px]">{member.name}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {installHelpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setInstallHelpOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-3xl border border-slate-700 bg-[#12182b] p-6 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setInstallHelpOpen(false)}
              aria-label="Fechar"
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Smartphone className="h-5 w-5" style={{ color: chromeAccent.hex }} />
              Usar o Somnia como App no Celular
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Funciona direto pelo link no navegador, mas também dá para colocar o ícone na tela
              inicial sem precisar de loja de aplicativos:
            </p>

            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-2xl border border-slate-700/70 bg-slate-900/60 p-3.5">
                <p className="font-bold text-white mb-1">🍎 No iPhone / iPad (Safari)</p>
                <p className="text-slate-300 leading-relaxed">
                  Abra este link no <strong>Safari</strong>, toque no botão{' '}
                  <strong>Compartilhar</strong> (quadrado com seta para cima) e escolha{' '}
                  <strong>&ldquo;Adicionar à Tela de Início&rdquo;</strong>.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-700/70 bg-slate-900/60 p-3.5">
                <p className="font-bold text-white mb-1">🤖 No Android (Chrome)</p>
                <p className="text-slate-300 leading-relaxed">
                  Abra no <strong>Google Chrome</strong>, toque nos <strong>3 pontinhos</strong> no
                  canto superior direito e selecione{' '}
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
