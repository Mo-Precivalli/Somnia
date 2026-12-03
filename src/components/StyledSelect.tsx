'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { hexToSoftRgba } from '@/lib/themes';

export interface StyledSelectOption {
  value: string;
  label: string;
}

interface StyledSelectProps {
  value: string;
  options: StyledSelectOption[];
  onChange: (nextValue: string) => void;
  ariaLabel: string;
  accentHex: string;
  surfaceBg?: string;
  borderColor?: string;
  textColor?: string;
  menuBg?: string;
  className?: string;
}

export function StyledSelect({
  value,
  options,
  onChange,
  ariaLabel,
  accentHex,
  surfaceBg = 'rgba(15, 23, 42, 0.72)',
  borderColor = 'rgba(51, 65, 85, 0.9)',
  textColor = '#f8fafc',
  menuBg = '#12182b',
  className = '',
}: StyledSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full inline-flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer"
        style={{
          backgroundColor: surfaceBg,
          color: textColor,
          border: `1px solid ${open ? accentHex : borderColor}`,
        }}
      >
        <span className="truncate">{selectedOption?.label ?? ''}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          style={{ color: accentHex }}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className="absolute right-0 z-50 mt-1.5 min-w-full max-h-60 overflow-y-auto rounded-2xl border p-1.5 shadow-2xl backdrop-blur-md"
          style={{
            backgroundColor: menuBg,
            borderColor: 'rgba(148, 163, 184, 0.28)',
          }}
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className="w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition cursor-pointer hover:bg-white/10"
                  style={
                    active
                      ? {
                          backgroundColor: hexToSoftRgba(accentHex, 0.22),
                          color: '#ffffff',
                        }
                      : { color: '#cbd5e1' }
                  }
                >
                  <span className="truncate">{opt.label}</span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0" style={{ color: accentHex }} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
