'use client';

import React from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export function DayNightToggle({
  theme,
  onToggle,
}: {
  theme: 'dark' | 'light';
  onToggle: () => void;
}) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={onToggle}
      role="switch"
      aria-checked={isDark}
      aria-label="Toggle theme"
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={cn(
        'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-300 overflow-hidden shadow-inner',
        isDark
          ? 'bg-gradient-to-b from-[#23398c] to-[#334DAF]'
          : 'bg-gradient-to-b from-[#5c84c4] to-[#7096D1]'
      )}
    >
      {/* Night Stars */}
      <motion.span
        initial={false}
        animate={{ opacity: isDark ? 1 : 0, x: isDark ? 0 : -4 }}
        transition={{ duration: 0.22 }}
        className="pointer-events-none absolute left-1.5 inset-y-0 flex items-center"
        aria-hidden="true"
      >
        <span className="relative h-4 w-4">
          <span className="absolute top-0.5 left-0.5 h-1 w-1 rounded-full bg-[#F9FBFF]" />
          <span className="absolute top-2.5 left-2 h-0.5 w-0.5 rounded-full bg-[#E8F2FE]" />
          <span className="absolute top-1 left-3 h-0.5 w-0.5 rounded-full bg-[#F9FBFF]" />
        </span>
      </motion.span>

      {/* Day Clouds */}
      <motion.span
        initial={false}
        animate={{ opacity: isDark ? 0 : 1, x: isDark ? 4 : 0 }}
        transition={{ duration: 0.22 }}
        className="pointer-events-none absolute right-1.5 inset-y-0 flex items-center"
        aria-hidden="true"
      >
        <span className="relative h-3.5 w-4">
          <span className="absolute bottom-0.5 right-0 h-1.5 w-3.5 rounded-full bg-[#F9FBFF]/90" />
          <span className="absolute bottom-1 right-0.5 h-1.5 w-2 rounded-full bg-[#F9FBFF]/95" />
        </span>
      </motion.span>

      {/* Sliding Sun / Moon Orb (48px track - 4px padding - 24px orb = 20px travel) */}
      <motion.span
        initial={false}
        animate={{ x: isDark ? 20 : 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 24, mass: 0.7 }}
        className={cn(
          'relative z-10 h-6 w-6 rounded-full shadow-md flex items-center justify-center',
          isDark
            ? 'bg-gradient-to-br from-[#FEF08A] to-[#F59E0B]/80'
            : 'bg-gradient-to-br from-[#FDE047] to-[#F59E0B]'
        )}
      >
        <motion.span
          initial={false}
          animate={{ opacity: isDark ? 1 : 0, scale: isDark ? 1 : 0.6 }}
          transition={{ duration: 0.18 }}
          className="relative h-full w-full rounded-full"
          aria-hidden="true"
        >
          <span className="absolute top-1.5 left-1.5 h-1.5 w-1.5 rounded-full bg-[#B45309]/25" />
          <span className="absolute bottom-1.5 right-1.5 h-1 w-1 rounded-full bg-[#B45309]/25" />
        </motion.span>
      </motion.span>
    </button>
  );
}
