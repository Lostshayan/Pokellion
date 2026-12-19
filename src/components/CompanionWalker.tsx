'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { PokemonSprite } from '@/components/PokemonSprite';

export interface CompanionOption {
  id: number;
  name: string;
  accent: string;
}

export const COMPANIONS: CompanionOption[] = [
  { id: 25, name: 'Pikachu', accent: '#fde047' },
  { id: 4, name: 'Charmander', accent: '#fb923c' },
  { id: 133, name: 'Eevee', accent: '#d6a87c' },
  { id: 94, name: 'Gengar', accent: '#c084fc' },
];

interface CompanionWalkerProps {
  companion: CompanionOption;
  celebrating: boolean;
  isMoving: boolean;
}

export function CompanionWalker({
  companion,
  celebrating,
  isMoving,
}: CompanionWalkerProps) {
  const isGengar = companion.id === 94;
  const isCharmander = companion.id === 4;
  const isPikachu = companion.id === 25;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed bottom-5 left-4 z-10 sm:bottom-7 sm:left-10"
    >
      <motion.div
        key={companion.id}
        initial={{ x: -90, opacity: 0 }}
        animate={{
          x: 0,
          opacity: isGengar && celebrating ? [1, 0.35, 1] : 1,
          y: celebrating
            ? [0, -26, 0, -14, 0]
            : isGengar
              ? [0, -8, 0]
              : isMoving
                ? [0, -4, 0]
                : [0, -2, 0],
        }}
        transition={{
          x: { type: 'spring', stiffness: 120, damping: 16 },
          opacity: { duration: 0.6 },
          y: celebrating
            ? { duration: 0.7, ease: 'easeOut' }
            : {
                duration: isGengar ? 2.2 : isMoving ? 0.55 : 1.8,
                repeat: Infinity,
                ease: 'easeInOut',
              },
        }}
        className="relative flex flex-col items-center"
      >
        {/* Ground shadow */}
        <motion.div
          animate={{
            scaleX: celebrating ? [1, 0.65, 1] : 1,
            opacity: celebrating ? [0.45, 0.2, 0.45] : 0.4,
          }}
          transition={{ duration: 0.7 }}
          className="absolute -bottom-1 h-2.5 w-14 rounded-full bg-black/50 blur-[2px]"
        />

        {/* Personality effect */}
        {isCharmander && (
          <motion.span
            animate={{ scale: [0.8, 1.3, 0.8], opacity: [0.5, 0.9, 0.5] }}
            transition={{ duration: 0.6, repeat: Infinity }}
            className="absolute -left-2 bottom-4 h-4 w-4 rounded-full bg-orange-400/50 blur-sm"
          />
        )}
        {isPikachu && celebrating && (
          <motion.span
            initial={{ scale: 0.4, opacity: 0.9 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="absolute inset-0 rounded-full border-2 border-yellow-300"
          />
        )}
        {isGengar && (
          <motion.span
            animate={{ scale: [0.9, 1.25, 0.9], opacity: [0.25, 0.5, 0.25] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute inset-1 rounded-full bg-purple-500/30 blur-md"
          />
        )}

        <PokemonSprite
          id={companion.id}
          name={companion.name}
          className="relative z-10 h-16 w-16 -scale-x-100 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)] sm:h-20 sm:w-20"
        />
      </motion.div>
    </div>
  );
}
