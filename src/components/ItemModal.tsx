'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Link2, Loader2, Sparkles, X } from 'lucide-react';
import { compressImageFile } from '@/lib/image-client';
import { PRIORITY_META } from '@/lib/themes';
import type { ItemPriority, PublicWishlistItem } from '@/lib/types';

interface ItemModalProps {
  initialItem: PublicWishlistItem | null;
  accentHex: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

const PRIORITIES: ItemPriority[] = ['sonho', 'quero_muito', 'lembrancinha'];

export function ItemModal({ initialItem, accentHex, onClose, onSaved }: ItemModalProps) {
  const [url, setUrl] = useState(initialItem?.url ?? '');
  const [title, setTitle] = useState(initialItem?.title ?? '');
  const [imageUrl, setImageUrl] = useState(initialItem?.imageUrl ?? '');
  const [priceLabel, setPriceLabel] = useState(initialItem?.priceLabel ?? '');
  const [priority, setPriority] = useState<ItemPriority>(
    initialItem?.priority ?? 'quero_muito',
  );
  const [notes, setNotes] = useState(initialItem?.notes ?? '');

  const [fetchingPreview, setFetchingPreview] = useState(false);
  const [previewHint, setPreviewHint] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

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
        title?: string;
        imageUrl?: string;
        priceLabel?: string;
        fallbackMessage?: string;
      };
      if (data.ok) {
        if (data.title && !title.trim()) setTitle(data.title);
        if (data.imageUrl && !imageUrl.trim()) setImageUrl(data.imageUrl);
        if (data.priceLabel && !priceLabel.trim()) setPriceLabel(data.priceLabel);
        setPreviewHint('Dados puxados do link! Revise se ficou certinho.');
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
    setError('');
    try {
      const compressed = await compressImageFile(file, 720, 0.8);
      setImageUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar imagem.');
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
      const endpoint = initialItem ? `/api/items/${initialItem.id}` : '/api/items';
      const method = initialItem ? 'PATCH' : 'POST';
      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          url: url.trim(),
          imageUrl: imageUrl.trim(),
          priceLabel: priceLabel.trim(),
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
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-slate-700/70 bg-[#12182b] text-slate-100 p-5 sm:p-6 shadow-2xl">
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
                className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white transition cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: accentHex }}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Nível de desejo
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ItemPriority)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-400"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_META[p].emoji} {PRIORITY_META[p].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Faixa de preço (opcional)
              </label>
              <input
                type="text"
                maxLength={28}
                value={priceLabel}
                onChange={(e) => setPriceLabel(e.target.value)}
                placeholder="Ex: R$ 149,90"
                className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Foto do item (link da imagem ou enviar do celular)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Cole a URL da imagem ou envie uma foto →"
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
              <label className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 hover:bg-slate-700 px-3.5 py-2.5 text-xs font-semibold text-slate-100 cursor-pointer shrink-0">
                <ImagePlus className="h-4 w-4" />
                Enviar foto
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            {imageUrl && (
              <div className="mt-2 relative h-40 w-full overflow-hidden rounded-xl border border-slate-700 bg-white/95 flex items-center justify-center p-3">
                <img
                  src={imageUrl}
                  alt="Prévia do item"
                  className="max-h-full max-w-full object-contain"
                />
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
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
              disabled={saving}
              className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: accentHex }}
            >
              {saving ? 'Salvando...' : initialItem ? 'Salvar alterações' : 'Adicionar à vitrine'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
