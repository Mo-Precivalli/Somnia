'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Lock, MessageSquareHeart, Send, Trash2, X } from 'lucide-react';
import {
  formatChatTime,
  getContrastTextColor,
  hexToSoftRgba,
  parseSecretChat,
  resolveThemeAccent,
} from '@/lib/themes';
import type { MemberId, PublicMember, PublicWishlistItem } from '@/lib/types';

interface SecretChatModalProps {
  item: PublicWishlistItem | null;
  owner: PublicMember;
  viewerId: MemberId;
  allMembers: PublicMember[];
  accentHex: string;
  busy: boolean;
  onClose: () => void;
  onSendMessage: (text: string) => Promise<boolean>;
  onDeleteMessage: (msgId: string) => Promise<boolean>;
}

export function SecretChatModal({
  item,
  owner,
  viewerId,
  allMembers,
  accentHex,
  busy,
  onClose,
  onSendMessage,
  onDeleteMessage,
}: SecretChatModalProps) {
  const [draft, setDraft] = useState('');
  const listEndRef = useRef<HTMLDivElement>(null);

  const memberMap = useMemo(
    () => new Map(allMembers.map((m) => [m.id, m])),
    [allMembers],
  );

  const messages = useMemo(
    () => (item ? parseSecretChat(item.secretNote) : []),
    [item],
  );

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [busy, item, onClose]);

  useEffect(() => {
    if (!item) return;
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [item, messages.length]);

  if (!item) return null;

  const submitCurrentDraft = async () => {
    const trimmed = draft.trim();
    if (!trimmed || busy) return;
    const ok = await onSendMessage(trimmed);
    if (ok) {
      setDraft('');
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await submitCurrentDraft();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="secret-chat-title"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        className="flex flex-col w-full max-w-lg max-h-[86vh] rounded-t-3xl sm:rounded-3xl border border-slate-700/80 bg-[#12182b] text-slate-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="shrink-0 px-5 pt-4 pb-3 border-b border-slate-800 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3
              id="secret-chat-title"
              className="text-base font-bold text-white flex items-center gap-2"
            >
              <Lock className="h-4 w-4 shrink-0" style={{ color: accentHex }} />
              <span className="truncate">Chat da Vaquinha &amp; Segredos</span>
            </h3>
            <p className="mt-1 text-xs text-slate-400 truncate">
              Item: <strong className="text-slate-200">{item.title}</strong> · Invisível para{' '}
              <strong>{owner.name}</strong>
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-full p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Histórico de mensagens */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3 bg-[#0d1323]/60">
          {messages.length === 0 ? (
            <div className="py-8 text-center">
              <MessageSquareHeart
                className="h-8 w-8 mx-auto opacity-60"
                style={{ color: accentHex }}
              />
              <p className="mt-2 text-xs font-semibold text-slate-300">
                Nenhuma mensagem ainda por aqui
              </p>
              <p className="mt-1 text-[11px] text-slate-400 max-w-xs mx-auto">
                Combine uma vaquinha, valor de cada um ou onde comprar — {owner.name} nunca vê
                este chat!
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.authorId === viewerId;
              const author = msg.authorId ? memberMap.get(msg.authorId) : null;
              const authorColor = author ? resolveThemeAccent(author.theme).hex : accentHex;
              const timeLabel = formatChatTime(msg.createdAt);
              const canDelete = msg.authorId === viewerId || msg.authorId === null;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] text-slate-400 px-1">
                    {author ? (
                      <>
                        <span>{author.avatarEmoji}</span>
                        <span className="font-bold" style={{ color: authorColor }}>
                          {isMine ? 'Você' : author.name}
                        </span>
                      </>
                    ) : (
                      <span className="font-semibold text-slate-300">Recado do grupo</span>
                    )}
                    {timeLabel && <span>· {timeLabel}</span>}
                  </div>

                  <div
                    className="group relative max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words"
                    style={
                      isMine
                        ? {
                            backgroundColor: hexToSoftRgba(accentHex, 0.22),
                            border: `1px solid ${accentHex}66`,
                            color: '#f8fafc',
                          }
                        : {
                            backgroundColor: 'rgba(30, 41, 59, 0.85)',
                            border: '1px solid rgba(71, 85, 105, 0.55)',
                            color: '#f1f5f9',
                          }
                    }
                  >
                    <div className="flex items-start gap-2">
                      <span className="flex-1">{msg.text}</span>
                      {canDelete && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onDeleteMessage(msg.id)}
                          title="Apagar esta mensagem"
                          aria-label="Apagar mensagem"
                          className="shrink-0 rounded-lg p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 transition cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={listEndRef} />
        </div>

        {/* Envio de nova mensagem */}
        <form
          onSubmit={handleSubmit}
          className="shrink-0 border-t border-slate-800 bg-[#12182b] p-4 flex items-end gap-2"
        >
          <textarea
            rows={2}
            maxLength={300}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void submitCurrentDraft();
              }
            }}
            placeholder="Escreva no chat secreto... (Enter envia)"
            className="flex-1 rounded-xl border border-slate-700 bg-slate-900/75 px-3 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 resize-none"
          />
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold cursor-pointer transition disabled:opacity-45"
            style={{
              backgroundColor: accentHex,
              color: getContrastTextColor(accentHex),
            }}
          >
            <Send className="h-3.5 w-3.5" />
            Enviar
          </button>
        </form>
      </div>
    </div>
  );
}
