'use client';

import React, { useEffect, useState } from 'react';
import { animate, motion, useMotionValue } from 'framer-motion';
import { Check, RotateCcw, Share2 } from 'lucide-react';
import { PokemonSprite } from '@/components/PokemonSprite';
import { getSpriteUrl } from '@/lib/pokemon-db';
import { getOverallDiveRank } from '@/lib/rarity';
import type { RoundAnswer } from '@/types/pokemon';

interface JourneyCompleteProps {
  dateKey: string;
  answers: RoundAnswer[];
  onShare: () => void;
  copied: boolean;
  onReplay: () => void;
}

export function JourneyComplete({
  dateKey,
  answers,
  onShare,
  copied,
  onReplay,
}: JourneyCompleteProps) {
  const totalDist = answers.reduce((s, a) => s + a.depthMeters, 0);
  const rank = getOverallDiveRank(totalDist, answers.length);

  const count = useMotionValue(0);
  const [displayDist, setDisplayDist] = useState(0);

  useEffect(() => {
    const controls = animate(count, totalDist, {
      duration: 1.3,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplayDist(Math.round(v)),
    });
    return () => controls.stop();
  }, [count, totalDist]);

  // Build winding route path across 7 stops
  const W = 560;
  const H = 140;
  const stops = answers.map((a, i) => {
    const x = 42 + (i / Math.max(1, answers.length - 1)) * (W - 84);
    const y = a.valid ? 98 - (a.rarity / 100) * 62 : 112;
    return { x, y, answer: a, idx: i };
  });

  let pathD = stops.length > 0 ? `M ${stops[0].x} ${stops[0].y}` : '';
  for (let i = 1; i < stops.length; i++) {
    const prev = stops[i - 1];
    const curr = stops[i];
    const midX = (prev.x + curr.x) / 2;
    pathD += ` C ${midX} ${prev.y}, ${midX} ${curr.y}, ${curr.x} ${curr.y}`;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-xl space-y-5"
    >
      {/* Hero Completion Card */}
      <div className="rounded-3xl border border-white/20 bg-slate-950/70 p-6 text-center shadow-2xl backdrop-blur-xl">
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-xs font-bold tracking-widest text-amber-300 uppercase"
        >
          Journey Complete • {dateKey}
        </motion.div>

        <div className="mt-2 font-mono text-5xl font-black text-white">
          {displayDist.toLocaleString()}
          <span className="text-2xl text-amber-300">m</span>
        </div>

        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.45, type: 'spring', stiffness: 260, damping: 16 }}
          className="mt-1 text-xl font-black text-emerald-300"
        >
          {rank.title}
        </motion.div>
        <p className="text-xs text-slate-300">{rank.subtitle}</p>

        {/* Winding Route Trail Map */}
        <div className="mt-5 rounded-2xl border border-white/10 bg-slate-900/60 p-3">
          <div className="mb-1 flex items-center justify-between text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            <span>Route Trail</span>
            <span>Peak = Rarest Encounter</span>
          </div>
          <div className="relative h-36 w-full">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="h-full w-full overflow-visible"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="routeGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#4ade80" />
                  <stop offset="50%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#fbbf24" />
                </linearGradient>
              </defs>
              <motion.path
                d={pathD}
                fill="none"
                stroke="url(#routeGrad)"
                strokeWidth="3.5"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.3, ease: [0.22, 1, 0.36, 1] }}
              />
              {stops.map((st) => (
                <motion.circle
                  key={st.idx}
                  cx={st.x}
                  cy={st.y}
                  r={5}
                  fill={st.answer.valid ? '#fbbf24' : '#fb7185'}
                  stroke="#020617"
                  strokeWidth="2"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2 + st.idx * 0.14, type: 'spring' }}
                />
              ))}
            </svg>

            {stops.map((st) => (
              <motion.div
                key={st.idx}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  delay: 0.25 + st.idx * 0.14,
                  type: 'spring',
                  stiffness: 280,
                  damping: 16,
                }}
                style={{
                  left: `${(st.x / W) * 100}%`,
                  top: `${(st.y / H) * 100}%`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-8"
              >
                {st.answer.pokemon && (
                  <PokemonSprite
                    id={st.answer.pokemon.id}
                    name={st.answer.pokemon.name}
                    className="h-8 w-8 object-contain drop-shadow"
                    animated={false}
                  />
                )}
              </motion.div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-center gap-3">
          <motion.button
            type="button"
            onClick={onShare}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-3 text-sm font-black text-slate-950 shadow-lg shadow-amber-500/25"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Copied!
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                Share Journey
              </>
            )}
          </motion.button>
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-4 py-3 text-xs font-bold text-white hover:bg-white/15"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Replay
          </button>
        </div>
      </div>

      {/* Staggered Encounter Log */}
      <div className="space-y-1.5">
        {answers.map((a, idx) => (
          <motion.div
            key={a.promptId}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.35 + idx * 0.07 }}
            className="flex items-center justify-between rounded-2xl border border-white/15 bg-slate-950/65 px-3.5 py-2.5 text-xs backdrop-blur-md"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-mono text-slate-400">{idx + 1}</span>
              {a.pokemon ? (
                <img
                  src={getSpriteUrl(a.pokemon.id)}
                  alt=""
                  width={24}
                  height={24}
                  className="h-6 w-6 shrink-0 object-contain [image-rendering:pixelated]"
                />
              ) : (
                <span className="w-6 text-center text-rose-400">—</span>
              )}
              <div className="min-w-0">
                <div className="truncate font-bold text-white">
                  {a.pokemon ? a.pokemon.name : 'Fled'}
                </div>
                <div className="truncate text-[11px] text-slate-400">
                  {a.promptTitle}
                </div>
              </div>
            </div>
            <div className={`shrink-0 font-mono font-bold ${a.tier.colorClass}`}>
              +{a.depthMeters}m
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
