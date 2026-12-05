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
        'relative inline-flex h-8 w-16 items-center rounded-full p-1 transition-colors duration-300 overflow-hidden shadow-inner',
        isDark ? 'bg-[#334DAF]' : 'bg-[#7096D1]'
      )}
    >
      {/* Night Stars (visible in dark mode) */}
      <motion.span
        initial={false}
        animate={{ opacity: isDark ? 1 : 0, x: isDark ? 0 : -6 }}
        transition={{ duration: 0.25 }}
        className="pointer-events-none absolute left-2 inset-y-0 flex items-center"
        aria-hidden="true"
      >
        <span className="relative h-5 w-6">
          <span className="absolute top-1 left-0.5 h-1 w-1 rounded-full bg-[#F9FBFF]" />
          <span className="absolute top-3 left-2.5 h-0.5 w-0.5 rounded-full bg-[#E8F2FE]" />
          <span className="absolute top-0.5 left-4 h-0.5 w-0.5 rounded-full bg-[#F9FBFF]" />
          <span className="absolute bottom-1 left-1 h-0.5 w-0.5 rounded-full bg-[#D0E4FE]" />
        </span>
      </motion.span>

      {/* Day Clouds (visible in light mode) */}
      <motion.span
        initial={false}
        animate={{ opacity: isDark ? 0 : 1, x: isDark ? 6 : 0 }}
        transition={{ duration: 0.25 }}
        className="pointer-events-none absolute right-2 inset-y-0 flex items-center"
        aria-hidden="true"
      >
        <span className="relative h-4 w-6">
          <span className="absolute bottom-0.5 right-0 h-2 w-4 rounded-full bg-[#F9FBFF]/90" />
          <span className="absolute bottom-1.5 right-1 h-2 w-2.5 rounded-full bg-[#F9FBFF]/95" />
        </span>
      </motion.span>

      {/* Sliding Sun / Moon Orb */}
      <motion.span
        layout
        initial={false}
        animate={{ x: isDark ? 32 : 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        className={cn(
          'relative z-10 h-6 w-6 rounded-full shadow-md flex items-center justify-center',
          isDark ? 'bg-[#FDE68A]' : 'bg-[#FACC15]'
        )}
      >
        {/* Subtle Moon Craters in dark mode */}
        <motion.span
          initial={false}
          animate={{ opacity: isDark ? 1 : 0, scale: isDark ? 1 : 0.6 }}
          transition={{ duration: 0.2 }}
          className="relative h-full w-full rounded-full"
          aria-hidden="true"
        >
          <span className="absolute top-1.5 left-1.5 h-1.5 w-1.5 rounded-full bg-[#EAB308]/35" />
          <span className="absolute bottom-1.5 right-1.5 h-1 w-1 rounded-full bg-[#EAB308]/35" />
          <span className="absolute top-2 right-1.5 h-1 w-1 rounded-full bg-[#EAB308]/25" />
        </motion.span>
      </motion.span>
    </button>
  );
}
