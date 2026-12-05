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
        'relative flex h-7 w-[52px] shrink-0 items-center rounded-full p-[2px] transition-colors duration-300 shadow-inner',
        isDark ? 'justify-end bg-[#5E86C7]' : 'justify-start bg-[#79C7F2]'
      )}
    >
      {/* Night Stars (left side in dark mode) */}
      <motion.span
        initial={false}
        animate={{ opacity: isDark ? 1 : 0, x: isDark ? 0 : -4 }}
        transition={{ duration: 0.2 }}
        className="pointer-events-none absolute left-2 top-1.5 h-4 w-5"
        aria-hidden="true"
      >
        <span className="absolute top-1 left-0 h-0.5 w-0.5 rounded-full bg-[#F9FBFF]" />
        <span className="absolute top-1.5 left-2 h-1 w-1 rounded-full bg-[#F9FBFF]" />
        <span className="absolute top-0 left-3.5 h-0.5 w-0.5 rounded-full bg-[#E8F2FE]" />
        <span className="absolute bottom-0.5 left-1 h-1 w-1 rounded-full bg-[#F9FBFF]" />
        <span className="absolute bottom-0 left-2.5 h-0.5 w-0.5 rounded-full bg-[#E8F2FE]" />
      </motion.span>

      {/* Day Cloud Streaks (right side in light mode) */}
      <motion.span
        initial={false}
        animate={{ opacity: isDark ? 0 : 1, x: isDark ? 4 : 0 }}
        transition={{ duration: 0.2 }}
        className="pointer-events-none absolute right-2 top-1.5 h-4 w-5"
        aria-hidden="true"
      >
        <span className="absolute top-0.5 right-0.5 h-[2.5px] w-3.5 rounded-full bg-[#F9FBFF]/95" />
        <span className="absolute top-2 right-1.5 h-[2.5px] w-4 rounded-full bg-[#F9FBFF]/95" />
        <span className="absolute bottom-0.5 right-0 h-[2.5px] w-3.5 rounded-full bg-[#F9FBFF]/90" />
      </motion.span>

      {/* Snug 24px Sun / Moon Orb inside 28px track with 2px inset */}
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 360, damping: 26, mass: 0.7 }}
        className={cn(
          'relative z-10 h-6 w-6 rounded-full shadow-sm block shrink-0',
          isDark ? 'bg-[#FBE29D]' : 'bg-[#F8CB8B]'
        )}
      >
        <motion.span
          initial={false}
          animate={{ opacity: isDark ? 1 : 0, scale: isDark ? 1 : 0.6 }}
          transition={{ duration: 0.18 }}
          className="relative block h-full w-full rounded-full"
          aria-hidden="true"
        >
          <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#D9B675]/65" />
          <span className="absolute bottom-1.5 right-2 h-1 w-1 rounded-full bg-[#D9B675]/65" />
          <span className="absolute top-3 left-1.5 h-1 w-1 rounded-full bg-[#D9B675]/55" />
        </motion.span>
      </motion.span>
    </button>
  );
}
