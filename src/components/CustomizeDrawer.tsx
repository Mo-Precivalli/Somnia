'use client';

import { useState, type ChangeEvent } from 'react';
import { ImagePlus, Palette, Sparkles, X } from 'lucide-react';
import { compressImageFile } from '@/lib/image-client';
import { ACCENTS, BANNERS, CARD_STYLE_LABELS, PALETTES } from '@/lib/themes';
import {
  ACCENT_COLOR_IDS,
  BANNER_PRESET_IDS,
  CARD_STYLE_IDS,
  THEME_PALETTE_IDS,
  type MemberTheme,
  type PublicMember,
} from '@/lib/types';

interface CustomizeDrawerProps {
  member: PublicMember;
  draftTheme: MemberTheme;
  onDraftChange: (theme: MemberTheme) => void;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function CustomizeDrawer({
  member,
  draftTheme,
  onDraftChange,
  onClose,
  onSaved,
}: CustomizeDrawerProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const accent = ACCENTS[draftTheme.accent];

  const handleBannerUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const compressed = await compressImageFile(file, 1080, 0.78);
      onDraftChange({ ...draftTheme, bannerUrl: compressed });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar capa.');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/members/${member.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme: draftTheme }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || 'Erro ao salvar tema.');
        setSaving(false);
        return;
      }
      await onSaved();
      onClose();
    } catch {
      setError('Sem conexão no momento.');
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="h-full w-full max-w-md overflow-y-auto border-l border-slate-700/70 bg-[#12182b] text-slate-100 p-5 sm:p-6 shadow-2xl flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Palette className="h-4 w-4" style={{ color: accent.hex }} />
              Personalizar Cantinho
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
          <p className="text-xs text-slate-400 mb-5">
            As mudanças já aparecem ao vivo atrás deste painel — mantendo tudo legível e
            simétrico no celular e no PC.
          </p>

          <div className="space-y-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                1. Paleta do ambiente
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {THEME_PALETTE_IDS.map((paletteId) => {
                  const item = PALETTES[paletteId];
                  const active = draftTheme.palette === paletteId;
                  return (
                    <button
                      key={paletteId}
                      type="button"
                      onClick={() => onDraftChange({ ...draftTheme, palette: paletteId })}
                      className="flex flex-col items-start rounded-2xl border p-3 text-left transition cursor-pointer"
                      style={{
                        borderColor: active ? accent.hex : 'rgba(148,163,184,0.2)',
                        backgroundColor: active ? `${accent.hex}1a` : 'rgba(15,23,42,0.55)',
                      }}
                    >
                      <div className="flex items-center gap-1.5 mb-2">
                        {item.previewSwatches.map((hex, index) => (
                          <span
                            key={`${paletteId}-${index}`}
                            className="h-4 w-4 rounded-full border border-white/20"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-bold text-white">{item.label}</span>
                      <span className="text-[11px] text-slate-400 leading-tight mt-0.5">
                        {item.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                2. Cor de destaque
              </label>
              <div className="grid grid-cols-4 gap-2">
                {ACCENT_COLOR_IDS.map((accentId) => {
                  const item = ACCENTS[accentId];
                  const active = draftTheme.accent === accentId;
                  return (
                    <button
                      key={accentId}
                      type="button"
                      onClick={() => onDraftChange({ ...draftTheme, accent: accentId })}
                      className="flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-semibold cursor-pointer transition"
                      style={{
                        borderColor: active ? item.hex : 'rgba(148,163,184,0.2)',
                        backgroundColor: active ? item.softHex : 'rgba(15,23,42,0.55)',
                      }}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.hex }}
                      />
                      <span className="truncate text-slate-200">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                3. Capa do topo
              </label>
              <div className="grid grid-cols-3 gap-2 mb-2.5">
                {BANNER_PRESET_IDS.map((bannerId) => {
                  const preset = BANNERS[bannerId];
                  const active = !draftTheme.bannerUrl && draftTheme.banner === bannerId;
                  return (
                    <button
                      key={bannerId}
                      type="button"
                      onClick={() =>
                        onDraftChange({ ...draftTheme, banner: bannerId, bannerUrl: '' })
                      }
                      className="overflow-hidden rounded-xl border text-left cursor-pointer transition"
                      style={{
                        borderColor: active ? accent.hex : 'rgba(148,163,184,0.2)',
                      }}
                    >
                      <div
                        className="h-10 w-full"
                        style={{
                          backgroundImage: preset.buildBackground(
                            accent.hex,
                            PALETTES[draftTheme.palette].isDark,
                          ),
                          backgroundSize:
                            bannerId === 'grade-suave' ? '18px 18px, 18px 18px, auto' : 'cover',
                        }}
                      />
                      <span className="block px-2 py-1 text-[11px] font-medium text-slate-200 truncate">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={draftTheme.bannerUrl}
                  onChange={(e) =>
                    onDraftChange({ ...draftTheme, bannerUrl: e.target.value })
                  }
                  placeholder="Ou cole URL de imagem para capa..."
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                />
                <label className="inline-flex items-center gap-1 rounded-xl border border-slate-600 bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-semibold text-slate-100 cursor-pointer shrink-0">
                  <ImagePlus className="h-3.5 w-3.5" />
                  Capa
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleBannerUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                4. Estilo dos cards
              </label>
              <div className="grid grid-cols-3 gap-2">
                {CARD_STYLE_IDS.map((styleId) => {
                  const info = CARD_STYLE_LABELS[styleId];
                  const active = draftTheme.cardStyle === styleId;
                  return (
                    <button
                      key={styleId}
                      type="button"
                      onClick={() => onDraftChange({ ...draftTheme, cardStyle: styleId })}
                      className="rounded-xl border p-2.5 text-left cursor-pointer transition"
                      style={{
                        borderColor: active ? accent.hex : 'rgba(148,163,184,0.2)',
                        backgroundColor: active ? `${accent.hex}1a` : 'rgba(15,23,42,0.55)',
                      }}
                    >
                      <span className="block text-xs font-bold text-white">{info.label}</span>
                      <span className="block text-[10px] text-slate-400 mt-0.5 leading-tight">
                        {info.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-700/70">
          {error && <p className="mb-2 text-xs font-medium text-rose-400">{error}</p>}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: accent.hex }}
            >
              <Sparkles className="h-4 w-4" />
              {saving ? 'Aplicando...' : 'Salvar visual'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
