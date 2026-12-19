'use client';

import React from 'react';
import { getSpriteUrl } from '@/lib/pokemon-db';
import type { RoundAnswer } from '@/types/pokemon';

interface DiveCurveProps {
  answers: RoundAnswer[];
}

export function DiveCurve({ answers }: DiveCurveProps) {
  const maxDepth = Math.max(1000, answers.length * 1000);
  const totalDepth = answers.reduce((sum, a) => sum + a.depthMeters, 0);
  const points = answers.reduce<
    Array<{
      idx: number;
      answer: RoundAnswer;
      cumulative: number;
      xPct: number;
      yPct: number;
    }>
  >((acc, a, idx) => {
    const prevCum = acc.length > 0 ? acc[acc.length - 1].cumulative : 0;
    const cumulative = prevCum + a.depthMeters;
    const yPct = Math.min(94, Math.max(8, (cumulative / maxDepth) * 88 + 6));
    const xPct = a.valid ? 20 + (a.rarity / 100) * 65 : 15;
    acc.push({ idx, answer: a, cumulative, xPct, yPct });
    return acc;
  }, []);

  // Build smooth SVG path in a 320x360 viewBox
  const W = 320;
  const H = 360;
  const coords = [
    { x: 48, y: 12 },
    ...points.map((p) => ({
      x: (p.xPct / 100) * W,
      y: (p.yPct / 100) * H,
    })),
  ];

  let pathD = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const midY = (prev.y + curr.y) / 2;
    pathD += ` C ${prev.x} ${midY}, ${curr.x} ${midY}, ${curr.x} ${curr.y}`;
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-b from-sky-950/60 via-slate-950/90 to-[#02050d] p-5">
      <div className="mb-3 flex items-center justify-between text-xs font-semibold tracking-wider text-cyan-300/70 uppercase">
        <span>Dive Curve</span>
        <span className="font-mono">0m → {totalDepth.toLocaleString()}m</span>
      </div>

      <div className="relative mx-auto h-[360px] w-full max-w-md">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-full w-full overflow-visible"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="diveGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
          </defs>
          {/* Depth grid lines */}
          {[0.25, 0.5, 0.75, 1].map((frac) => (
            <line
              key={frac}
              x1={0}
              x2={W}
              y1={frac * H}
              y2={frac * H}
              stroke="rgba(255,255,255,0.06)"
              strokeDasharray="4 4"
            />
          ))}
          <path
            d={pathD}
            fill="none"
            stroke="url(#diveGrad)"
            strokeWidth="3"
            strokeLinecap="round"
            className="animate-draw-path"
          />
          {coords.slice(1).map((c, idx) => {
            const pt = points[idx];
            const fill =
              pt.answer.tier.id === 'krillion'
                ? '#fbbf24'
                : pt.answer.tier.id === 'abyssal'
                  ? '#e879f9'
                  : pt.answer.valid
                    ? '#22d3ee'
                    : '#fb7185';
            return (
              <circle
                key={idx}
                cx={c.x}
                cy={c.y}
                r={5.5}
                fill={fill}
                stroke="#020814"
                strokeWidth="2"
              />
            );
          })}
        </svg>

        {/* Labels next to nodes */}
        {points.map((pt) => (
          <div
            key={pt.idx}
            style={{
              top: `${pt.yPct}%`,
              left: `${Math.min(68, pt.xPct + 4)}%`,
              animationDelay: `${pt.idx * 170 + 200}ms`,
            }}
            className="animate-fade-in pointer-events-none absolute -translate-y-1/2 flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-950/85 px-2 py-0.5 text-[11px] shadow-md backdrop-blur-sm"
          >
            {pt.answer.pokemon && (
              <img
                src={getSpriteUrl(pt.answer.pokemon.id)}
                alt=""
                width={18}
                height={18}
                className="h-4 w-4 object-contain [image-rendering:pixelated]"
              />
            )}
            <span className="font-bold text-white">
              {pt.answer.pokemon ? pt.answer.pokemon.name : 'Miss'}
            </span>
            <span className={`font-mono ${pt.answer.tier.colorClass}`}>
              +{pt.answer.depthMeters}m
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
