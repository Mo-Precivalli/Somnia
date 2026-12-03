'use client';

import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  AlertTriangle,
  ClipboardPaste,
  CloudUpload,
  Eye,
  EyeOff,
  ImagePlus,
  KeyRound,
  Loader2,
  UserRound,
  X,
} from 'lucide-react';
import {
  isExternalMirrorableUrl,
  mirrorExternalImageUrl,
  uploadCompressedImage,
} from '@/lib/image-client';
import { getContrastTextColor, MONTH_NAMES_PT, parseCommaTags } from '@/lib/themes';
import type { PublicMember } from '@/lib/types';
import { StyledSelect } from './StyledSelect';

interface PersonalInfoModalProps {
  member: PublicMember;
  accentHex: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

const AVATAR_EMOJIS = ['🌙', '✨', '🌊', '🌸', '🌿', '☀️', '🎧', '📚', '🎮', '☕', '🐾', '🎨'];

export function PersonalInfoModal({
  member,
  accentHex,
  onClose,
  onSaved,
}: PersonalInfoModalProps) {
  const [name, setName] = useState(member.name);
  const [birthdayDay, setBirthdayDay] = useState(
    member.birthdayDay ? String(member.birthdayDay) : '',
  );
  const [birthdayMonth, setBirthdayMonth] = useState(
    member.birthdayMonth ? String(member.birthdayMonth) : '',
  );
  const [bio, setBio] = useState(member.bio);
  const [avatarEmoji, setAvatarEmoji] = useState(member.avatarEmoji);
  const [avatarUrl, setAvatarUrl] = useState(member.avatarUrl);
  const [clothingSize, setClothingSize] = useState(member.clothingSize);
  const [shoeSize, setShoeSize] = useState(member.shoeSize);
  const [sizingDetails, setSizingDetails] = useState(member.sizingDetails);
  const [favoriteThings, setFavoriteThings] = useState(member.favoriteThings);
  const [avoidThings, setAvoidThings] = useState(member.avoidThings);
  const [quickTreats, setQuickTreats] = useState(member.quickTreats);
  const [favoriteUniverses, setFavoriteUniverses] = useState(member.favoriteUniverses);

  // Troca opcional de PIN
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [showCurrentPin, setShowCurrentPin] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarHint, setAvatarHint] = useState('');
  const [avatarPreviewError, setAvatarPreviewError] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const accentContrastText = getContrastTextColor(accentHex);

  useEffect(() => {
    setAvatarPreviewError(false);
  }, [avatarUrl]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose, saving]);

  const processAvatarBlob = useCallback(async (blob: Blob, sourceLabel: string) => {
    setError('');
    setUploadingAvatar(true);
    setAvatarHint('Otimizando foto de perfil...');
    try {
      const { url, storedInCloud } = await uploadCompressedImage(blob, 420, 0.82, '#0f172a');
      setAvatarUrl(url);
      setAvatarPreviewError(false);
      setAvatarHint(
        storedInCloud
          ? `${sourceLabel} salva na nuvem! Todos os amigos conseguem ver.`
          : `${sourceLabel} otimizada e pronta!`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar foto.');
      setAvatarHint('');
    } finally {
      setUploadingAvatar(false);
    }
  }, []);

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            event.preventDefault();
            event.stopImmediatePropagation();
            void processAvatarBlob(blob, 'Imagem colada (Ctrl+V)');
            return;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste, true);
    return () => window.removeEventListener('paste', handlePaste, true);
  }, [processAvatarBlob]);

  const handleAvatarUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await processAvatarBlob(file, 'Foto');
    event.target.value = '';
  };

  const handleMirrorAvatarUrl = async () => {
    if (!isExternalMirrorableUrl(avatarUrl)) return;
    setError('');
    setUploadingAvatar(true);
    setAvatarHint('Copiando imagem externa para a nuvem do Somnia...');
    try {
      const result = await mirrorExternalImageUrl(avatarUrl);
      if (result.mirrored) {
        setAvatarUrl(result.url);
        setAvatarPreviewError(false);
        setAvatarHint('Foto fixada na nuvem! Agora ela não quebra para ninguém.');
      } else {
        setAvatarHint(
          result.message ||
            'O site externo bloqueou a cópia automática. Use "Enviar foto" ou Ctrl+V.',
        );
      }
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      if ((currentPin && !newPin) || (!currentPin && newPin)) {
        setError('Para trocar o PIN, preencha o PIN atual e o novo PIN (4 números).');
        setSaving(false);
        return;
      }

      if (currentPin && newPin) {
        const pinResponse = await fetch('/api/auth/pin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            memberId: member.id,
            pin: currentPin,
            newPin,
          }),
        });
        const pinData = (await pinResponse.json()) as { error?: string };
        if (!pinResponse.ok) {
          setError(pinData.error || 'Não foi possível atualizar o PIN.');
          setSaving(false);
          return;
        }
      }

      let finalAvatarUrl = avatarUrl.trim();
      if (isExternalMirrorableUrl(finalAvatarUrl)) {
        const mirrored = await mirrorExternalImageUrl(finalAvatarUrl);
        if (mirrored.mirrored) {
          finalAvatarUrl = mirrored.url;
          setAvatarUrl(mirrored.url);
        }
      }

      const response = await fetch(`/api/members/${member.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          birthdayDay: birthdayDay ? Number(birthdayDay) : null,
          birthdayMonth: birthdayMonth ? Number(birthdayMonth) : null,
          bio: bio.trim(),
          avatarEmoji,
          avatarUrl: finalAvatarUrl,
          clothingSize: clothingSize.trim(),
          shoeSize: shoeSize.trim(),
          sizingDetails: sizingDetails.trim(),
          favoriteThings: favoriteThings.trim(),
          avoidThings: avoidThings.trim(),
          quickTreats: quickTreats.trim(),
          favoriteUniverses: favoriteUniverses.trim(),
        }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || 'Erro ao salvar sua ficha.');
        setSaving(false);
        return;
      }

      await onSaved();
      onClose();
    } catch {
      setError('Sem conexão no momento. Tente novamente.');
      setSaving(false);
    }
  };

  const preferenceFields = [
    {
      id: 'favoriteThings',
      label: 'Curto muito (separe por vírgula)',
      value: favoriteThings,
      onChange: setFavoriteThings,
      placeholder: 'Ex: Cores lilás e azul claro (pastel), gatos, papelaria fofa, luminárias...',
      chipBg: 'rgba(139, 92, 246, 0.16)',
      chipBorder: 'rgba(139, 92, 246, 0.35)',
    },
    {
      id: 'avoidThings',
      label: 'Melhor evitar / alergias (separe por vírgula)',
      value: avoidThings,
      onChange: setAvoidThings,
      placeholder: 'Ex: Cor rosa, perfume muito doce, amendoim, tecidos sintéticos...',
      chipBg: 'rgba(244, 63, 94, 0.14)',
      chipBorder: 'rgba(244, 63, 94, 0.32)',
    },
    {
      id: 'quickTreats',
      label: 'Mimos coringas · Não tem erro (separe por vírgula)',
      value: quickTreats,
      onChange: setQuickTreats,
      placeholder: 'Ex: Chaveiros, coisinhas de gatinho, chocolate amargo, café especial, vale Steam...',
      chipBg: 'rgba(245, 158, 11, 0.14)',
      chipBorder: 'rgba(245, 158, 11, 0.32)',
    },
    {
      id: 'favoriteUniverses',
      label: 'Coleções, jogos e universos (separe por vírgula)',
      value: favoriteUniverses,
      onChange: setFavoriteUniverses,
      placeholder: 'Ex: Hatsune Miku, Persona, Hollow Knight, Kingdom Hearts, Studio Ghibli...',
      chipBg: 'rgba(99, 102, 241, 0.16)',
      chipBorder: 'rgba(99, 102, 241, 0.35)',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-slate-700/70 bg-[#12182b] text-slate-100 p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <UserRound className="h-4 w-4" style={{ color: accentHex }} />
            Minha Ficha Simples
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-full p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="text-xs text-slate-400 mb-4">
          Só o básico para ajudar os amigos a acertarem no presente — deixe em branco o que não
          quiser preencher.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Nome ou apelido
              </label>
              <input
                type="text"
                maxLength={28}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Aniversário (dia / mês)
              </label>
              <div className="flex gap-2 items-stretch">
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={birthdayDay}
                  onChange={(e) => setBirthdayDay(e.target.value)}
                  placeholder="Dia"
                  className="w-20 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-400"
                />
                <StyledSelect
                  ariaLabel="Mês do aniversário"
                  value={birthdayMonth}
                  onChange={setBirthdayMonth}
                  accentHex={accentHex}
                  options={[
                    { value: '', label: 'Mês' },
                    ...MONTH_NAMES_PT.map((label, idx) => ({
                      value: String(idx + 1),
                      label,
                    })),
                  ]}
                  className="flex-1"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Frase curta do cantinho
            </label>
            <input
              type="text"
              maxLength={110}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Uma frase que resuma seu momento ou estilo..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Tamanho de roupa
              </label>
              <input
                type="text"
                maxLength={24}
                value={clothingSize}
                onChange={(e) => setClothingSize(e.target.value)}
                placeholder="Ex: M ou G"
                className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Calçado
              </label>
              <input
                type="text"
                maxLength={16}
                value={shoeSize}
                onChange={(e) => setShoeSize(e.target.value)}
                placeholder="Ex: 37 ou 41"
                className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Detalhes adicionais de medidas e acessórios (separe por vírgula)
            </label>
            <input
              type="text"
              maxLength={1000}
              value={sizingDetails}
              onChange={(e) => setSizingDetails(e.target.value)}
              placeholder="Ex: Camiseta larga/unissex, anel aro 16, prefiro bijuteria prata"
              className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
            />
            {parseCommaTags(sizingDetails).length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {parseCommaTags(sizingDetails).map((tag, idx) => (
                  <span
                    key={`sizing-${idx}`}
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-medium text-slate-100"
                    style={{
                      backgroundColor: 'rgba(139, 92, 246, 0.16)',
                      border: '1px solid rgba(139, 92, 246, 0.35)',
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 4 campos amplos sem limite de texto e com prévia das tags */}
          <div className="space-y-3.5">
            {preferenceFields.map((field) => {
              const tags = parseCommaTags(field.value);
              return (
                <div
                  key={field.id}
                  className="rounded-2xl border border-slate-700/70 bg-slate-900/40 p-3.5"
                >
                  <label
                    htmlFor={field.id}
                    className="block text-xs font-semibold text-slate-200 mb-2"
                  >
                    {field.label}
                  </label>
                  <textarea
                    id={field.id}
                    rows={3}
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    placeholder={field.placeholder}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 resize-y"
                  />
                  {tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {tags.map((tag, idx) => (
                        <span
                          key={`${field.id}-${idx}`}
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-medium text-slate-100"
                          style={{
                            backgroundColor: field.chipBg,
                            border: `1px solid ${field.chipBorder}`,
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Avatar (ícone, link, upload ou Ctrl+V)
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {AVATAR_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    setAvatarEmoji(emoji);
                    setAvatarUrl('');
                    setAvatarHint('');
                  }}
                  className="h-9 w-9 rounded-xl border text-lg flex items-center justify-center cursor-pointer transition"
                  style={{
                    borderColor:
                      !avatarUrl && avatarEmoji === emoji
                        ? accentHex
                        : 'rgba(148,163,184,0.2)',
                    backgroundColor:
                      !avatarUrl && avatarEmoji === emoji
                        ? `${accentHex}33`
                        : 'rgba(15,23,42,0.5)',
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="Cole o link da foto ou aperte Ctrl+V →"
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
              <div className="flex gap-2 shrink-0">
                {isExternalMirrorableUrl(avatarUrl) && (
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={handleMirrorAvatarUrl}
                    title="Copiar esta imagem externa para a nuvem do Somnia para ninguém ver link quebrado"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border bg-slate-900/80 hover:bg-slate-800 px-3 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
                    style={{ borderColor: accentHex, color: accentHex }}
                  >
                    <CloudUpload className="h-3.5 w-3.5" />
                    Fixar na nuvem
                  </button>
                )}
                <label className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-100 cursor-pointer">
                  {uploadingAvatar ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="h-3.5 w-3.5" />
                  )}
                  {uploadingAvatar ? 'Enviando...' : 'Enviar foto'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingAvatar}
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <p className="mt-1.5 text-[11px] text-slate-400 flex items-center gap-1.5">
              <ClipboardPaste className="h-3.5 w-3.5 shrink-0" style={{ color: accentHex }} />
              {avatarHint ||
                'Dica: envie uma foto (.jpg, .png, .webp) ou cole um print direto com Ctrl+V.'}
            </p>

            {avatarUrl && (
              <div className="mt-2.5 relative flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900/70 p-3">
                <div
                  className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 bg-slate-950 flex items-center justify-center"
                  style={{ borderColor: accentHex }}
                >
                  {avatarPreviewError ? (
                    <AlertTriangle className="h-6 w-6 text-amber-400" />
                  ) : (
                    <img
                      src={avatarUrl}
                      alt="Prévia do avatar"
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarPreviewError(true)}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1 pr-20">
                  <p className="text-xs font-semibold text-slate-200">
                    {avatarPreviewError
                      ? 'Este link bloqueou a exibição'
                      : 'Prévia do avatar'}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                    {avatarPreviewError
                      ? 'Se outros amigos não virem a foto, use "Enviar foto" ou cole um print com Ctrl+V.'
                      : 'Assim sua foto aparecerá no cabeçalho e na barra de amigos.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAvatarUrl('');
                    setAvatarHint('');
                    setAvatarPreviewError(false);
                  }}
                  className="absolute right-2.5 top-2.5 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-black cursor-pointer"
                >
                  Remover foto
                </button>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-700/70 bg-slate-900/50 p-3.5">
            <p className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mb-2">
              <KeyRound className="h-3.5 w-3.5" style={{ color: accentHex }} />
              Trocar PIN (opcional)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="relative">
                <input
                  type={showCurrentPin ? 'text' : 'password'}
                  inputMode="numeric"
                  autoComplete="current-password"
                  maxLength={4}
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="PIN atual (••••)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/80 pl-3 pr-9 py-2 text-xs tracking-widest placeholder:tracking-normal text-white focus:outline-none focus:border-indigo-400"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPin((v) => !v)}
                  aria-label={showCurrentPin ? 'Ocultar PIN atual' : 'Visualizar PIN atual'}
                  title={showCurrentPin ? 'Ocultar PIN atual' : 'Visualizar PIN atual'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showCurrentPin ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              <div className="relative">
                <input
                  type={showNewPin ? 'text' : 'password'}
                  inputMode="numeric"
                  autoComplete="new-password"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="Novo PIN (4 dígitos)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/80 pl-3 pr-9 py-2 text-xs tracking-widest placeholder:tracking-normal text-white focus:outline-none focus:border-indigo-400"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPin((v) => !v)}
                  aria-label={showNewPin ? 'Ocultar novo PIN' : 'Visualizar novo PIN'}
                  title={showNewPin ? 'Ocultar novo PIN' : 'Visualizar novo PIN'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showNewPin ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {error && <p className="text-xs font-medium text-rose-400">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || uploadingAvatar}
              className="rounded-xl px-5 py-2.5 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: accentHex, color: accentContrastText }}
            >
              {saving ? 'Salvando...' : 'Salvar ficha'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
