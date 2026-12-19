'use client';

import React from 'react';
import { DEPTH_TIERS } from '@/lib/rarity';
import type { DepthTier } from '@/types/pokemon';

interface DepthMeterProps {
  rarity: number; // 0..99
  depthMeters: number;
  tier: DepthTier;
  valid: boolean;
}

export function DepthMeter({
  rarity,
  depthMeters,
  tier,
  valid,
}: DepthMeterProps) {
  // Position from top (0% = surface, 100% = bottom of trench)
  const clampedPct = valid ? Math.max(4, Math.min(96, rarity)) : 4;

  // Tiers ordered from surface (top) to krillion (bottom)
  const zonesTopToBottom = [...DEPTH_TIERS].reverse();

  return (
    <div className="rounded-2xl border border-cyan-400/20 bg-slate-950/60 p-4 backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold tracking-wider text-cyan-300/80 uppercase">
          Ocean Depth Gauge
        </span>
        <span className={`font-mono text-sm font-bold ${tier.colorClass}`}>
          {valid ? `${depthMeters.toLocaleString()}m` : '0m (Surface)'}
        </span>
      </div>

      <div className="relative h-56 w-full overflow-hidden rounded-xl border border-white/10 bg-gradient-to-b from-sky-500/25 via-indigo-900/50 to-fuchsia-950/80">
        {/* Zone bands */}
        <div className="flex h-full flex-col justify-between px-3 py-2 text-[11px] font-medium">
          {zonesTopToBottom.map((z) => (
            <div
              key={z.id}
              className="flex items-center justify-between border-b border-white/5 pb-1 last:border-b-0"
            >
              <span className="text-slate-300/75">
                {z.emoji} {z.zone}
              </span>
              <span className="font-mono text-slate-400/70">
                {z.minRarity}%+
              </span>
            </div>
          ))}
        </div>

        {/* Animated depth marker */}
        <div
          className="pointer-events-none absolute right-2 left-2 flex items-center gap-2 transition-all duration-700 ease-out"
          style={{ top: `calc(${clampedPct}% - 14px)` }}
        >
          <div
            className="h-0.5 flex-1 rounded-full"
            style={{
              backgroundColor: valid ? '#22d3ee' : '#fb7185',
              boxShadow: `0 0 12px ${tier.glowColor}`,
            }}
          />
          <div
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold shadow-lg backdrop-blur-md ${tier.badgeClass}`}
          >
            <span>{tier.emoji}</span>
            <span>{valid ? `${rarity}% Rare` : 'Miss'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
