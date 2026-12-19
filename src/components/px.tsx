"use client";

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";

/* ---------- Basic pieces ---------- */

export function PxBox({ well, className = "", ...rest }: HTMLAttributes<HTMLDivElement> & { well?: boolean }) {
  return <div className={`px-box ${well ? "px-box--well" : ""} ${className}`} {...rest} />;
}

export function PxButton({
  go,
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { go?: boolean }) {
  return <button type="button" className={`px-btn ${go ? "px-btn--go" : ""} ${className}`} {...rest} />;
}

/** Timer / progress as 10 hard segments. value is 0..1. */
export function PxMeter({ value, segments = 10, label }: { value: number; segments?: number; label: string }) {
  const v = Math.max(0, Math.min(1, value));
  const on = Math.ceil(v * segments);
  const level = v > 0.5 ? "high" : v > 0.25 ? "mid" : "low";
  return (
    <div className="px-meter" data-level={level} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={1} aria-valuenow={Number(v.toFixed(2))}>
      {Array.from({ length: segments }, (_, i) => (
        <span key={i} className="px-seg" data-on={i < on} />
      ))}
    </div>
  );
}

/* ---------- Mode tabs ---------- */

export function PxTabs<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { id: T; label: string }[];
}) {
  return (
    <div role="tablist" className="flex flex-wrap gap-1">
      {items.map((it) => (
        <button key={it.id} role="tab" type="button" className="px-tab" aria-selected={value === it.id} onClick={() => onChange(it.id)}>
          {it.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Dialogue box with typewriter ---------- */

export function DialogueBox({
  text,
  speed = 22,
  onDone,
  onAdvance,
  children,
  className = "",
}: {
  text: string;
  speed?: number;
  onDone?: () => void;
  /** If set, clicking a finished box calls this and a blinking arrow shows. */
  onAdvance?: () => void;
  children?: ReactNode;
  className?: string;
}) {
  const [n, setN] = useState(0);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      queueMicrotask(() => setN(text.length));
      return;
    }
    queueMicrotask(() => setN(0));
    const id = setInterval(() => {
      setN((v) => {
        if (v + 1 >= text.length) clearInterval(id);
        return Math.min(v + 1, text.length);
      });
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);

  const done = n >= text.length;
  useEffect(() => {
    if (done) doneRef.current?.();
  }, [done, text]);

  return (
    <div
      className={`px-box px-dialog ${className}`}
      onClick={() => (done ? onAdvance?.() : setN(text.length))}
    >
      {/* Full text is reserved invisibly so the box never reflows while typing. */}
      <p className="px-dialog-text">
        <span className="px-ghost" aria-hidden>{text}</span>
        <span className="px-typed" aria-hidden>{text.slice(0, n)}</span>
        <span className="px-sr" role="status">{text}</span>
      </p>
      {done && children}
      {done && onAdvance && <span className="px-more" aria-hidden />}
    </div>
  );
}

/* ---------- Ball icons (pixel art, 12x11 grid) ---------- */

const BALL_GRID = [
  "...kkkkkk...",
  "..khhttttk..",
  ".khtttttttk.",
  "kttttttttttk",
  "gggggggggggg",
  "kbbbkwwkbbbk",
  "kbbbkkkkbbbk",
  "kbbbbbbbbbbk",
  ".kbbbbbbbbk.",
  "..kbbbbbbk..",
  "...kkkkkk...",
];

export type BallId = "poke" | "great" | "ultra" | "luxury" | "master";

const BALLS: Record<BallId, { name: string; top: string; hi: string; band: string }> = {
  poke:   { name: "Poké Ball",   top: "#c92d35", hi: "#ee7a7f", band: "#0c1230" },
  great:  { name: "Great Ball",  top: "#3a78d1", hi: "#86b2ee", band: "#0c1230" },
  ultra:  { name: "Ultra Ball",  top: "#f2c53d", hi: "#fbe58f", band: "#0c1230" },
  luxury: { name: "Luxury Ball", top: "#2b2b36", hi: "#5a5a6c", band: "#d9a93a" },
  master: { name: "Master Ball", top: "#8c4fc9", hi: "#bc8be6", band: "#0c1230" },
};

/** Works with the current ocean tier ids, so you can use it before renaming rarity.ts. */
export const TIER_BALL: Record<string, BallId> = {
  surface: "poke",
  twilight: "great",
  midnight: "ultra",
  abyssal: "luxury",
  krillion: "master",
};

export const BALL_NAME = (id: BallId) => BALLS[id].name;
export const BALL_COLOR = (id: BallId) => BALLS[id].top;

export function BallIcon({ ball, size = 3, title }: { ball: BallId; size?: number; title?: string }) {
  const b = BALLS[ball];
  const color: Record<string, string> = { k: "#0c1230", t: b.top, h: b.hi, b: "#e9eef6", w: "#e9eef6", g: b.band };
  return (
    <svg
      width={12 * size}
      height={11 * size}
      viewBox="0 0 12 11"
      shapeRendering="crispEdges"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      style={{ imageRendering: "pixelated", display: "inline-block" }}
    >
      {BALL_GRID.flatMap((row, y) =>
        [...row].map((c, x) => (c === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={color[c]} />)),
      )}
    </svg>
  );
}

export function TierBadge({ tierId, size = 3 }: { tierId: string; size?: number }) {
  const ball = TIER_BALL[tierId] ?? "poke";
  return <BallIcon ball={ball} size={size} title={BALLS[ball].name} />;
}

/* ---------- Wordmark ---------- */

export function PxWordmark({ size = 32 }: { size?: number }) {
  return (
    <span className="px-wordmark" style={{ fontSize: size }}>
      <BallIcon ball="poke" size={Math.round(size / 8)} />
      PokéKrillion
    </span>
  );
}
