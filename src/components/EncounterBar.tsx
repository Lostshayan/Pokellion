'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { getSpriteUrl } from '@/lib/pokemon-db';
import type { RoundAnswer } from '@/types/pokemon';

interface EncounterBarProps {
  result: RoundAnswer;
  onNext: () => void;
  nextLabel?: string;
}

export function EncounterBar({
  result,
  onNext,
  nextLabel = 'Continue Journey',
}: EncounterBarProps) {
  const crowd = result.surfaceExample;
  const deepest = result.topExamples[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto flex w-fit max-w-[94vw] flex-wrap items-center justify-center gap-4 rounded-full border border-white/20 bg-black/45 px-5 py-2 shadow-2xl backdrop-blur-md"
    >
      {!result.valid && (
        <span className="text-xs font-bold text-rose-300">
          Wild Pokémon Fled (+0m)
        </span>
      )}

      {crowd && (
        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-white/60">Common:</span>
          <img
            src={getSpriteUrl(crowd.id)}
            alt=""
            width={18}
            height={18}
            className="h-4 w-4 object-contain [image-rendering:pixelated]"
          />
          <span className="font-bold text-sky-300">
            {crowd.name} ({crowd.rarity * 10}m)
          </span>
        </div>
      )}

      {deepest && (
        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-white/60">Rarest:</span>
          <img
            src={getSpriteUrl(deepest.id)}
            alt=""
            width={18}
            height={18}
            className="h-4 w-4 object-contain [image-rendering:pixelated]"
          />
          <span className="font-bold text-amber-300">
            {deepest.name} ({deepest.rarity * 10}m)
          </span>
        </div>
      )}

      <motion.button
        type="button"
        onClick={onNext}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-400 px-4 py-1.5 text-xs font-black text-slate-950 shadow-md"
      >
        {nextLabel}
        <ArrowRight className="h-3.5 w-3.5" />
      </motion.button>
    </motion.div>
  );
}
