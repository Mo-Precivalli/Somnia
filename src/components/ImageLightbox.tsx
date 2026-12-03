'use client';

import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { getContrastTextColor, getStoreNameFromUrl } from '@/lib/themes';
import type { PublicWishlistItem } from '@/lib/types';

interface ImageLightboxProps {
  item: PublicWishlistItem | null;
  accentHex: string;
  onClose: () => void;
}

export function ImageLightbox({ item, accentHex, onClose }: ImageLightboxProps) {
  useEffect(() => {
    if (!item) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-3xl border border-slate-700/80 bg-[#12182b] p-4 sm:p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar foto ampliada"
          className="absolute right-3 top-3 rounded-full bg-slate-800/80 p-2 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center justify-center rounded-2xl bg-white p-4 max-h-[68vh] overflow-hidden">
          <img
            src={item.imageUrl}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="max-h-[60vh] max-w-full object-contain"
          />
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white">{item.title}</h3>
            {item.priceLabel && (
              <p className="text-xs font-semibold text-slate-400">{item.priceLabel}</p>
            )}
          </div>
          {item.url && (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold self-start"
              style={{
                backgroundColor: accentHex,
                color: getContrastTextColor(accentHex),
              }}
            >
              Abrir na {getStoreNameFromUrl(item.url)}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
