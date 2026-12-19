'use client';

import React, { useEffect, useRef } from 'react';

interface PixelOceanCanvasProps {
  targetDepth: number;
  mode: 'daily' | 'endless' | 'party';
}

export function PixelOceanCanvas({ targetDepth, mode }: PixelOceanCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetDepthRef = useRef(targetDepth);
  const modeRef = useRef(mode);

  useEffect(() => {
    targetDepthRef.current = targetDepth;
  }, [targetDepth]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const c = canvas.getContext('2d');
    if (!c) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let last = 0;
    let sceneTime = 0;
    let visualDepth = 0;
    let surfaceY = 0;
    let rafId = 0;

    const bubbles = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: Math.random() * 0.016 + 0.005,
      r: Math.random() < 0.7 ? 1 : 2,
    }));

    const fish = Array.from({ length: 25 }, () => ({
      x: Math.random(),
      y: Math.random() * 1500,
      s: Math.random() * 0.014 + 0.009,
      size: Math.floor(Math.random() * 3) + 2,
      dir: Math.random() < 0.5 ? -1 : 1,
    }));

    function resize() {
      if (!canvas || !c) return;
      w = Math.ceil(window.innerWidth / 3);
      h = Math.ceil(window.innerHeight / 3);
      canvas.width = w;
      canvas.height = h;
      c.imageSmoothingEnabled = false;
      if (!surfaceY) surfaceY = h * 0.35;
    }

    window.addEventListener('resize', resize);
    resize();

    function rect(x: number, y: number, width: number, height: number, color: string) {
      if (!c) return;
      c.fillStyle = color;
      c.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
    }

    function cloud(x: number, y: number, s: number) {
      if (!c) return;
      c.save();
      c.translate(Math.round(x), Math.round(y));
      c.scale(s, s);
      c.fillStyle = '#e9f2f0';
      const blocks: Array<[number, number, number, number]> = [
        [0, 12, 70, 6],
        [7, 7, 54, 7],
        [18, 0, 21, 10],
        [13, 4, 36, 10],
        [34, 5, 17, 9],
        [48, 10, 16, 7],
      ];
      blocks.forEach((b) => c.fillRect(...b));
      c.fillStyle = '#d0e0e5';
      c.fillRect(0, 15, 52, 3);
      c.restore();
    }

    function boat(x: number, y: number, t: number) {
      if (!c) return;
      c.save();
      c.translate(
        Math.round(x),
        Math.round(y + (reduced ? 0 : Math.sin(t * 0.001) * 1.3))
      );
      c.fillStyle = '#082b3b';
      const hull: Array<[number, number, number, number]> = [
        [0, 0, 40, 3],
        [2, 3, 35, 3],
        [6, 6, 27, 2],
        [14, -9, 16, 10],
        [16, -11, 18, 2],
        [18, -25, 2, 17],
        [35, -3, 9, 3],
      ];
      hull.forEach((b) => c.fillRect(...b));
      c.fillStyle = '#b9ddea';
      c.fillRect(17, -7, 3, 5);
      c.fillRect(23, -7, 3, 5);
      c.fillStyle = '#fa4e89';
      c.fillRect(10, -25, 8, 5);
      c.fillRect(8, -23, 3, 2);
      c.restore();
    }

    function fishSprite(x: number, y: number, s: number, dir: number, color: string) {
      if (!c) return;
      c.save();
      c.translate(Math.round(x), Math.round(y));
      c.scale(dir, 1);
      rect(-s, -s / 2, s * 3, s, color);
      rect(0, -s, s, s * 2, color);
      rect(-s * 2, -s, s / 2, s * 2, color);
      rect(-s * 1.5, -s / 2, s, s, color);
      c.restore();
    }

    function jelly(x: number, y: number, t: number, color: string) {
      if (!c) return;
      c.save();
      c.translate(Math.round(x), Math.round(y));
      rect(-5, -3, 10, 3, color);
      rect(-7, 0, 14, 5, color);
      rect(-4, -5, 8, 2, color);
      for (let j = -5; j <= 5; j += 3) {
        const bend = reduced ? 0 : Math.sin(t * 0.002 + j) * 2;
        rect(j, 5, 1, 6, color);
        rect(j + bend, 11, 1, 5, color);
      }
      c.restore();
    }

    function pixelKrill(x: number, y: number, t: number) {
      if (!c) return;
      c.save();
      c.translate(Math.round(x), Math.round(y));
      // Cute pixel-art krill / coral diver
      rect(-6, -2, 10, 4, '#fb7185');
      rect(-4, -4, 6, 2, '#fda4af');
      rect(-8, -1, 2, 3, '#f43f5e');
      rect(4, -1, 2, 2, '#0f172a'); // eye
      // antennae
      const bob = reduced ? 0 : Math.sin(t * 0.004) * 1;
      rect(5, -3 + bob, 3, 1, '#fda4af');
      rect(5, 1 - bob, 3, 1, '#fda4af');
      c.restore();
    }

    function frame(t: number) {
      if (!c) return;
      const dt = Math.min(40, t - last || 16);
      last = t;
      if (!reduced) sceneTime += dt;

      const desiredDepth = targetDepthRef.current;
      visualDepth += (desiredDepth - visualDepth) * (reduced ? 1 : 0.035);
      if (Math.abs(desiredDepth - visualDepth) < 0.05) {
        visualDepth = desiredDepth;
      }

      const desiredSurface =
        modeRef.current === 'party'
          ? h * 0.25
          : h * 0.26 - Math.min(visualDepth, 20000) * 0.35;
      surfaceY += (desiredSurface - surfaceY) * (reduced ? 1 : 0.045);

      const deep = Math.min(1, visualDepth / 3500);
      c.clearRect(0, 0, w, h);

      // Ocean gradient
      const ocean = c.createLinearGradient(0, 0, 0, h);
      ocean.addColorStop(
        0,
        `rgb(${Math.round(10 - deep * 7)},${Math.round(69 - deep * 52)},${Math.round(105 - deep * 72)})`
      );
      ocean.addColorStop(
        1,
        `rgb(3,${Math.round(31 - deep * 22)},${Math.round(52 - deep * 30)})`
      );
      c.fillStyle = ocean;
      c.fillRect(0, 0, w, h);

      // Sky, sun, clouds, boat & wavy water surface
      if (surfaceY > 0) {
        const sky = c.createLinearGradient(0, 0, 0, Math.max(1, surfaceY));
        sky.addColorStop(0, '#5ea4bc');
        sky.addColorStop(1, '#cbe8ec');
        c.fillStyle = sky;
        c.fillRect(0, 0, w, surfaceY + 2);

        const sy = surfaceY - h * 0.5;
        rect(w * 0.79, sy + 17, 34, 31, '#f2d47c');
        rect(w * 0.79 - 3, sy + 23, 40, 20, '#f2d47c');
        rect(w * 0.79 + 6, sy + 13, 21, 40, '#f2d47c');

        cloud(
          w * 0.09 + (reduced ? 0 : Math.sin(sceneTime * 0.000015) * 5),
          sy + 26,
          1.5
        );
        cloud(w * 0.55, sy + 21, 1);
        cloud(w * 0.39, sy + 67, 1.05);
        cloud(w * 0.88, sy + 75, 1.15);
        boat(w * 0.22, surfaceY - 4, sceneTime);

        c.beginPath();
        c.moveTo(0, surfaceY);
        for (let x = 0; x <= w + 3; x += 3) {
          c.lineTo(
            x,
            surfaceY + (reduced ? 0 : Math.sin(x * 0.05 + sceneTime * 0.0008) * 1.2)
          );
        }
        c.lineTo(w, h);
        c.lineTo(0, h);
        c.closePath();
        c.fillStyle = ocean;
        c.fill();
      }

      // God-rays near surface
      if (surfaceY < h * 0.4 && deep < 0.5) {
        for (let i = 0; i < 4; i++) {
          c.fillStyle = `rgba(96,180,192,${0.025 * (1 - deep)})`;
          c.beginPath();
          c.moveTo(w * (i * 0.25 + 0.1), Math.max(0, surfaceY));
          c.lineTo(w * (i * 0.25 + 0.3), h);
          c.lineTo(w * (i * 0.25 + 0.47), h);
          c.closePath();
          c.fill();
        }
      }

      // Swimming pixel fish
      for (const f of fish) {
        const yy = (((f.y - visualDepth * 0.06) % (h + 80)) + (h + 80)) % (h + 80) - 20;
        if (yy < surfaceY + 24) continue;
        let xx = (f.x * w + (reduced ? 0 : sceneTime * f.s * f.dir)) % (w + 30);
        if (xx < -15) xx += w + 30;
        fishSprite(xx, yy, f.size, f.dir, deep > 0.4 ? '#093042' : '#03283b');
      }

      // Jellyfish in Twilight / Midnight zones
      if (visualDepth > 600 && visualDepth < 4500) {
        for (let j = 0; j < 3; j++) {
          const jy = (h * 0.4 + j * 47 - visualDepth * 0.05 + h * 10) % h;
          jelly(
            w * (j % 2 ? 0.84 : 0.15),
            jy,
            sceneTime + j * 900,
            j === 1 ? '#8e6bb680' : '#59d5d066'
          );
        }
      }

      // Rising pixel bubbles
      for (const b of bubbles) {
        if (!reduced) {
          b.y -= (b.s * dt) / h;
          if (b.y < 0) b.y = 1;
        }
        const by = b.y * h;
        if (by < surfaceY + 3) continue;
        const bx = b.x * w;
        c.fillStyle = '#b2f3f039';
        if (b.r === 1) {
          c.fillRect(bx, by, 1, 1);
        } else {
          c.strokeStyle = '#9fe5f34d';
          c.strokeRect(Math.round(bx), Math.round(by), 1, 1);
        }
      }

      // Depth ruler on right edge
      const rx = w - Math.max(14, (w - 330) / 2);
      c.strokeStyle = '#acd9e84d';
      c.beginPath();
      c.moveTo(rx, Math.max(0, surfaceY));
      c.lineTo(rx, h - 18);
      c.stroke();

      c.font = '4px monospace';
      c.textAlign = 'right';
      for (let i = 0; i < 14; i++) {
        const step = 100;
        const first = Math.max(0, Math.floor(visualDepth / step) - 3);
        const d = (first + i) * step;
        const y = surfaceY + d * 0.35;
        if (y < 0 || y > h - 18) continue;
        c.strokeStyle = '#98ccdd44';
        c.beginPath();
        c.moveTo(rx - (i % 2 ? 2 : 4), y);
        c.lineTo(rx, y);
        c.stroke();
        if (d % 200 === 0) {
          c.fillStyle = '#a1c3d17a';
          c.fillText(`${d}m`, rx - 6, y + 1);
        }
      }

      // Swimming krill diver + bubble trail
      const kx =
        w * 0.14 + (reduced ? 0 : Math.sin(sceneTime * 0.0008) * 8);
      const ky =
        Math.max(surfaceY + 20, h * 0.68) +
        (reduced ? 0 : Math.sin(sceneTime * 0.002) * 3);
      pixelKrill(kx, ky, sceneTime);
      for (let i = 0; i < 5; i++) {
        const by = ky - 8 - ((sceneTime * 0.015 + i * 7) % 35);
        c.strokeStyle = '#9ee4ef88';
        c.strokeRect(
          Math.round(kx + 4 + Math.sin(i + sceneTime * 0.002) * 3),
          Math.round(by),
          1,
          1
        );
      }

      // Zone landmark watermark
      const landmark =
        visualDepth < 200
          ? ''
          : visualDepth < 1000
            ? 'SUNLIGHT FADES ABOVE'
            : visualDepth < 4000
              ? 'THE MIDNIGHT ZONE'
              : visualDepth < 6000
                ? 'THE ABYSSAL ZONE'
                : 'THE HADAL ZONE';
      if (landmark) {
        c.textAlign = 'left';
        c.font = '4px monospace';
        c.fillStyle = '#c1d7e04f';
        c.fillText(landmark, 12, h * 0.5);
      }

      // Bottom vignette
      const vignette = c.createLinearGradient(0, h * 0.73, 0, h);
      vignette.addColorStop(0, '#030b1700');
      vignette.addColorStop(1, '#030b17ec');
      c.fillStyle = vignette;
      c.fillRect(0, h * 0.73, w, h * 0.27);

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full [image-rendering:pixelated]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, transparent 0px, transparent 2px, rgba(0, 0, 0, 0.35) 2px, rgba(0, 0, 0, 0.35) 4px)',
        }}
      />
    </>
  );
}
