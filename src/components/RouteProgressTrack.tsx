'use client';

import React, { useEffect, useRef } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion';
import { PokemonSprite } from '@/components/PokemonSprite';
import { BALL_COLOR, TIER_BALL } from '@/components/px';
import type { CompanionOption } from '@/components/WorldStage';
import type { RoundAnswer } from '@/types/pokemon';

interface RouteProgressTrackProps {
  totalPrompts: number;
  currentIndex: number;
  answers: RoundAnswer[];
  totalDistance: number;
  markerDistance?: number;
  maxDistance?: number;
  companion: CompanionOption;
}

const EASE = [0.4, 0, 0.2, 1] as const;

function toPct(meters: number, max: number) {
  return Math.min(100, Math.max(0, (meters / max) * 100));
}

export function RouteProgressTrack({
  totalPrompts,
  currentIndex,
  answers,
  totalDistance,
  markerDistance,
  maxDistance = 7000,
  companion,
}: RouteProgressTrackProps) {
  const reduced = useReducedMotion();
  const target = markerDistance ?? totalDistance;

  const markerPct = useMotionValue(toPct(target, maxDistance));
  const prevRef = useRef(target);

  useEffect(() => {
    const delta = target - prevRef.current;
    prevRef.current = target;
    const to = toPct(target, maxDistance);
    if (delta <= 0 || reduced) {
      markerPct.set(to);
      return;
    }
    const controls = animate(markerPct, to, {
      duration: 1.1 + 1.3 * Math.min(1, delta / 1000),
      ease: EASE,
    });
    return () => controls.stop();
  }, [target, maxDistance, reduced, markerPct]);

  const fillScale = useTransform(markerPct, (v) => v / 100);
  const markerLeft = useTransform(markerPct, (v) => `${v}%`);

  const dots = answers.reduce<Array<{ idx: number; a: RoundAnswer; pct: number; cum: number }>>(
    (acc, a, idx) => {
      const cum = (acc.length > 0 ? acc[acc.length - 1].cum : 0) + a.depthMeters;
      acc.push({ idx, a, pct: toPct(cum, maxDistance), cum });
      return acc;
    },
    []
  );

  return (
    <div className="mx-auto flex w-[94%] max-w-2xl items-center gap-3 sm:w-[64%]">
      {/* Hard-edged pixel progress track */}
      <div
        className="relative h-2.5 flex-1 bg-[var(--ink)]"
        style={{ boxShadow: '0 0 0 2px var(--slate-hi)' }}
      >
        <motion.div
          style={{ scaleX: fillScale, backgroundColor: 'var(--grass)' }}
          className="h-full origin-left"
        />

        {dots.map(({ idx, a, pct }) => {
          const dotColor = a.valid
            ? BALL_COLOR(TIER_BALL[a.tier.id] ?? 'poke')
            : '#c92d35';
          return (
            <div
              key={idx}
              className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${pct}%`, zIndex: a.valid ? 2 : 1 }}
            >
              <motion.div
                initial={reduced ? false : { scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                className="h-3 w-3"
                style={{
                  backgroundColor: dotColor,
                  boxShadow: '0 0 0 2px var(--ink)',
                }}
              />
            </div>
          );
        })}

        {/* Sliding Companion Marker */}
        <motion.div
          style={{ left: markerLeft }}
          className="pointer-events-none absolute -top-5 z-10 -translate-x-1/2"
        >
          <PokemonSprite
            id={companion.id}
            name={companion.name}
            className="h-6 w-6 -scale-x-100 object-contain drop-shadow"
          />
        </motion.div>
      </div>

      {/* Pixel label readout */}
      <div
        className="px-label shrink-0 bg-[var(--slate)] px-2.5 py-1 text-[var(--bone)]"
        style={{ boxShadow: '0 0 0 2px var(--ink)' }}
      >
        <span className="px-dim">
          {Math.min(currentIndex + 1, totalPrompts)}/{totalPrompts}
        </span>{' '}
        {totalDistance.toLocaleString()}M
      </div>
    </div>
  );
}
