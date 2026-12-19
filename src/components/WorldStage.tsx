'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { PxBox, TierBadge } from '@/components/px';
import {
  getAnimatedSpriteUrl,
  getArtworkUrl,
  getSpriteUrl,
} from '@/lib/pokemon-db';
import { getCrowdPercent, getDepthTier } from '@/lib/rarity';
import type { RoundAnswer } from '@/types/pokemon';

export type CompanionState = 'IDLE' | 'WALK' | 'RUN' | 'ENCOUNTER' | 'CELEBRATE';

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

/** Legacy exports (other files may import them). Layout now derives from the pixel grid. */
export const PX_PER_METER = 1.5;
export const GROUND_Y = '21%';

// ---------------------------------------------------------------------------
// Pixel world constants
// ---------------------------------------------------------------------------
// Layers live in public/assets/world/pixel/{morning,dusk,night}/{far,mid,ground,near}.png
// Each is 960x270 native pixels and tiles horizontally. They are drawn at an
// INTEGER zoom (S) with nearest-neighbour scaling so every art pixel is the
// same size on screen. Never scale pixel art by a fractional amount.
const NATIVE_W = 960;
const NATIVE_H = 270;
const FEET_Y = 216; // native y where characters' feet touch the trail (trail band is y=200..226)
const MAX_S = 6;

type Biome = 'morning' | 'dusk' | 'night';
const BIOMES: Biome[] = ['morning', 'dusk', 'night'];
const DEFAULT_SKY: Record<Biome, string> = {
  morning: '#6cb4e6',
  dusk: '#7e5692',
  night: '#0e1030',
};

// Parallax speeds relative to the trail. Far layer also drifts on its own.
const SPEED_FAR = 0.12;
const SPEED_MID = 0.35;
const SPEED_GROUND = 1;
const SPEED_NEAR = 1.6;
const CLOUD_DRIFT_SECONDS = 240; // one full tile of idle cloud drift

// near.png has hanging leaf clusters along its top edge. Hide that band
// (fraction of the layer height) so only the foreground grass remains.
const NEAR_HIDE_TOP = 0.3;

// ---------------------------------------------------------------------------
// Travel tuning (how far the world runs per answer)
// ---------------------------------------------------------------------------
const TRAVEL_VW_MIN = 0.3; // screens travelled for the smallest encounter
const TRAVEL_VW_SPAN = 1.7; // extra screens for a full 1,000m encounter
const TRAVEL_SEC_MIN = 1.1;
const TRAVEL_SEC_SPAN = 1.3;
const FLASH_MIN_RARITY = 80; // rare answers get a quick screen flash
const FALLBACK_VW = 1440;

function travelPx(deltaMeters: number, vw: number) {
  const f = Math.min(1, deltaMeters / 1000);
  return vw * (TRAVEL_VW_MIN + TRAVEL_VW_SPAN * f);
}

function travelSeconds(deltaMeters: number) {
  const f = Math.min(1, deltaMeters / 1000);
  return TRAVEL_SEC_MIN + TRAVEL_SEC_SPAN * f;
}

/** Rough meters -> px mapping, only used to place the world when it snaps. */
function metersToPx(meters: number, vw: number) {
  return vw * (meters / 1000) * 1.2;
}

function pickScale(vh: number) {
  return Math.min(MAX_S, Math.max(2, Math.round(vh / NATIVE_H)));
}

interface WorldStageProps {
  distanceMeters: number;
  companion: CompanionOption;
  companionState: CompanionState;
  encounter: RoundAnswer | null;
  isPartyMode?: boolean;
}

function getTypeEntrance(primaryType?: string) {
  switch (primaryType) {
    case 'flying':
    case 'dragon':
      return {
        initial: { x: 180, y: -150, opacity: 0 },
        animate: { x: 0, y: 0, opacity: 1 },
        transition: { type: 'spring' as const, stiffness: 140, damping: 16 },
      };
    case 'ghost':
    case 'dark':
    case 'psychic':
      return {
        initial: { x: 40, opacity: 0, filter: 'blur(6px)' },
        animate: { x: 0, opacity: 1, filter: 'blur(0px)' },
        transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] as const },
      };
    case 'fire':
      return {
        initial: { x: 40, y: 70, opacity: 0 },
        animate: { x: 0, y: 0, opacity: 1 },
        transition: { type: 'spring' as const, stiffness: 200, damping: 15 },
      };
    case 'electric':
      return {
        initial: { x: 120, opacity: 0 },
        animate: { x: 0, opacity: 1 },
        transition: { type: 'spring' as const, stiffness: 320, damping: 20 },
      };
    default:
      return {
        initial: { x: 130, y: 30, opacity: 0 },
        animate: { x: 0, y: 0, opacity: 1 },
        transition: { type: 'spring' as const, stiffness: 175, damping: 15 },
      };
  }
}

const COMPANION_VARIANTS = {
  IDLE: {
    y: [0, -2, 0],
    rotate: 0,
    scaleY: 1,
    transition: { y: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' as const } },
  },
  WALK: {
    y: [0, -6, 0],
    rotate: [-3, 3, -3],
    scaleY: 1,
    transition: {
      y: { duration: 0.28, repeat: Infinity, ease: 'easeInOut' as const },
      rotate: { duration: 0.56, repeat: Infinity, ease: 'easeInOut' as const },
    },
  },
  RUN: {
    y: [0, -9, 0],
    rotate: [2, 6, 2],
    scaleY: 1,
    transition: {
      y: { duration: 0.24, repeat: Infinity, ease: 'easeInOut' as const },
      rotate: { duration: 0.48, repeat: Infinity, ease: 'easeInOut' as const },
    },
  },
  ENCOUNTER: {
    y: 0,
    rotate: 0,
    scaleY: 1,
    transition: { duration: 0.3, ease: 'easeOut' as const },
  },
  CELEBRATE: {
    y: [0, -44, 0],
    rotate: 0,
    scaleY: [1, 1.05, 0.85, 1],
    transition: { duration: 0.5, ease: 'easeOut' as const },
  },
};

const SHADOW_VARIANTS = {
  IDLE: { scaleX: [1, 0.96, 1], opacity: [0.4, 0.36, 0.4], transition: { duration: 2.4, repeat: Infinity } },
  WALK: { scaleX: [1, 0.82, 1], opacity: [0.4, 0.28, 0.4], transition: { duration: 0.28, repeat: Infinity } },
  RUN: { scaleX: [1, 0.74, 1], opacity: [0.4, 0.22, 0.4], transition: { duration: 0.24, repeat: Infinity } },
  ENCOUNTER: { scaleX: 1.05, opacity: 0.42, transition: { duration: 0.3 } },
  CELEBRATE: { scaleX: [1, 0.55, 1.05, 1], opacity: [0.4, 0.16, 0.44, 0.4], transition: { duration: 0.5 } },
};

interface LeafParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  alpha: number;
  phase: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

const TYPE_BURST_COLORS: Record<string, string[]> = {
  fire: ['#fb923c', '#facc15', '#f87171'],
  electric: ['#fde047', '#fef08a', '#38bdf8'],
  ghost: ['#c084fc', '#a855f7', '#e879f9'],
  dark: ['#a78bfa', '#818cf8', '#c084fc'],
  psychic: ['#f472b6', '#e879f9', '#c084fc'],
  water: ['#38bdf8', '#7dd3fc', '#bae6fd'],
  ice: ['#bae6fd', '#e0f2fe', '#67e8f3'],
  flying: ['#e0f2fe', '#bae6fd', '#ffffff'],
  dragon: ['#818cf8', '#38bdf8', '#f472b6'],
  grass: ['#4ade80', '#a3e635', '#86efac'],
};

// ---------------------------------------------------------------------------
// PixelSprite: Showdown animated GIF (real idle loop) shown at an INTEGER zoom
// so its pixels match the world's pixel size. Falls back to the static sprite,
// then to official artwork, if a URL fails.
// ---------------------------------------------------------------------------
function PixelSprite({
  id,
  name,
  k,
  maxH,
  flip = false,
  style,
}: {
  id: number;
  name: string;
  /** Preferred integer zoom. */
  k: number;
  /** Max on-screen height in px; zoom drops (min 1) for very tall Pokémon. */
  maxH: number;
  flip?: boolean;
  style?: React.CSSProperties;
}) {
  const [stage, setStage] = useState(0);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);

  const src =
    stage === 0
      ? getAnimatedSpriteUrl(id)
      : stage === 1
        ? getSpriteUrl(id)
        : getArtworkUrl(id);
  const pixel = stage < 2;

  let width: number | undefined;
  let height: number | undefined;
  if (pixel && dims) {
    const kk = Math.max(1, Math.min(k, Math.floor(maxH / dims.h)));
    width = dims.w * kk;
    height = dims.h * kk;
  } else if (!pixel) {
    height = Math.round(maxH * 0.75);
  }

  return (
    <img
      src={src}
      alt={name}
      draggable={false}
      onLoad={(e) => {
        if (pixel) {
          setDims({
            w: e.currentTarget.naturalWidth,
            h: e.currentTarget.naturalHeight,
          });
        }
      }}
      onError={() => {
        setDims(null);
        setStage((s) => Math.min(2, s + 1));
      }}
      style={{
        width,
        height,
        maxWidth: 'none',
        imageRendering: pixel ? 'pixelated' : 'auto',
        transform: flip ? 'scaleX(-1)' : undefined,
        visibility: pixel && !dims ? 'hidden' : 'visible',
        ...style,
      }}
    />
  );
}

// ---------------------------------------------------------------------------
// LayerStrip: one parallax layer. A wide div (viewport + one tile) whose
// background repeats the 960-px tile; we translate it by (offset mod tile) so
// it loops with no seam. Only `transform` animates.
// ---------------------------------------------------------------------------
function LayerStrip({
  name,
  x,
  S,
  tileW,
  duskOpacity,
  nightOpacity,
  sky,
  fillHeight = false,
  mask,
}: {
  name: 'far' | 'mid' | 'ground' | 'near';
  x: MotionValue<string>;
  S: number;
  tileW: number;
  duskOpacity: number;
  nightOpacity: number;
  sky: Record<Biome, string>;
  /** far layer: fill the whole viewport height with the sky colour above the art. */
  fillHeight?: boolean;
  mask?: string;
}) {
  const opacities: Record<Biome, number> = {
    morning: 1,
    dusk: duskOpacity,
    night: nightOpacity,
  };

  return (
    <motion.div
      style={{
        transform: x,
        willChange: 'transform',
        width: `calc(100% + ${tileW}px)`,
        height: fillHeight ? '100%' : NATIVE_H * S,
        maskImage: mask,
        WebkitMaskImage: mask,
      }}
      className="pointer-events-none absolute bottom-0 left-0"
    >
      {BIOMES.map(
        (b) =>
          opacities[b] > 0 && (
            <div
              key={b}
              className="absolute inset-0"
              style={{
                opacity: opacities[b],
                backgroundColor: fillHeight ? sky[b] : undefined,
                backgroundImage: `url(/assets/world/pixel/${b}/${name}.png)`,
                backgroundRepeat: 'repeat-x',
                backgroundSize: `${tileW}px ${NATIVE_H * S}px`,
                backgroundPosition: 'left bottom',
                imageRendering: 'pixelated',
              }}
            />
          )
      )}
    </motion.div>
  );
}

export function WorldStage({
  distanceMeters,
  companion,
  companionState,
  encounter,
  isPartyMode = false,
}: WorldStageProps) {
  const reduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const distRef = useRef(distanceMeters);
  const stateRef = useRef<CompanionState>(companionState);
  const pendingBurstRef = useRef<string | null>(null);

  // View metrics. Refs mirror state so MotionValue transforms and the canvas
  // loop always read current values without re-subscribing.
  const [view, setView] = useState({ w: FALLBACK_VW, h: 900, S: 3 });
  const vwRef = useRef(FALLBACK_VW);
  const sRef = useRef(3);
  const tileWRef = useRef(NATIVE_W * 3);
  const [sky, setSky] = useState<Record<Biome, string>>(DEFAULT_SKY);

  const [isScrolling, setIsScrolling] = useState(false);

  // The world only moves once the player has seen the reveal and continues, so
  // while an encounter is on screen we hold the position from BEFORE it.
  // (Assumes distanceMeters already includes the active encounter's depth.)
  const travelledMeters = Math.max(
    0,
    distanceMeters - (encounter?.depthMeters ?? 0)
  );

  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const S = pickScale(h);
      vwRef.current = w;
      sRef.current = S;
      tileWRef.current = NATIVE_W * S;
      setView({ w, h, S });
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Preload every layer, and sample each biome's sky colour from the top-left
  // pixel of far.png, so any extra viewport height above the art blends in.
  useEffect(() => {
    const layers = ['far', 'mid', 'ground', 'near'];
    BIOMES.forEach((b) => {
      layers.forEach((l) => {
        const img = new Image();
        img.src = `/assets/world/pixel/${b}/${l}.png`;
        if (l === 'far') {
          img.onload = () => {
            try {
              const c = document.createElement('canvas');
              c.width = 1;
              c.height = 1;
              const g = c.getContext('2d');
              if (!g) return;
              g.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1);
              const [r, gg, bb] = g.getImageData(0, 0, 1, 1).data;
              setSky((s) => ({ ...s, [b]: `rgb(${r},${gg},${bb})` }));
            } catch {
              // keep default
            }
          };
        }
      });
    });
  }, []);

  // Single MotionValue driving every moving layer (no per-frame React renders)
  const scrollPx = useMotionValue(metersToPx(travelledMeters, FALLBACK_VW));
  const prevMetersRef = useRef(travelledMeters);
  const scrollControlsRef = useRef<ReturnType<typeof animate> | null>(null);
  // Depth of the encounter that was on screen during the PREVIOUS render. The
  // world only "runs" when that encounter is dismissed; any other jump in
  // distance (page reload restoring saved progress, replay) just snaps.
  const heldEncounterRef = useRef(0);

  useEffect(() => {
    distRef.current = travelledMeters;
    const delta = travelledMeters - prevMetersRef.current;
    prevMetersRef.current = travelledMeters;
    if (delta === 0) return;

    scrollControlsRef.current?.stop();
    const vw = vwRef.current;

    if (delta < 0 || reduced || heldEncounterRef.current <= 0) {
      scrollPx.set(metersToPx(travelledMeters, vw));
      queueMicrotask(() => setIsScrolling(false));
      return;
    }

    const target = scrollPx.get() + travelPx(delta, vw);
    queueMicrotask(() => setIsScrolling(true));
    scrollControlsRef.current = animate(scrollPx, target, {
      duration: travelSeconds(delta),
      ease: [0.4, 0, 0.2, 1],
      onComplete: () => setIsScrolling(false),
    });
  }, [travelledMeters, reduced, scrollPx]);

  useEffect(() => () => scrollControlsRef.current?.stop(), []);

  // Declared AFTER the scroll effect so that effect reads the previous value.
  useEffect(() => {
    heldEncounterRef.current = encounter?.depthMeters ?? 0;
  });

  // Idle cloud drift so the sky is never frozen (0 -> 1 = one tile).
  const drift = useMotionValue(0);
  useEffect(() => {
    if (reduced) {
      drift.set(0);
      return;
    }
    const controls = animate(drift, 1, {
      duration: CLOUD_DRIFT_SECONDS,
      ease: 'linear',
      repeat: Infinity,
    });
    return () => controls.stop();
  }, [reduced, drift]);

  // translate3d wrapped to one tile; rounded to whole device pixels.
  const wrapX = (px: number) => {
    const t = tileWRef.current;
    const m = ((px % t) + t) % t;
    return `translate3d(${-Math.round(m)}px, 0, 0)`;
  };
  const farX = useTransform([scrollPx, drift], ([v, d]: number[]) =>
    wrapX(v * SPEED_FAR + d * tileWRef.current)
  );
  const midX = useTransform(scrollPx, (v) => wrapX(v * SPEED_MID));
  const groundX = useTransform(scrollPx, (v) => wrapX(v * SPEED_GROUND));
  const nearX = useTransform(scrollPx, (v) => wrapX(v * SPEED_NEAR));

  // Biome opacities across 0m -> 7,000m (based on distance actually travelled)
  const duskOpacity = Math.min(1, Math.max(0, (travelledMeters - 1600) / 800));
  const nightOpacity = Math.min(1, Math.max(0, (travelledMeters - 4000) / 900));

  const spriteFilter =
    nightOpacity > 0.5
      ? 'brightness(0.72) saturate(0.9) hue-rotate(-10deg)'
      : duskOpacity > 0.5
        ? 'brightness(0.88) saturate(0.92)'
        : 'none';

  // Only move when the world moves. Idle otherwise.
  const effectiveCompanionState: CompanionState = isScrolling
    ? 'RUN'
    : companionState === 'WALK'
      ? 'IDLE'
      : companionState;

  useEffect(() => {
    stateRef.current = effectiveCompanionState;
  }, [effectiveCompanionState]);

  useEffect(() => {
    if (encounter?.valid && encounter.pokemon) {
      pendingBurstRef.current = encounter.pokemon.types[0] || 'grass';
    }
  }, [encounter]);

  // Encounter odometer
  const count = useMotionValue(0);
  const [displayDist, setDisplayDist] = useState(0);
  const [landed, setLanded] = useState(false);

  useEffect(() => {
    if (!encounter || !encounter.valid || encounter.depthMeters <= 0) {
      queueMicrotask(() => {
        setDisplayDist(0);
        setLanded(Boolean(encounter && !encounter.valid));
      });
      return;
    }
    queueMicrotask(() => setLanded(false));
    count.set(0);
    const controls = animate(count, encounter.depthMeters, {
      duration: reduced ? 0.05 : 1.0,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplayDist(Math.round(v)),
      onComplete: () => setLanded(true),
    });
    return () => controls.stop();
  }, [encounter, count, reduced]);

  // Atmosphere canvas, drawn in chunky art-pixel squares so it matches the world
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let time = 0;
    let last = 0;
    let dustTimer = 0;
    let rafId = 0;

    const leaves: LeafParticle[] = Array.from({ length: 22 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: -0.025 - Math.random() * 0.03,
      vy: 0.015 + Math.random() * 0.025,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 2.2,
      size: 1,
      alpha: 0.55 + Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
    }));

    const bursts: BurstParticle[] = [];
    const dust: DustParticle[] = [];

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
    }

    window.addEventListener('resize', resize);
    resize();

    // Snap a square to the art-pixel grid.
    function sq(x: number, y: number, wPx: number, hPx = wPx) {
      if (!ctx) return;
      const s = sRef.current;
      ctx.fillRect(
        Math.round(x / s) * s,
        Math.round(y / s) * s,
        Math.max(1, Math.round(wPx)) * s,
        Math.max(1, Math.round(hPx)) * s
      );
    }

    const feetFromBottom = () => (NATIVE_H - FEET_Y) * sRef.current;

    function spawnBurst(type: string) {
      const colors = TYPE_BURST_COLORS[type] || ['#a3e635', '#4ade80', '#fde047'];
      const s = sRef.current;
      const ox = w * (w >= 640 ? 0.7 : 0.62);
      const oy = h - feetFromBottom() - 22 * s;
      for (let i = 0; i < 28; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 200;
        bursts.push({
          x: ox + (Math.random() - 0.5) * 30,
          y: oy + (Math.random() - 0.5) * 30,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          size: Math.random() < 0.7 ? 1 : 2,
          color: colors[i % colors.length],
          life: 0,
          maxLife: 0.75 + Math.random() * 0.45,
        });
      }
    }

    function spawnDust() {
      const s = sRef.current;
      const footX = w * (w >= 640 ? 0.3 : 0.26) - 12 * s;
      const footY = h - feetFromBottom();
      const n = 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) {
        dust.push({
          x: footX + (Math.random() - 0.5) * 10,
          y: footY - Math.random() * 4 * s,
          vx: -(90 + Math.random() * 110),
          vy: -(8 + Math.random() * 22),
          size: Math.random() < 0.6 ? 1 : 2,
          life: 0,
          maxLife: 0.4 + Math.random() * 0.3,
        });
      }
    }

    function frame(now: number) {
      if (!ctx) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      if (!prefersReduced) time += dt;

      if (pendingBurstRef.current) {
        spawnBurst(pendingBurstRef.current);
        pendingBurstRef.current = null;
      }

      ctx.clearRect(0, 0, w, h);

      const isNight = distRef.current >= 4200;
      const isDusk = distRef.current >= 1800 && distRef.current < 4200;
      const running = stateRef.current === 'RUN';
      const windMult = running ? 7 : 1;

      // Run dust kicked up behind the companion
      if (running && !prefersReduced) {
        dustTimer += dt;
        if (dustTimer > 0.07) {
          dustTimer = 0;
          spawnDust();
        }
      }
      const dustColor = isNight ? '#8da0c8' : isDusk ? '#d9aa78' : '#d8c8a0';
      for (let i = dust.length - 1; i >= 0; i--) {
        const d = dust[i];
        d.life += dt;
        if (d.life >= d.maxLife) {
          dust.splice(i, 1);
          continue;
        }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vx *= 1 - 2 * dt;
        ctx.globalAlpha = 0.7 * (1 - d.life / d.maxLife);
        ctx.fillStyle = dustColor;
        sq(d.x, d.y, d.size);
      }
      ctx.globalAlpha = 1;

      for (const lf of leaves) {
        if (!prefersReduced) {
          lf.x += lf.vx * windMult * dt;
          lf.y += (lf.vy + Math.sin(time * 1.6 + lf.phase) * 0.01) * dt;
          lf.rot += lf.vrot * dt;
          if (lf.x < -0.05) lf.x = 1.05;
          if (lf.y > 1.05) {
            lf.y = -0.05;
            lf.x = Math.random();
          }
        }

        const px = lf.x * w;
        const py = lf.y * h;

        if (isNight) {
          const glow = 0.3 + 0.7 * Math.max(0, Math.sin(time * 3.2 + lf.phase));
          ctx.globalAlpha = lf.alpha * glow;
          ctx.fillStyle = '#c8f7d8';
          sq(px, py, 1);
        } else {
          ctx.globalAlpha = lf.alpha;
          ctx.fillStyle = isDusk ? '#e0a030' : '#5fbf4a';
          // tiny pixel leaf: 2x1 or 1x2 depending on spin, long streak when running
          if (running) sq(px, py, 3, 1);
          else if (Math.sin(lf.rot) > 0) sq(px, py, 2, 1);
          else sq(px, py, 1, 2);
        }
      }
      ctx.globalAlpha = 1;

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          bursts.splice(i, 1);
          continue;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vy += 170 * dt;
        ctx.globalAlpha = 1 - b.life / b.maxLife;
        ctx.fillStyle = b.color;
        sq(b.x, b.y, b.size);
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const liveTier =
    encounter && encounter.valid
      ? getDepthTier(Math.round(displayDist / 10), true)
      : encounter?.tier;

  const entrance = getTypeEntrance(encounter?.pokemon?.types[0]);

  const { S, w: vw, h: vh } = view;
  const tileW = NATIVE_W * S;
  const feetBottom = (NATIVE_H - FEET_Y) * S;
  const maxSpriteH = Math.round(vh * 0.34);
  const companionK = Math.max(2, S - 1);
  const wildK = Math.max(2, S);
  const nearMask = `linear-gradient(to bottom, transparent ${NEAR_HIDE_TOP * 100}%, #000 ${NEAR_HIDE_TOP * 100}%)`;
  const flash =
    Boolean(encounter?.valid) && (encounter?.rarity ?? 0) >= FLASH_MIN_RARITY;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-slate-950"
      style={{ imageRendering: 'pixelated' }}
    >
      {/* Parallax pixel world (back to front) */}
      <LayerStrip
        name="far"
        x={farX}
        S={S}
        tileW={tileW}
        duskOpacity={duskOpacity}
        nightOpacity={nightOpacity}
        sky={sky}
        fillHeight
      />
      <LayerStrip
        name="mid"
        x={midX}
        S={S}
        tileW={tileW}
        duskOpacity={duskOpacity}
        nightOpacity={nightOpacity}
        sky={sky}
      />
      <LayerStrip
        name="ground"
        x={groundX}
        S={S}
        tileW={tileW}
        duskOpacity={duskOpacity}
        nightOpacity={nightOpacity}
        sky={sky}
      />

      {/* Ambient distant wild Pokémon (sky Butterfree) */}
      {!isPartyMode && (
        <motion.div
          animate={
            reduced
              ? undefined
              : {
                  x: [vw * 1.05, -vw * 0.15],
                  y: [vh * 0.2, vh * 0.14, vh * 0.22, vh * 0.17],
                }
          }
          transition={{
            x: { duration: 32, repeat: Infinity, ease: 'linear' },
            y: { duration: 8, repeat: Infinity, ease: 'easeInOut' },
          }}
          className="absolute top-0 left-0 opacity-90"
        >
          <PixelSprite
            key="ambient-12"
            id={12}
            name="Butterfree"
            k={2}
            maxH={Math.round(vh * 0.14)}
            style={{ filter: spriteFilter }}
          />
        </motion.div>
      )}

      {/* Companion fixed at ~30% from left, feet on the trail */}
      {!isPartyMode && (
        <div
          className="absolute left-[26%] -translate-x-1/2 sm:left-[30%]"
          style={{ bottom: feetBottom }}
        >
          <div className="relative flex flex-col items-center">
            <motion.div
              variants={SHADOW_VARIANTS}
              animate={reduced ? 'IDLE' : effectiveCompanionState}
              className="absolute rounded-full bg-black"
              style={{ width: 26 * S, height: 4 * S, bottom: -2 * S }}
            />
            <motion.div
              key={companion.id}
              variants={COMPANION_VARIANTS}
              animate={reduced ? 'IDLE' : effectiveCompanionState}
              className="relative z-10 origin-bottom"
            >
              <PixelSprite
                key={`companion-${companion.id}`}
                id={companion.id}
                name={companion.name}
                k={companionK}
                maxH={maxSpriteH}
                flip
                style={{ filter: spriteFilter }}
              />
            </motion.div>
          </div>
        </div>
      )}

      {/* Wild encounter ahead on the trail. On "Continue" it slides off-screen
          left, the direction the world scrolls, so it stays grounded. */}
      <AnimatePresence>
        {encounter && encounter.valid && encounter.pokemon && (
          <motion.div
            key={`world-enc-${encounter.pokemon.id}-${encounter.promptId}`}
            style={{ bottom: feetBottom }}
            exit={
              reduced
                ? { opacity: 0 }
                : {
                    x: -300,
                    opacity: 0,
                    transition: { duration: 0.9, ease: [0.5, 0, 0.9, 0.6] },
                  }
            }
            className="absolute right-[12%] flex flex-col items-center sm:right-[22%]"
          >
            {liveTier && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18, type: 'spring', stiffness: 240, damping: 18 }}
                className="mb-3"
              >
                <PxBox className="flex flex-col items-center !px-3.5 !py-2 text-center">
                  <div className="flex items-center gap-2">
                    <TierBadge tierId={liveTier.id} size={2} />
                    <span className="px-label text-[var(--bone-dim)]">
                      {liveTier.label}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-lg font-bold text-[var(--bone)]">
                    {encounter.pokemon.name}
                    {landed && encounter.rarity >= 90 && (
                      <Sparkles className="h-4 w-4 text-[var(--ball-yellow)]" />
                    )}
                  </div>
                  <div className="px-label text-sm font-bold text-[var(--ball-yellow)]">
                    +{displayDist.toLocaleString()}M
                  </div>
                  <div className="text-xs text-[var(--bone-dim)]">
                    Only {getCrowdPercent(encounter.rarity)} of trainers
                  </div>
                </PxBox>
              </motion.div>
            )}

            <div className="relative flex flex-col items-center">
              <motion.div
                initial={{ scaleX: 0.4, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 0.42 }}
                transition={{ duration: 0.45 }}
                className="absolute rounded-full bg-black"
                style={{ width: 34 * S, height: 5 * S, bottom: -2 * S }}
              />
              <motion.div
                initial={reduced ? { opacity: 0 } : entrance.initial}
                animate={reduced ? { opacity: 1 } : entrance.animate}
                transition={entrance.transition}
                className="relative z-10"
              >
                <PixelSprite
                  key={`wild-${encounter.pokemon.id}-${encounter.promptId}`}
                  id={encounter.pokemon.id}
                  name={encounter.pokemon.name}
                  k={wildK}
                  maxH={maxSpriteH}
                  style={{ filter: spriteFilter }}
                />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Foreground grass sits IN FRONT of the characters for depth */}
      <LayerStrip
        name="near"
        x={nearX}
        S={S}
        tileW={tileW}
        duskOpacity={duskOpacity}
        nightOpacity={nightOpacity}
        sky={sky}
        mask={nearMask}
      />

      {/* Pixel atmosphere canvas: leaves, fireflies, run dust, encounter bursts */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Quick screen flash when a rare Pokémon appears */}
      {flash && encounter && (
        <motion.div
          key={`flash-${encounter.promptId}`}
          initial={{ opacity: reduced ? 0 : 0.5 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-0 bg-white"
        />
      )}

      {/* Edge gradient for HUD text readability */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(2,6,23,0.22) 0%, rgba(2,6,23,0) 16%, rgba(2,6,23,0) 74%, rgba(2,6,23,0.55) 100%)',
        }}
      />
    </div>
  );
}
