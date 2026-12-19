'use client';

import React, { useEffect, useRef } from 'react';

export interface WorldBurst {
  id: number;
  type: string; // primary pokemon type, e.g. 'fire', 'electric', 'ghost', 'flying', 'water', 'grass'
}

interface RouteWorldCanvasProps {
  distanceMeters: number;
  isTraveling: boolean; // true while actively walking/advancing
  burst: WorldBurst | null;
}

interface Cloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  opacity: number;
}

interface Mote {
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  life: number;
  maxLife: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function lerpColor(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): string {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

const TYPE_PARTICLE_COLORS: Record<string, string[]> = {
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
  bug: ['#a3e635', '#bef264', '#4ade80'],
};

export function RouteWorldCanvas({
  distanceMeters,
  isTraveling,
  burst,
}: RouteWorldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetDistRef = useRef(distanceMeters);
  const travelingRef = useRef(isTraveling);
  const lastBurstIdRef = useRef(0);
  const pendingBurstRef = useRef<WorldBurst | null>(null);

  useEffect(() => {
    targetDistRef.current = distanceMeters;
  }, [distanceMeters]);

  useEffect(() => {
    travelingRef.current = isTraveling;
  }, [isTraveling]);

  useEffect(() => {
    if (burst && burst.id !== lastBurstIdRef.current) {
      lastBurstIdRef.current = burst.id;
      pendingBurstRef.current = burst;
    }
  }, [burst]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let time = 0;
    let last = 0;
    let scrollX = 0;
    let visualDist = 0;
    let speedBoost = 0;
    let rafId = 0;

    const clouds: Cloud[] = Array.from({ length: 7 }, (_, i) => ({
      x: i / 7 + Math.random() * 0.1,
      y: 0.08 + Math.random() * 0.22,
      scale: 0.7 + Math.random() * 0.7,
      speed: 0.004 + Math.random() * 0.006,
      opacity: 0.45 + Math.random() * 0.35,
    }));

    const stars = Array.from({ length: 55 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.55,
      r: 0.8 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    }));

    const motes: Mote[] = Array.from({ length: 36 }, () => ({
      x: Math.random(),
      y: 0.3 + Math.random() * 0.65,
      size: 1.5 + Math.random() * 2.5,
      vx: -0.012 - Math.random() * 0.02,
      vy: -0.008 + Math.random() * 0.016,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.3 + Math.random() * 0.5,
    }));

    const burstParticles: BurstParticle[] = [];

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resize);
    resize();

    function spawnBurst(type: string) {
      const palette = TYPE_PARTICLE_COLORS[type] || ['#a3e635', '#4ade80', '#fde047'];
      const originX = w * 0.5;
      const originY = h * 0.46;
      for (let i = 0; i < 34; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 70 + Math.random() * 220;
        burstParticles.push({
          x: originX + (Math.random() - 0.5) * 40,
          y: originY + (Math.random() - 0.5) * 40,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          size: 2.5 + Math.random() * 4,
          alpha: 1,
          color: palette[i % palette.length],
          life: 0,
          maxLife: 0.7 + Math.random() * 0.55,
        });
      }
      speedBoost = 1;
    }

    function drawCloud(cx: number, cy: number, scale: number, alpha: number, tint: string) {
      if (!ctx) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.fillStyle = tint;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.arc(24, -8, 22, 0, Math.PI * 2);
      ctx.arc(48, 0, 20, 0, Math.PI * 2);
      ctx.arc(-22, 4, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawMountainLayer(
      offset: number,
      baseY: number,
      amp: number,
      freq: number,
      color: string
    ) {
      if (!ctx) return;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w + 24; x += 24) {
        const worldX = x + offset;
        const peak =
          Math.sin(worldX * freq) * amp +
          Math.sin(worldX * freq * 2.3 + 1.4) * (amp * 0.45);
        ctx.lineTo(x, baseY - Math.abs(peak));
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }

    function drawRouteTree(tx: number, ty: number, scale: number, canopy: string, shadow: string) {
      if (!ctx) return;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(scale, scale);
      // Trunk
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(-6, -24, 12, 26);
      // Shadowed canopy
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.arc(0, -34, 24, 0, Math.PI * 2);
      ctx.arc(-16, -26, 17, 0, Math.PI * 2);
      ctx.arc(16, -26, 17, 0, Math.PI * 2);
      ctx.fill();
      // Lit upper canopy
      ctx.fillStyle = canopy;
      ctx.beginPath();
      ctx.arc(-2, -39, 20, 0, Math.PI * 2);
      ctx.arc(-15, -31, 14, 0, Math.PI * 2);
      ctx.arc(14, -31, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function frame(now: number) {
      if (!ctx) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      if (!reduced) time += dt;

      if (pendingBurstRef.current) {
        spawnBurst(pendingBurstRef.current.type);
        pendingBurstRef.current = null;
      }

      visualDist += (targetDistRef.current - visualDist) * (reduced ? 1 : 0.05);
      speedBoost = Math.max(0, speedBoost - dt * 1.15);

      const baseSpeed = travelingRef.current ? 46 : 14;
      const currentSpeed = reduced ? 0 : baseSpeed + speedBoost * 260;
      scrollX += currentSpeed * dt;

      // Biome interpolation: 0 = Morning (0m), 0.5 = Golden Dusk (2500m), 1 = Starlit Summit (5000m+)
      const biomeT = Math.min(1, visualDist / 5000);
      const duskT = Math.min(1, biomeT * 2);
      const nightT = Math.max(0, (biomeT - 0.45) / 0.55);

      // 1. Sky gradient
      const skyTop =
        biomeT < 0.5
          ? lerpColor([42, 157, 224], [79, 44, 118], duskT)
          : lerpColor([79, 44, 118], [11, 16, 42], nightT);
      const skyMid =
        biomeT < 0.5
          ? lerpColor([135, 206, 235], [229, 107, 111], duskT)
          : lerpColor([229, 107, 111], [30, 27, 75], nightT);
      const skyBot =
        biomeT < 0.5
          ? lerpColor([224, 242, 254], [251, 191, 116], duskT)
          : lerpColor([251, 191, 116], [49, 46, 129], nightT);

      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
      skyGrad.addColorStop(0, skyTop);
      skyGrad.addColorStop(0.62, skyMid);
      skyGrad.addColorStop(1, skyBot);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Stars at dusk/night
      if (nightT > 0.05) {
        for (const st of stars) {
          const twinkle = 0.5 + 0.5 * Math.sin(time * 2.2 + st.phase);
          ctx.fillStyle = `rgba(255, 255, 255, ${nightT * twinkle * 0.85})`;
          ctx.beginPath();
          ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Sun / Moon
      const celestialY = lerp(h * 0.16, h * 0.42, duskT);
      if (nightT < 0.85) {
        const sunGrad = ctx.createRadialGradient(
          w * 0.78,
          celestialY,
          8,
          w * 0.78,
          celestialY,
          110
        );
        sunGrad.addColorStop(0, `rgba(254, 249, 195, ${0.95 * (1 - nightT)})`);
        sunGrad.addColorStop(0.3, `rgba(253, 224, 71, ${0.35 * (1 - nightT)})`);
        sunGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(w * 0.78, celestialY, 110, 0, Math.PI * 2);
        ctx.fill();
      }
      if (nightT > 0.15) {
        ctx.fillStyle = `rgba(241, 245, 249, ${nightT * 0.92})`;
        ctx.beginPath();
        ctx.arc(w * 0.8, h * 0.16, 24, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Drifting Clouds & Distant Mountains (0.08x parallax)
      const cloudTint =
        biomeT < 0.5
          ? lerpColor([255, 255, 255], [254, 215, 170], duskT)
          : lerpColor([254, 215, 170], [99, 102, 241], nightT);

      for (const cl of clouds) {
        if (!reduced) {
          cl.x -= cl.speed * dt;
          if (cl.x < -0.18) cl.x = 1.15;
        }
        drawCloud(cl.x * w, cl.y * h, cl.scale, cl.opacity * (1 - nightT * 0.5), cloudTint);
      }

      const farMtnColor =
        biomeT < 0.5
          ? lerpColor([104, 159, 189], [109, 68, 128], duskT)
          : lerpColor([109, 68, 128], [26, 30, 68], nightT);
      drawMountainLayer(scrollX * 0.08, h * 0.66, 85, 0.0045, farMtnColor);

      const midMtnColor =
        biomeT < 0.5
          ? lerpColor([67, 138, 120], [74, 52, 99], duskT)
          : lerpColor([74, 52, 99], [19, 28, 56], nightT);
      drawMountainLayer(scrollX * 0.16 + 400, h * 0.72, 62, 0.0065, midMtnColor);

      // 3. Midground Rolling Hills & Route Trees (0.28x parallax)
      const hillColor =
        biomeT < 0.5
          ? lerpColor([74, 178, 94], [62, 114, 78], duskT)
          : lerpColor([62, 114, 78], [20, 56, 58], nightT);

      ctx.fillStyle = hillColor;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w + 20; x += 20) {
        const wy = Math.sin((x + scrollX * 0.28) * 0.005) * 18;
        ctx.lineTo(x, h * 0.75 + wy);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      const canopyLit =
        biomeT < 0.5
          ? lerpColor([74, 200, 96], [101, 148, 72], duskT)
          : lerpColor([101, 148, 72], [28, 84, 76], nightT);
      const canopyShadow =
        biomeT < 0.5
          ? lerpColor([38, 138, 70], [48, 88, 56], duskT)
          : lerpColor([48, 88, 56], [14, 48, 52], nightT);

      const treeSpacing = 260;
      const treeOffset = (scrollX * 0.36) % treeSpacing;
      for (let x = -treeOffset - 80; x < w + 120; x += treeSpacing) {
        const wy = Math.sin((x + scrollX * 0.28) * 0.005) * 16;
        drawRouteTree(x, h * 0.76 + wy, 1.05, canopyLit, canopyShadow);
      }

      // 4. Winding Route Dirt Path (0.65x parallax)
      const pathTop = h * 0.78;
      const pathGrad = ctx.createLinearGradient(0, pathTop, 0, h);
      pathGrad.addColorStop(
        0,
        biomeT < 0.5
          ? lerpColor([226, 194, 135], [168, 128, 94], duskT)
          : lerpColor([168, 128, 94], [64, 62, 82], nightT)
      );
      pathGrad.addColorStop(
        1,
        biomeT < 0.5
          ? lerpColor([188, 152, 98], [122, 90, 68], duskT)
          : lerpColor([122, 90, 68], [34, 34, 48], nightT)
      );
      ctx.fillStyle = pathGrad;
      ctx.fillRect(0, pathTop, w, h - pathTop);

      // Pebbles & Route Stones
      const stoneSpacing = 140;
      const stoneOffset = (scrollX * 0.65) % stoneSpacing;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      for (let x = -stoneOffset; x < w + 80; x += stoneSpacing) {
        ctx.beginPath();
        ctx.ellipse(x + 25, pathTop + 26, 10, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x + 85, pathTop + 44, 6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Foreground Swaying Tall Grass (1.0x parallax)
      const grassBase = h;
      const grassColor =
        biomeT < 0.5
          ? lerpColor([34, 152, 68], [42, 104, 64], duskT)
          : lerpColor([42, 104, 64], [14, 52, 54], nightT);
      ctx.fillStyle = grassColor;
      const bladeSpacing = 18;
      const grassOffset = (scrollX * 1.0) % bladeSpacing;
      for (let x = -grassOffset - 18; x < w + 24; x += bladeSpacing) {
        const sway = reduced ? 0 : Math.sin(time * 2.4 + x * 0.04) * 6;
        const bladeH = 26 + ((Math.abs(Math.sin(x * 0.13)) * 18) | 0);
        ctx.beginPath();
        ctx.moveTo(x - 6, grassBase);
        ctx.quadraticCurveTo(x + sway * 0.5, grassBase - bladeH * 0.6, x + sway, grassBase - bladeH);
        ctx.quadraticCurveTo(x + 5 + sway * 0.5, grassBase - bladeH * 0.5, x + 7, grassBase);
        ctx.fill();
      }

      // Atmospheric motes (pollen/leaves in day, fireflies at dusk/night)
      for (const m of motes) {
        if (!reduced) {
          m.x += (m.vx - speedBoost * 0.35) * dt;
          m.y += (m.vy + Math.sin(time * 1.5 + m.phase) * 0.008) * dt;
          if (m.x < -0.05) m.x = 1.05;
          if (m.y < 0.15 || m.y > 0.95) m.y = 0.3 + Math.random() * 0.55;
        }
        const glow = 0.6 + 0.4 * Math.sin(time * 3 + m.phase);
        ctx.fillStyle =
          nightT > 0.3
            ? `rgba(190, 242, 100, ${m.alpha * glow})`
            : `rgba(254, 240, 138, ${m.alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Type-themed encounter burst particles
      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const bp = burstParticles[i];
        bp.life += dt;
        if (bp.life >= bp.maxLife) {
          burstParticles.splice(i, 1);
          continue;
        }
        bp.x += bp.vx * dt;
        bp.y += bp.vy * dt;
        bp.vy += 180 * dt; // gravity
        const a = 1 - bp.life / bp.maxLife;
        ctx.globalAlpha = a;
        ctx.fillStyle = bp.color;
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, bp.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Subtle bottom ground vignette for UI readability
      const groundVignette = ctx.createLinearGradient(0, h * 0.74, 0, h);
      groundVignette.addColorStop(0, 'rgba(2, 6, 23, 0)');
      groundVignette.addColorStop(1, 'rgba(2, 6, 23, 0.55)');
      ctx.fillStyle = groundVignette;
      ctx.fillRect(0, h * 0.74, w, h * 0.26);

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full"
    />
  );
}
