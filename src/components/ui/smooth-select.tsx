'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SmoothSelectOption {
  value: string;
  label: string;
}

export function SmoothSelect({
  id,
  value,
  options,
  onChange,
}: {
  id: string;
  value: string;
  options: SmoothSelectOption[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentLabel = options.find((o) => o.value === value)?.label || value;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors"
      >
        <span className="truncate capitalize">{currentLabel}</span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="inline-flex shrink-0"
        >
          <ChevronDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-0 right-0 mt-1.5 rounded-2xl bg-[var(--bg-surface)] shadow-2xl p-1.5 z-40 max-h-52 overflow-y-auto space-y-0.5"
          >
            <LayoutGroup id={`smooth-select-${id}`}>
              {options.map((opt) => {
                const selected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={cn(
                      'relative w-full text-left rounded-full px-3 py-1.5 text-xs font-medium z-10 capitalize transition-colors',
                      selected
                        ? 'text-[#F9FBFF]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                    )}
                  >
                    {selected && (
                      <motion.span
                        layoutId={`smooth-select-pill-${id}`}
                        transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                        className="absolute inset-0 rounded-full bg-[#334DAF] -z-10 shadow-sm"
                      />
                    )}
                    {opt.label}
                  </button>
                );
              })}
            </LayoutGroup>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
