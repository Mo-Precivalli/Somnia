'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Eye, EyeOff, ImagePlus, KeyRound, UserRound, X } from 'lucide-react';
import { uploadCompressedImage } from '@/lib/image-client';
import { getContrastTextColor, MONTH_NAMES_PT } from '@/lib/themes';
import type { PublicMember } from '@/lib/types';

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

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const accentContrastText = getContrastTextColor(accentHex);

  const handleAvatarUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const { url } = await uploadCompressedImage(file, 420, 0.82);
      setAvatarUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar foto.');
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

      const response = await fetch(`/api/members/${member.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          birthdayDay: birthdayDay ? Number(birthdayDay) : null,
          birthdayMonth: birthdayMonth ? Number(birthdayMonth) : null,
          bio: bio.trim(),
          avatarEmoji,
          avatarUrl: avatarUrl.trim(),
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-slate-700/70 bg-[#12182b] text-slate-100 p-5 sm:p-6 shadow-2xl">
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
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={birthdayDay}
                  onChange={(e) => setBirthdayDay(e.target.value)}
                  placeholder="Dia"
                  className="w-20 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-400"
                />
                <select
                  value={birthdayMonth}
                  onChange={(e) => setBirthdayMonth(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-400"
                >
                  <option value="">Mês</option>
                  {MONTH_NAMES_PT.map((label, idx) => (
                    <option key={label} value={idx + 1}>
                      {label}
                    </option>
                  ))}
                </select>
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
              Detalhes de medidas e acessórios (opcional)
            </label>
            <input
              type="text"
              maxLength={140}
              value={sizingDetails}
              onChange={(e) => setSizingDetails(e.target.value)}
              placeholder="Ex: Camiseta larga/unissex, anel aro 16, prefiro bijuteria prata"
              className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Curto muito (separe por vírgula)
              </label>
              <input
                type="text"
                maxLength={120}
                value={favoriteThings}
                onChange={(e) => setFavoriteThings(e.target.value)}
                placeholder="Ex: Lilás, Azul claro, Gatos"
                className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Melhor evitar / alergias (vírgula)
              </label>
              <input
                type="text"
                maxLength={120}
                value={avoidThings}
                onChange={(e) => setAvoidThings(e.target.value)}
                placeholder="Ex: Cor rosa, perfume doce"
                className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Mimos coringas · Não tem erro (vírgula)
              </label>
              <input
                type="text"
                maxLength={140}
                value={quickTreats}
                onChange={(e) => setQuickTreats(e.target.value)}
                placeholder="Ex: Chocolate amargo, Café especial, Vale Steam"
                className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Coleções, jogos e universos (vírgula)
              </label>
              <input
                type="text"
                maxLength={140}
                value={favoriteUniverses}
                onChange={(e) => setFavoriteUniverses(e.target.value)}
                placeholder="Ex: Studio Ghibli, FFXIV, Zelda, Livros"
                className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Avatar (ícone ou foto de perfil)
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {AVATAR_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    setAvatarEmoji(emoji);
                    setAvatarUrl('');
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
            <div className="flex gap-2">
              <input
                type="text"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="Ou cole o link de uma foto..."
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-semibold text-slate-100 cursor-pointer shrink-0">
                <ImagePlus className="h-3.5 w-3.5" />
                Foto
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>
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
              disabled={saving}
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
