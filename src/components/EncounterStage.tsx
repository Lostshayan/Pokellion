'use client';

import React, { useEffect, useState } from 'react';
import { animate, motion, useMotionValue } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { PokemonSprite } from '@/components/PokemonSprite';
import { getSpriteUrl } from '@/lib/pokemon-db';
import { getCrowdPercent, getDepthTier } from '@/lib/rarity';
import type { RoundAnswer } from '@/types/pokemon';

interface EncounterStageProps {
  result: RoundAnswer;
  onNext: () => void;
  nextLabel?: string;
}

function getTypeEntrance(primaryType?: string) {
  switch (primaryType) {
    case 'flying':
    case 'dragon':
      return {
        initial: { x: 140, y: -110, scale: 0.45, rotate: -12, opacity: 0 },
        animate: { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 },
        transition: { type: 'spring' as const, stiffness: 160, damping: 16 },
      };
    case 'ghost':
    case 'dark':
    case 'psychic':
      return {
        initial: { scale: 0.65, opacity: 0, filter: 'blur(14px)' },
        animate: { scale: 1, opacity: 1, filter: 'blur(0px)' },
        transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] as const },
      };
    case 'fire':
      return {
        initial: { y: 65, scale: 0.5, opacity: 0 },
        animate: { y: 0, scale: 1, opacity: 1 },
        transition: { type: 'spring' as const, stiffness: 220, damping: 15 },
      };
    case 'electric':
      return {
        initial: { scale: 1.45, opacity: 0 },
        animate: { scale: 1, opacity: 1 },
        transition: { type: 'spring' as const, stiffness: 300, damping: 18 },
      };
    case 'water':
    case 'ice':
      return {
        initial: { y: 45, scale: 0.7, opacity: 0 },
        animate: { y: 0, scale: 1, opacity: 1 },
        transition: { type: 'spring' as const, stiffness: 180, damping: 17 },
      };
    default:
      // Tall-grass leap
      return {
        initial: { x: 75, y: 45, scale: 0.6, opacity: 0 },
        animate: { x: 0, y: 0, scale: 1, opacity: 1 },
        transition: { type: 'spring' as const, stiffness: 190, damping: 14 },
      };
  }
}

export function EncounterStage({
  result,
  onNext,
  nextLabel = 'Continue Journey',
}: EncounterStageProps) {
  const { pokemon, valid, rarity, depthMeters, tier } = result;
  const deepest = result.topExamples[0];
  const crowd = result.surfaceExample;
  const primaryType = pokemon?.types[0];
  const entrance = getTypeEntrance(primaryType);

  const count = useMotionValue(0);
  const [displayDist, setDisplayDist] = useState(0);
  const [landed, setLanded] = useState(!valid);

  useEffect(() => {
    if (!valid || depthMeters <= 0) return;
    const controls = animate(count, depthMeters, {
      duration: 1.05,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplayDist(Math.round(latest)),
      onComplete: () => setLanded(true),
    });
    return () => controls.stop();
  }, [count, valid, depthMeters]);

  const liveTier = valid
    ? getDepthTier(Math.round(displayDist / 10), true)
    : tier;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-lg space-y-5 text-center"
    >
      {/* Central Encounter Panel */}
      <div
        className="relative overflow-hidden rounded-3xl border border-white/20 bg-slate-950/65 p-6 shadow-2xl backdrop-blur-xl"
        style={{
          boxShadow: `0 20px 60px -15px ${liveTier.glowColor}`,
        }}
      >
        {/* Tier Badge */}
        <motion.div
          key={liveTier.id}
          initial={{ scale: 0.85, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 18 }}
          className="inline-block"
        >
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1 text-xs font-extrabold tracking-wide uppercase ${liveTier.badgeClass}`}
          >
            <span>{liveTier.emoji}</span>
            <span>{liveTier.label}</span>
          </span>
        </motion.div>

        {valid && pokemon ? (
          <div className="mt-4 flex flex-col items-center">
            <div className="relative flex h-36 w-36 items-center justify-center">
              {/* Type Aura */}
              <motion.div
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: landed ? 1.15 : 0.9, opacity: 0.45 }}
                transition={{ duration: 0.6 }}
                className="absolute inset-3 rounded-full blur-2xl"
                style={{ backgroundColor: liveTier.glowColor }}
              />

              {/* Animated Sprite with Type-Specific Entrance */}
              <motion.div
                initial={entrance.initial}
                animate={entrance.animate}
                transition={entrance.transition}
                className="relative z-10"
              >
                <PokemonSprite
                  id={pokemon.id}
                  name={pokemon.name}
                  className="h-28 w-28 object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.55)]"
                />
              </motion.div>
            </div>

            <motion.h3
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mt-1 flex items-center gap-1.5 text-2xl font-black text-white"
            >
              {pokemon.name}
              {landed && rarity >= 90 && (
                <Sparkles className="h-5 w-5 text-amber-300" />
              )}
            </motion.h3>

            <div
              className={`mt-1 font-mono text-4xl font-black tracking-tight ${liveTier.colorClass}`}
            >
              +{displayDist.toLocaleString()}m
            </div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: landed ? 1 : 0 }}
              transition={{ duration: 0.35 }}
              className="mt-1 text-xs text-slate-300"
            >
              Only{' '}
              <span className="font-bold text-white">
                {getCrowdPercent(rarity)}
              </span>{' '}
              of trainers would encounter this
            </motion.p>
          </div>
        ) : (
          <div className="py-8">
            <h3 className="text-xl font-bold text-rose-200">
              Wild Pokémon Fled (+0m)
            </h3>
            <p className="mt-1 text-xs text-slate-300">
              Time ran out before locking in a match.
            </p>
          </div>
        )}

        {/* Comparison Bars */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: landed ? 1 : 0, y: landed ? 0 : 8 }}
          transition={{ duration: 0.35, delay: 0.1 }}
          className="mt-5 space-y-2.5 border-t border-white/15 pt-4 text-left text-xs"
        >
          {crowd && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-300">Most Common</span>
                <span className="flex items-center gap-1.5 font-semibold text-sky-300">
                  <img
                    src={getSpriteUrl(crowd.id)}
                    alt=""
                    width={18}
                    height={18}
                    className="h-4 w-4 object-contain [image-rendering:pixelated]"
                  />
                  {crowd.name} ({crowd.rarity * 10}m)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: landed ? `${crowd.rarity}%` : 0 }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full rounded-full bg-sky-400"
                />
              </div>
            </div>
          )}

          {valid && pokemon && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">Your Encounter</span>
                <span className="font-mono font-bold text-emerald-300">
                  {pokemon.name} ({depthMeters}m)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: landed ? `${rarity}%` : 0 }}
                  transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-300"
                />
              </div>
            </div>
          )}

          {deepest && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-amber-200">Rarest Possible</span>
                <span className="flex items-center gap-1.5 font-semibold text-amber-300">
                  <img
                    src={getSpriteUrl(deepest.id)}
                    alt=""
                    width={18}
                    height={18}
                    className="h-4 w-4 object-contain [image-rendering:pixelated]"
                  />
                  {deepest.name} ({deepest.rarity * 10}m)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: landed ? `${deepest.rarity}%` : 0 }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full rounded-full bg-amber-400"
                />
              </div>
            </div>
          )}
        </motion.div>
      </div>

      <motion.button
        type="button"
        onClick={onNext}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: landed ? 1 : 0, y: landed ? 0 : 10 }}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-8 py-3.5 text-sm font-black text-slate-950 shadow-xl shadow-amber-500/25"
      >
        {nextLabel}
        <ArrowRight className="h-4 w-4" />
      </motion.button>
    </motion.div>
  );
}
