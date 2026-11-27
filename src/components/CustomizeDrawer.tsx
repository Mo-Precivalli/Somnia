'use client';

import { useState, type ChangeEvent } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Layers,
  Palette,
  RotateCcw,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import { uploadCompressedImage } from '@/lib/image-client';
import {
  ACCENTS,
  BACKGROUND_PATTERNS,
  BANNERS,
  CARD_RADIUS_META,
  CARD_STYLE_LABELS,
  FONT_STYLES,
  GRID_DENSITY_META,
  isValidHexColor,
  normalizeMemberTheme,
  PALETTES,
  resolveThemeAccent,
} from '@/lib/themes';
import {
  ACCENT_COLOR_IDS,
  BACKGROUND_PATTERN_IDS,
  BANNER_PRESET_IDS,
  CARD_RADIUS_IDS,
  CARD_STYLE_IDS,
  FONT_STYLE_IDS,
  GRID_DENSITY_IDS,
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

type StudioTab = 'cores' | 'fundo' | 'estilo';

export function CustomizeDrawer({
  member,
  draftTheme,
  onDraftChange,
  onClose,
  onSaved,
}: CustomizeDrawerProps) {
  const [tab, setTab] = useState<StudioTab>('cores');
  const [collapsedMobile, setCollapsedMobile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [error, setError] = useState('');

  const normalized = normalizeMemberTheme(draftTheme);
  const accent = resolveThemeAccent(normalized);
  const activePalette = PALETTES[normalized.palette];

  const darkPalettes = THEME_PALETTE_IDS.filter((id) => PALETTES[id].isDark);
  const lightPalettes = THEME_PALETTE_IDS.filter((id) => !PALETTES[id].isDark);

  const updateDraft = (patch: Partial<MemberTheme>) => {
    onDraftChange({ ...normalized, ...patch });
  };

  const handleBannerUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setUploadingBanner(true);
    try {
      const { url } = await uploadCompressedImage(file, 1080, 0.78);
      updateDraft({
        bannerUrl: url,
        bannerPosX: 50,
        bannerPosY: 50,
        bannerZoom: 100,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar capa.');
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleResetDefaults = () => {
    updateDraft({
      palette: 'noite-astral',
      accent: 'violet',
      customAccentHex: '',
      banner: 'constelacao',
      bannerUrl: '',
      bannerPosX: 50,
      bannerPosY: 50,
      bannerZoom: 100,
      backgroundPattern: 'liso',
      font: 'jakarta',
      cardStyle: 'vidro',
      cardRadius: 'suave',
      gridDensity: 'confortavel',
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/members/${member.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme: normalized }),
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

  const renderPaletteButton = (paletteId: (typeof THEME_PALETTE_IDS)[number]) => {
    const item = PALETTES[paletteId];
    const active = normalized.palette === paletteId;
    return (
      <button
        key={paletteId}
        type="button"
        onClick={() => updateDraft({ palette: paletteId })}
        className="flex flex-col items-start rounded-2xl border p-2.5 text-left transition cursor-pointer"
        style={{
          borderColor: active ? accent.hex : 'rgba(148,163,184,0.2)',
          backgroundColor: active ? `${accent.hex}22` : 'rgba(15,23,42,0.55)',
        }}
      >
        <div className="flex items-center gap-1.5 mb-1.5">
          {item.previewSwatches.map((hex, index) => (
            <span
              key={`${paletteId}-${index}`}
              className="h-3.5 w-3.5 rounded-full border border-white/25"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
        <span className="text-xs font-bold text-white leading-tight">{item.label}</span>
        <span className="text-[10px] text-slate-400 leading-tight mt-0.5 line-clamp-1">
          {item.description}
        </span>
      </button>
    );
  };

  return (
    <aside
      role="dialog"
      aria-label="Estúdio de personalização ao vivo"
      className={`fixed right-0 bottom-0 left-0 md:left-auto md:top-16 md:w-[400px] z-50 md:z-40 flex flex-col border-t md:border-t-0 md:border-l border-slate-700/80 bg-[#101628]/95 backdrop-blur-md text-slate-100 shadow-2xl transition-all duration-200 ${
        collapsedMobile ? 'h-16 md:h-auto' : 'h-[56vh] md:h-auto'
      } rounded-t-3xl md:rounded-none`}
    >
      {/* Cabeçalho do painel */}
      <div className="shrink-0 px-4 pt-3.5 pb-3 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <Palette className="h-4 w-4 shrink-0" style={{ color: accent.hex }} />
            <span className="truncate">Estúdio · Tempo Real</span>
          </h3>
          {!collapsedMobile && (
            <p className="text-[11px] text-slate-400 truncate">
              Veja cada mudança ao vivo no seu cantinho ao lado.
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCollapsedMobile((v) => !v)}
            className="md:hidden inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 cursor-pointer"
          >
            {collapsedMobile ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Editar
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Espiar
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleResetDefaults}
            title="Restaurar estilo padrão"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar editor"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {!collapsedMobile && (
        <>
          {/* Abas do estúdio */}
          <div className="shrink-0 px-4 pt-3 pb-2 border-b border-slate-800/80">
            <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-900/80 p-1 border border-slate-800">
              <button
                type="button"
                onClick={() => setTab('cores')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
                  tab === 'cores' ? 'text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
                style={
                  tab === 'cores'
                    ? { backgroundColor: accent.hex, color: accent.contrastText }
                    : undefined
                }
              >
                <Palette className="h-3.5 w-3.5" />
                Cores
              </button>
              <button
                type="button"
                onClick={() => setTab('fundo')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
                  tab === 'fundo' ? 'text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
                style={
                  tab === 'fundo'
                    ? { backgroundColor: accent.hex, color: accent.contrastText }
                    : undefined
                }
              >
                <Layers className="h-3.5 w-3.5" />
                Fundo & Capa
              </button>
              <button
                type="button"
                onClick={() => setTab('estilo')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
                  tab === 'estilo' ? 'text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
                style={
                  tab === 'estilo'
                    ? { backgroundColor: accent.hex, color: accent.contrastText }
                    : undefined
                }
              >
                <Type className="h-3.5 w-3.5" />
                Estilo & Fonte
              </button>
            </div>
          </div>

          {/* Conteúdo rolável da aba ativa */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
            {tab === 'cores' && (
              <>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Temas Escuros
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {darkPalettes.map(renderPaletteButton)}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Temas Claros
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {lightPalettes.map(renderPaletteButton)}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Cor de Destaque (botões e detalhes)
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {ACCENT_COLOR_IDS.map((accentId) => {
                      const item = ACCENTS[accentId];
                      const active =
                        !normalized.customAccentHex && normalized.accent === accentId;
                      return (
                        <button
                          key={accentId}
                          type="button"
                          onClick={() =>
                            updateDraft({ accent: accentId, customAccentHex: '' })
                          }
                          className="flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-semibold cursor-pointer transition"
                          style={{
                            borderColor: active ? item.hex : 'rgba(148,163,184,0.2)',
                            backgroundColor: active ? item.softHex : 'rgba(15,23,42,0.55)',
                          }}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full shrink-0 border border-white/25"
                            style={{ backgroundColor: item.hex }}
                          />
                          <span className="truncate text-slate-200">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Seletor de cor livre */}
                  <div className="mt-3 rounded-2xl border border-slate-700/80 bg-slate-900/70 p-3">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-semibold text-slate-200">
                        Ou escolha qualquer cor livre:
                      </span>
                      {normalized.customAccentHex && (
                        <button
                          type="button"
                          onClick={() => updateDraft({ customAccentHex: '' })}
                          className="text-[11px] font-semibold text-slate-400 hover:text-white cursor-pointer"
                        >
                          Limpar cor livre
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label="Seletor de cor livre"
                        value={
                          isValidHexColor(normalized.customAccentHex)
                            ? normalized.customAccentHex
                            : accent.hex
                        }
                        onChange={(e) =>
                          updateDraft({ customAccentHex: e.target.value.toLowerCase() })
                        }
                        className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-600 bg-transparent p-0.5"
                      />
                      <input
                        type="text"
                        maxLength={7}
                        value={normalized.customAccentHex}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '' || /^#[0-9a-fA-F]{0,6}$/.test(val)) {
                            updateDraft({ customAccentHex: val.toLowerCase() });
                          }
                        }}
                        placeholder="#ff6b9d"
                        className="flex-1 rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {tab === 'fundo' && (
              <>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Textura do Fundo
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {BACKGROUND_PATTERN_IDS.map((patternId) => {
                      const preset = BACKGROUND_PATTERNS[patternId];
                      const active = normalized.backgroundPattern === patternId;
                      const previewStyle = preset.buildStyle(
                        accent.hex,
                        activePalette.isDark,
                      );
                      return (
                        <button
                          key={patternId}
                          type="button"
                          onClick={() => updateDraft({ backgroundPattern: patternId })}
                          className="overflow-hidden rounded-2xl border text-left cursor-pointer transition"
                          style={{
                            borderColor: active ? accent.hex : 'rgba(148,163,184,0.2)',
                          }}
                        >
                          <div
                            className="h-11 w-full"
                            style={{
                              backgroundColor: activePalette.pageBg,
                              ...previewStyle,
                            }}
                          />
                          <span className="block px-2 py-1.5 text-[11px] font-semibold text-slate-200 truncate bg-slate-900/70">
                            {preset.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Capa do Topo (8 estilos)
                  </label>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {BANNER_PRESET_IDS.map((bannerId) => {
                      const preset = BANNERS[bannerId];
                      const active =
                        !normalized.bannerUrl && normalized.banner === bannerId;
                      return (
                        <button
                          key={bannerId}
                          type="button"
                          onClick={() =>
                            updateDraft({ banner: bannerId, bannerUrl: '' })
                          }
                          className="overflow-hidden rounded-2xl border text-left cursor-pointer transition"
                          style={{
                            borderColor: active ? accent.hex : 'rgba(148,163,184,0.2)',
                          }}
                        >
                          <div
                            className="h-11 w-full"
                            style={{
                              backgroundImage: preset.buildBackground(
                                accent.hex,
                                activePalette.isDark,
                              ),
                              backgroundSize: preset.backgroundSize ?? 'cover',
                            }}
                          />
                          <span className="block px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 truncate bg-slate-900/70">
                            {preset.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={normalized.bannerUrl}
                      onChange={(e) => updateDraft({ bannerUrl: e.target.value })}
                      placeholder="Ou cole URL de uma imagem de capa..."
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                    />
                    <label className="inline-flex items-center gap-1 rounded-xl border border-slate-600 bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-semibold text-slate-100 cursor-pointer shrink-0">
                      <ImagePlus className="h-3.5 w-3.5" />
                      {uploadingBanner ? '...' : 'Foto'}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingBanner}
                        onChange={handleBannerUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {normalized.bannerUrl && (
                    <div className="mt-3 rounded-2xl border border-slate-700/80 bg-slate-900/70 p-3 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-200">
                          Ajustar enquadramento da capa
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft({ bannerPosX: 50, bannerPosY: 50, bannerZoom: 100 })
                            }
                            className="text-[11px] font-semibold text-slate-400 hover:text-white cursor-pointer"
                          >
                            Centralizar
                          </button>
                          <button
                            type="button"
                            onClick={() => updateDraft({ bannerUrl: '' })}
                            className="text-[11px] font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
                          >
                            Limpar foto
                          </button>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-400">
                        Arraste direto na capa ao lado ou ajuste pelos controles abaixo:
                      </p>

                      <div>
                        <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                          <span>Posição vertical (subir / descer)</span>
                          <span className="font-mono text-slate-400">{normalized.bannerPosY}%</span>
                        </div>
                        <input
                          type="range"
                          aria-label="Posição vertical da capa"
                          min={0}
                          max={100}
                          value={normalized.bannerPosY}
                          onChange={(e) =>
                            updateDraft({ bannerPosY: Number(e.target.value) })
                          }
                          className="w-full cursor-pointer"
                          style={{ accentColor: accent.hex }}
                        />
                        <div className="mt-1 grid grid-cols-3 gap-1.5">
                          {[
                            { label: 'Topo', val: 0 },
                            { label: 'Centro', val: 50 },
                            { label: 'Base', val: 100 },
                          ].map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => updateDraft({ bannerPosY: preset.val })}
                              className="rounded-lg border border-slate-700/80 bg-slate-950/60 py-1 text-[10px] font-semibold text-slate-300 hover:text-white cursor-pointer"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                          <span>Posição horizontal</span>
                          <span className="font-mono text-slate-400">{normalized.bannerPosX}%</span>
                        </div>
                        <input
                          type="range"
                          aria-label="Posição horizontal da capa"
                          min={0}
                          max={100}
                          value={normalized.bannerPosX}
                          onChange={(e) =>
                            updateDraft({ bannerPosX: Number(e.target.value) })
                          }
                          className="w-full cursor-pointer"
                          style={{ accentColor: accent.hex }}
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                          <span>Zoom da foto</span>
                          <span className="font-mono text-slate-400">{normalized.bannerZoom}%</span>
                        </div>
                        <input
                          type="range"
                          aria-label="Zoom da capa"
                          min={100}
                          max={160}
                          value={normalized.bannerZoom}
                          onChange={(e) =>
                            updateDraft({ bannerZoom: Number(e.target.value) })
                          }
                          className="w-full cursor-pointer"
                          style={{ accentColor: accent.hex }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {tab === 'estilo' && (
              <>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Tipografia do Cantinho
                  </label>
                  <div className="space-y-1.5">
                    {FONT_STYLE_IDS.map((fontId) => {
                      const fontInfo = FONT_STYLES[fontId];
                      const active = normalized.font === fontId;
                      return (
                        <button
                          key={fontId}
                          type="button"
                          onClick={() => updateDraft({ font: fontId })}
                          className="w-full flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition cursor-pointer"
                          style={{
                            borderColor: active ? accent.hex : 'rgba(148,163,184,0.2)',
                            backgroundColor: active ? `${accent.hex}20` : 'rgba(15,23,42,0.55)',
                            fontFamily: fontInfo.fontFamily,
                          }}
                        >
                          <div>
                            <span className="block text-sm font-bold text-white">
                              {fontInfo.label}
                            </span>
                            <span className="block text-[11px] text-slate-400">
                              {fontInfo.sample}
                            </span>
                          </div>
                          <span className="text-base font-bold text-slate-300">Aa</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Aparência dos Cards
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {CARD_STYLE_IDS.map((styleId) => {
                      const info = CARD_STYLE_LABELS[styleId];
                      const active = normalized.cardStyle === styleId;
                      return (
                        <button
                          key={styleId}
                          type="button"
                          onClick={() => updateDraft({ cardStyle: styleId })}
                          className="rounded-2xl border p-2.5 text-left cursor-pointer transition"
                          style={{
                            borderColor: active ? accent.hex : 'rgba(148,163,184,0.2)',
                            backgroundColor: active ? `${accent.hex}20` : 'rgba(15,23,42,0.55)',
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

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Arredondamento das Bordas
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {CARD_RADIUS_IDS.map((radiusId) => {
                      const meta = CARD_RADIUS_META[radiusId];
                      const active = normalized.cardRadius === radiusId;
                      return (
                        <button
                          key={radiusId}
                          type="button"
                          onClick={() => updateDraft({ cardRadius: radiusId })}
                          className={`${meta.className} border py-2 px-2.5 text-xs font-bold text-center cursor-pointer transition`}
                          style={{
                            borderColor: active ? accent.hex : 'rgba(148,163,184,0.2)',
                            backgroundColor: active ? `${accent.hex}20` : 'rgba(15,23,42,0.55)',
                            color: '#ffffff',
                          }}
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Densidade da Vitrine (PC)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {GRID_DENSITY_IDS.map((densityId) => {
                      const meta = GRID_DENSITY_META[densityId];
                      const active = normalized.gridDensity === densityId;
                      return (
                        <button
                          key={densityId}
                          type="button"
                          onClick={() => updateDraft({ gridDensity: densityId })}
                          className="rounded-2xl border p-2.5 text-left cursor-pointer transition"
                          style={{
                            borderColor: active ? accent.hex : 'rgba(148,163,184,0.2)',
                            backgroundColor: active ? `${accent.hex}20` : 'rgba(15,23,42,0.55)',
                          }}
                        >
                          <span className="block text-xs font-bold text-white">{meta.label}</span>
                          <span className="block text-[10px] text-slate-400 mt-0.5">
                            {meta.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Rodapé fixo de ações */}
          <div className="shrink-0 px-4 py-3 border-t border-slate-800 bg-[#0d1323]">
            {error && <p className="mb-2 text-xs font-medium text-rose-400">{error}</p>}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={saving || uploadingBanner}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: accent.hex, color: accent.contrastText }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {saving ? 'Salvando...' : 'Salvar visual'}
              </button>
            </div>
          </div>
        </>
      )}
    </aside>
  );
}
