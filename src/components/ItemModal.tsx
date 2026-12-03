'use client';

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  ClipboardPaste,
  CloudUpload,
  ImagePlus,
  Link2,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import {
  isExternalMirrorableUrl,
  mirrorExternalImageUrl,
  uploadCompressedImage,
} from '@/lib/image-client';
import {
  formatPriceLabel,
  getContrastTextColor,
  hexToSoftRgba,
  PRICE_CURRENCIES,
  PRIORITY_META,
  splitPriceCurrency,
  type PriceCurrencyCode,
} from '@/lib/themes';
import type { ItemPriority, PublicWishlistItem } from '@/lib/types';

interface ItemModalProps {
  initialItem: PublicWishlistItem | null;
  accentHex: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

const PRIORITIES: ItemPriority[] = ['sonho', 'quero_muito', 'lembrancinha'];

const PRIORITY_DESCRIPTIONS: Record<ItemPriority, string> = {
  sonho: 'Estou precisando ou sonhando com isso agora!',
  quero_muito: 'Vou amar muito se alguém me der.',
  lembrancinha: 'Sem pressa, uma ótima opção para não errar.',
};

export function ItemModal({ initialItem, accentHex, onClose, onSaved }: ItemModalProps) {
  const initialPrice = splitPriceCurrency(initialItem?.priceLabel ?? '');

  const [url, setUrl] = useState(initialItem?.url ?? '');
  const [title, setTitle] = useState(initialItem?.title ?? '');
  const [imageUrl, setImageUrl] = useState(initialItem?.imageUrl ?? '');
  const [priceCurrency, setPriceCurrency] = useState<PriceCurrencyCode>(initialPrice.currency);
  const [priceAmount, setPriceAmount] = useState(initialPrice.amount);
  const [priority, setPriority] = useState<ItemPriority>(
    initialItem?.priority ?? 'quero_muito',
  );
  const [notes, setNotes] = useState(initialItem?.notes ?? '');

  const [fetchingPreview, setFetchingPreview] = useState(false);
  const [previewHint, setPreviewHint] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageHint, setImageHint] = useState('');
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const activeCurrencyMeta =
    PRICE_CURRENCIES.find((c) => c.code === priceCurrency) ?? PRICE_CURRENCIES[0];

  useEffect(() => {
    setImagePreviewError(false);
  }, [imageUrl]);

  const processImageBlob = useCallback(async (blob: Blob, sourceLabel: string) => {
    setError('');
    setUploadingImage(true);
    setImageHint('Otimizando imagem...');
    try {
      const { url: uploadedUrl, storedInCloud } = await uploadCompressedImage(
        blob,
        720,
        0.8,
        '#ffffff',
      );
      setImageUrl(uploadedUrl);
      setImagePreviewError(false);
      setImageHint(
        storedInCloud
          ? `${sourceLabel} salva na nuvem!`
          : `${sourceLabel} otimizada e pronta!`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar imagem.');
      setImageHint('');
    } finally {
      setUploadingImage(false);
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
            void processImageBlob(blob, 'Imagem colada (Ctrl+V)');
            return;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste, true);
    return () => window.removeEventListener('paste', handlePaste, true);
  }, [processImageBlob]);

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

  const handleFetchPreview = async () => {
    if (!url.trim()) {
      setPreviewHint('Cole primeiro o link da loja.');
      return;
    }
    setFetchingPreview(true);
    setPreviewHint('');
    try {
      const response = await fetch('/api/link-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        partialFromUrl?: boolean;
        title?: string;
        imageUrl?: string;
        priceLabel?: string;
        fallbackMessage?: string;
      };
      if (data.ok) {
        if (data.title && !title.trim()) setTitle(data.title);
        if (data.imageUrl && !imageUrl.trim()) setImageUrl(data.imageUrl);
        if (data.priceLabel && !priceAmount.trim()) {
          const parsed = splitPriceCurrency(data.priceLabel);
          setPriceCurrency(parsed.currency);
          setPriceAmount(parsed.amount);
        }
        setPreviewHint(
          data.partialFromUrl && data.fallbackMessage
            ? data.fallbackMessage
            : 'Dados puxados do link! Revise se ficou certinho.',
        );
      } else {
        setPreviewHint(
          data.fallbackMessage ||
            'Não foi possível ler o link automaticamente. Preencha os campos abaixo.',
        );
      }
    } catch {
      setPreviewHint('Não conseguimos acessar o link agora. Preencha manualmente.');
    } finally {
      setFetchingPreview(false);
    }
  };

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await processImageBlob(file, 'Foto');
    event.target.value = '';
  };

  const handleMirrorImageUrl = async () => {
    if (!isExternalMirrorableUrl(imageUrl)) return;
    setError('');
    setUploadingImage(true);
    setImageHint('Copiando imagem externa para a nuvem do Somnia...');
    try {
      const result = await mirrorExternalImageUrl(imageUrl);
      if (result.mirrored) {
        setImageUrl(result.url);
        setImagePreviewError(false);
        setImageHint('Foto fixada na nuvem! Todos os amigos conseguem ver.');
      } else {
        setImageHint(
          result.message ||
            'O site externo bloqueou a cópia automática. Use "Enviar foto" ou Ctrl+V.',
        );
      }
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setError('Dê um nome para o item.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      let finalImageUrl = imageUrl.trim();
      if (isExternalMirrorableUrl(finalImageUrl)) {
        const mirrored = await mirrorExternalImageUrl(finalImageUrl);
        if (mirrored.mirrored) {
          finalImageUrl = mirrored.url;
          setImageUrl(mirrored.url);
        }
      }

      const finalPriceLabel = priceAmount.trim()
        ? formatPriceLabel(priceAmount, priceCurrency)
        : '';

      const endpoint = initialItem ? `/api/items/${initialItem.id}` : '/api/items';
      const method = initialItem ? 'PATCH' : 'POST';
      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          url: url.trim(),
          imageUrl: finalImageUrl,
          priceLabel: finalPriceLabel,
          priority,
          notes: notes.trim(),
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || 'Erro ao salvar item.');
        setSaving(false);
        return;
      }
      await onSaved();
      onClose();
    } catch {
      setError('Sem conexão. Tente novamente.');
      setSaving(false);
    }
  };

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
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-slate-700/70 bg-[#12182b] text-slate-100 p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="h-4 w-4" style={{ color: accentHex }} />
            {initialItem ? 'Editar desejo' : 'Adicionar novo desejo'}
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Link da loja (opcional)
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.amazon.com.br/..."
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
              <button
                type="button"
                onClick={handleFetchPreview}
                disabled={fetchingPreview}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border bg-slate-900/90 hover:bg-slate-800 px-3.5 py-2.5 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                style={{ borderColor: accentHex, color: accentHex }}
              >
                {fetchingPreview ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Link2 className="h-3.5 w-3.5" />
                )}
                Puxar do link
              </button>
            </div>
            {previewHint && <p className="mt-1.5 text-xs text-slate-400">{previewHint}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Nome do item *
            </label>
            <input
              type="text"
              required
              maxLength={90}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Fone Bluetooth Branco, Livro Duna capa dura..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              Nível de desejo
            </label>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Nível de desejo">
              {PRIORITIES.map((p) => {
                const active = priority === p;
                return (
                  <button
                    key={p}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setPriority(p)}
                    className="flex items-center justify-center gap-1.5 rounded-full border px-2.5 py-2 text-xs font-bold transition cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: hexToSoftRgba(accentHex, 0.2),
                            borderColor: accentHex,
                            color: '#ffffff',
                            boxShadow: `0 0 14px -6px ${accentHex}`,
                          }
                        : {
                            backgroundColor: 'rgba(15, 23, 42, 0.7)',
                            borderColor: 'rgba(51, 65, 85, 0.9)',
                            color: '#cbd5e1',
                          }
                    }
                  >
                    <span>{PRIORITY_META[p].emoji}</span>
                    <span className="truncate">{PRIORITY_META[p].label}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] font-medium" style={{ color: accentHex }}>
              {PRIORITY_DESCRIPTIONS[priority]}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              Faixa de preço e moeda (opcional)
            </label>
            <div
              className="flex flex-wrap gap-1.5 mb-2"
              role="radiogroup"
              aria-label="Moeda do preço"
            >
              {PRICE_CURRENCIES.map((curr) => {
                const active = priceCurrency === curr.code;
                return (
                  <button
                    key={curr.label}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setPriceCurrency(curr.code)}
                    className="rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: hexToSoftRgba(accentHex, 0.2),
                            borderColor: accentHex,
                            color: '#ffffff',
                          }
                        : {
                            backgroundColor: 'rgba(15, 23, 42, 0.7)',
                            borderColor: 'rgba(51, 65, 85, 0.9)',
                            color: '#cbd5e1',
                          }
                    }
                  >
                    {curr.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-stretch rounded-xl border border-slate-700 bg-slate-900/70 focus-within:border-indigo-400 overflow-hidden">
              {priceCurrency !== '' && (
                <span className="flex items-center px-3 text-xs font-bold text-slate-200 bg-slate-800/70 border-r border-slate-700/80 select-none">
                  {priceCurrency}
                </span>
              )}
              <input
                type="text"
                maxLength={36}
                value={priceAmount}
                onChange={(e) => setPriceAmount(e.target.value)}
                placeholder={activeCurrencyMeta.placeholder}
                className="flex-1 bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Foto do item (link, upload ou Ctrl+V)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Cole a URL da imagem ou aperte Ctrl+V →"
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
              <div className="flex gap-2 shrink-0">
                {isExternalMirrorableUrl(imageUrl) && (
                  <button
                    type="button"
                    disabled={uploadingImage}
                    onClick={handleMirrorImageUrl}
                    title="Copiar esta imagem externa para a nuvem do Somnia para ninguém ver link quebrado"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border bg-slate-900/80 hover:bg-slate-800 px-3 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
                    style={{ borderColor: accentHex, color: accentHex }}
                  >
                    <CloudUpload className="h-4 w-4" />
                    Fixar na nuvem
                  </button>
                )}
                <label className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 hover:bg-slate-700 px-3.5 py-2.5 text-xs font-semibold text-slate-100 cursor-pointer">
                  {uploadingImage ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImagePlus className="h-4 w-4" />
                  )}
                  {uploadingImage ? 'Enviando...' : 'Enviar foto'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingImage}
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400 flex items-center gap-1.5">
              <ClipboardPaste className="h-3.5 w-3.5 shrink-0" style={{ color: accentHex }} />
              {imageHint ||
                'Dica: envie uma foto (.jpg, .png, .webp) ou cole um print direto com Ctrl+V.'}
            </p>
            {imageUrl && (
              <div className="mt-2 relative h-40 w-full overflow-hidden rounded-xl border border-slate-700 bg-white/95 flex items-center justify-center p-3">
                {imagePreviewError ? (
                  <div className="flex flex-col items-center gap-1 text-center text-slate-700 px-4">
                    <AlertTriangle className="h-6 w-6 text-amber-500" />
                    <span className="text-xs font-semibold">
                      Não foi possível exibir este link. Envie a foto ou use Ctrl+V.
                    </span>
                  </div>
                ) : (
                  <img
                    src={imageUrl}
                    alt="Prévia do item"
                    referrerPolicy="no-referrer"
                    onError={() => setImagePreviewError(true)}
                    className="max-h-full max-w-full object-contain"
                  />
                )}
                <button
                  type="button"
                  onClick={() => {
                    setImageUrl('');
                    setImageHint('');
                    setImagePreviewError(false);
                  }}
                  className="absolute right-2 top-2 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-black cursor-pointer"
                >
                  Remover foto
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Detalhes úteis (cor, tamanho, voltagem...)
            </label>
            <textarea
              rows={2}
              maxLength={220}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Cor preta, tamanho M, 110V..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 resize-none"
            />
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
              disabled={saving || uploadingImage}
              className="rounded-xl px-5 py-2.5 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: accentHex,
                color: getContrastTextColor(accentHex),
              }}
            >
              {saving ? 'Salvando...' : initialItem ? 'Salvar alterações' : 'Adicionar à vitrine'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
