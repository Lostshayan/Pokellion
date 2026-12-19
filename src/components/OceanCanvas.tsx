'use client';

import React, { useEffect, useRef } from 'react';

interface OceanCanvasProps {
  targetDepth: number;
  diveTrigger: number; // increment whenever a valid catch plunges
}

interface Particle {
  x: number;
  y: number;
  r: number;
  speedY: number;
  drift: number;
  phase: number;
  alpha: number;
  layer: number; // 0 = far, 1 = mid, 2 = near
  hue: string;
}

interface Streak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

export function OceanCanvas({ targetDepth, diveTrigger }: OceanCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetDepthRef = useRef(targetDepth);
  const boostRef = useRef(0);

  useEffect(() => {
    targetDepthRef.current = targetDepth;
  }, [targetDepth]);

  useEffect(() => {
    if (diveTrigger > 0) {
      boostRef.current = 1;
    }
  }, [diveTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let visualDepth = 0;
    let time = 0;
    let last = 0;
    let rafId = 0;

    const particles: Particle[] = Array.from({ length: 65 }, () => {
      const layer = Math.floor(Math.random() * 3);
      return {
        x: Math.random(),
        y: Math.random(),
        r: layer === 0 ? 1.2 + Math.random() : layer === 1 ? 2.2 + Math.random() * 1.5 : 3.5 + Math.random() * 2.5,
        speedY: 0.015 + layer * 0.02 + Math.random() * 0.015,
        drift: 0.4 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.12 + layer * 0.12 + Math.random() * 0.15,
        layer,
        hue: Math.random() < 0.2 ? '232, 121, 249' : '56, 189, 248',
      };
    });

    const streaks: Streak[] = Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 28 + Math.random() * 65,
      speed: 1.4 + Math.random() * 1.6,
      alpha: 0.15 + Math.random() * 0.3,
    }));

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resize);
    resize();

    function frame(now: number) {
      if (!ctx) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      if (!reduced) time += dt;

      visualDepth += (targetDepthRef.current - visualDepth) * (reduced ? 1 : 0.045);
      boostRef.current = Math.max(0, boostRef.current - dt * 0.95);
      const boost = reduced ? 0 : boostRef.current;

      const deepFrac = Math.min(1, visualDepth / 6000);

      // Rich deep-ocean gradient that shifts smoothly with depth
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      const topR = Math.round(10 - deepFrac * 8);
      const topG = Math.round(58 - deepFrac * 46);
      const topB = Math.round(102 - deepFrac * 72);
      const botR = Math.round(3 - deepFrac * 2);
      const botG = Math.round(16 - deepFrac * 13);
      const botB = Math.round(38 - deepFrac * 26);

      grad.addColorStop(0, `rgb(${topR}, ${topG}, ${topB})`);
      grad.addColorStop(0.55, `rgb(${Math.round((topR + botR) / 2)}, ${Math.round((topG + botG) / 2)}, ${Math.round((topB + botB) / 2)})`);
      grad.addColorStop(1, `rgb(${botR}, ${botG}, ${botB})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Volumetric swaying light rays from above (fade out in deep abyss)
      const rayOpacity = Math.max(0, 0.075 * (1 - deepFrac * 1.15));
      if (rayOpacity > 0.004) {
        for (let i = 0; i < 5; i++) {
          const sway = reduced ? 0 : Math.sin(time * 0.35 + i * 1.3) * 45;
          const xTop = width * (0.12 + i * 0.19) + sway;
          const xBot = xTop + 140 + i * 20;
          const rayGrad = ctx.createLinearGradient(xTop, 0, xBot, height * 0.85);
          rayGrad.addColorStop(0, `rgba(125, 211, 252, ${rayOpacity})`);
          rayGrad.addColorStop(1, 'rgba(125, 211, 252, 0)');
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(xTop - 35, 0);
          ctx.lineTo(xTop + 55, 0);
          ctx.lineTo(xBot + 110, height * 0.9);
          ctx.lineTo(xBot - 70, height * 0.9);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Parallax bubbles & bioluminescent plankton
      for (const p of particles) {
        if (!reduced) {
          const plungeMult = 1 + boost * (4 + p.layer * 2.5);
          p.y -= p.speedY * plungeMult * dt;
          if (p.y < -0.05) {
            p.y = 1.05;
            p.x = Math.random();
          }
        }
        const px =
          p.x * width +
          (reduced ? 0 : Math.sin(time * p.drift + p.phase) * (8 + p.layer * 5));
        const py = p.y * height;

        // Soft glow for bioluminescent particles in deeper water
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.hue}, ${p.alpha + deepFrac * 0.12})`;
        ctx.fill();

        if (p.layer === 2) {
          ctx.beginPath();
          ctx.arc(px - p.r * 0.28, py - p.r * 0.28, p.r * 0.28, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha * 0.9})`;
          ctx.fill();
        }
      }

      // High-speed plunge streaks when diving!
      if (boost > 0.02) {
        ctx.lineCap = 'round';
        for (const s of streaks) {
          s.y -= s.speed * boost * dt * 1.4;
          if (s.y < -0.2) {
            s.y = 1.15;
            s.x = Math.random();
          }
          const sx = s.x * width;
          const sy = s.y * height;
          ctx.strokeStyle = `rgba(103, 232, 249, ${s.alpha * boost})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, sy + s.len * boost);
          ctx.stroke();
        }
      }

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
