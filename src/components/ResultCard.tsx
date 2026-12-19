'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { getArtworkUrl, getSpriteUrl } from '@/lib/pokemon-db';
import { getCrowdPercent, getDepthTier } from '@/lib/rarity';
import type { RoundAnswer } from '@/types/pokemon';

interface ResultCardProps {
  result: RoundAnswer;
  onNext: () => void;
  nextLabel?: string;
}

const SPARKS = [
  { angle: -70, dist: 68, delay: 0 },
  { angle: -35, dist: 82, delay: 40 },
  { angle: 0, dist: 74, delay: 20 },
  { angle: 35, dist: 84, delay: 50 },
  { angle: 70, dist: 66, delay: 10 },
  { angle: 120, dist: 76, delay: 30 },
  { angle: 155, dist: 70, delay: 60 },
  { angle: -125, dist: 78, delay: 25 },
  { angle: -155, dist: 65, delay: 45 },
  { angle: 180, dist: 72, delay: 15 },
];

export function ResultCard({
  result,
  onNext,
  nextLabel = 'Next Dive',
}: ResultCardProps) {
  const { pokemon, valid, rarity, depthMeters, tier } = result;
  const deepest = result.topExamples[0];
  const crowd = result.surfaceExample;

  const [displayDepth, setDisplayDepth] = useState(0);
  const [landed, setLanded] = useState(!valid);
  const [barsReady, setBarsReady] = useState(!valid);
  const [tierFlashKey, setTierFlashKey] = useState(0);

  useEffect(() => {
    if (!valid || depthMeters <= 0) return;

    let rafId = 0;
    let lastTierId = 'surface';
    const duration = 1050;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(depthMeters * eased);
      setDisplayDepth(val);

      const currentTier = getDepthTier(Math.round(val / 10), true);
      if (currentTier.id !== lastTierId) {
        lastTierId = currentTier.id;
        setTierFlashKey((k) => k + 1);
      }

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setLanded(true);
        setTimeout(() => setBarsReady(true), 120);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [valid, depthMeters]);

  const liveRarity = Math.round(displayDepth / 10);
  const liveTier = valid ? getDepthTier(liveRarity, true) : tier;
  const showBurst = landed && valid && rarity >= 50;

  return (
    <div className="animate-fade-in mx-auto max-w-lg space-y-6 text-center">
      {/* The Catch */}
      <div
        className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-950/70 p-6 backdrop-blur-xl transition-all duration-700"
        style={{
          boxShadow: `0 0 ${landed ? '75px' : '35px'} -12px ${liveTier.glowColor}`,
        }}
      >
        {/* Tier Badge with pop on tier-up */}
        <div key={tierFlashKey} className="animate-badge-pop inline-block">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1 text-xs font-bold tracking-wide uppercase transition-colors duration-300 ${liveTier.badgeClass}`}
          >
            <span>{liveTier.emoji}</span>
            <span>{liveTier.label}</span>
          </span>
        </div>

        {valid && pokemon ? (
          <div className="mt-5 flex flex-col items-center">
            <div className="relative flex h-36 w-36 items-center justify-center">
              {/* Expanding sonar rings on land */}
              {landed && (
                <>
                  <span
                    aria-hidden="true"
                    className="animate-ripple absolute inset-1 rounded-full border-2"
                    style={{ borderColor: liveTier.glowColor }}
                  />
                  <span
                    aria-hidden="true"
                    className="animate-ripple absolute inset-3 rounded-full border"
                    style={{
                      borderColor: liveTier.glowColor,
                      animationDelay: '180ms',
                    }}
                  />
                </>
              )}

              {/* Bioluminescent particle burst for Rare / Deep Cut / Krillion */}
              {showBurst &&
                SPARKS.map((sp, i) => {
                  const rad = (sp.angle * Math.PI) / 180;
                  const tx = Math.cos(rad) * sp.dist;
                  const ty = Math.sin(rad) * sp.dist;
                  return (
                    <span
                      key={i}
                      aria-hidden="true"
                      className="animate-spark absolute h-2 w-2 rounded-full"
                      style={
                        {
                          backgroundColor:
                            rarity >= 90
                              ? '#fbbf24'
                              : rarity >= 75
                                ? '#e879f9'
                                : '#22d3ee',
                          '--tx': `${tx}px`,
                          '--ty': `${ty}px`,
                          animationDelay: `${sp.delay}ms`,
                        } as React.CSSProperties
                      }
                    />
                  );
                })}

              <img
                src={getArtworkUrl(pokemon.id)}
                alt={pokemon.name}
                className={`relative z-10 h-28 w-28 object-contain transition-transform duration-500 ${
                  landed
                    ? 'animate-float scale-105'
                    : 'animate-plunge scale-95'
                }`}
                style={{
                  filter: `drop-shadow(0 12px 26px ${liveTier.glowColor})`,
                }}
              />
            </div>

            <h3 className="mt-1 flex items-center gap-1.5 text-2xl font-black text-white">
              {pokemon.name}
              {landed && rarity >= 90 && (
                <Sparkles className="h-5 w-5 text-amber-300 animate-pulse" />
              )}
            </h3>

            <div
              className={`mt-1 font-mono text-4xl font-black tracking-tight transition-transform duration-300 ${
                landed ? 'scale-105' : 'scale-100'
              } ${liveTier.colorClass}`}
            >
              +{displayDepth.toLocaleString()}m
            </div>

            <p
              className={`mt-1 text-xs text-slate-400 transition-opacity duration-500 ${
                landed ? 'opacity-100' : 'opacity-0'
              }`}
            >
              Only{' '}
              <span className="font-semibold text-slate-200">
                {getCrowdPercent(rarity)}
              </span>{' '}
              of trainers would think of this
            </p>
          </div>
        ) : (
          <div className="py-8">
            <div className="animate-bounce text-3xl">🫧</div>
            <h3 className="mt-2 text-xl font-bold text-rose-200">
              Washed Ashore (+0m)
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              No valid Pokémon locked in for this prompt.
            </p>
          </div>
        )}

        {/* Animated Depth Comparison Bars */}
        <div
          className={`mt-6 space-y-3 border-t border-white/10 pt-4 text-left text-xs transition-all duration-500 ${
            barsReady ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
          }`}
        >
          {crowd && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Surface Pick</span>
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
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full bg-sky-400/75 transition-all duration-700 ease-out"
                  style={{ width: barsReady ? `${crowd.rarity}%` : '0%' }}
                />
              </div>
            </div>
          )}

          {valid && pokemon && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-cyan-200">Your Catch</span>
                <span className="font-mono font-bold text-cyan-300">
                  {pokemon.name} ({depthMeters}m)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300 transition-all duration-700 ease-out"
                  style={{ width: barsReady ? `${rarity}%` : '0%' }}
                />
              </div>
            </div>
          )}

          {deepest && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-amber-200/80">Deepest Possible</span>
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
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full bg-amber-400/85 transition-all duration-700 ease-out"
                  style={{ width: barsReady ? `${deepest.rarity}%` : '0%' }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onNext}
        className={`inline-flex items-center gap-2 rounded-full bg-cyan-400 px-8 py-3.5 text-sm font-black text-slate-950 shadow-lg shadow-cyan-500/25 transition-all duration-500 hover:brightness-110 active:scale-95 ${
          barsReady ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
        }`}
      >
        {nextLabel}
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}
