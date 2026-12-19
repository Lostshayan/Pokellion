'use client';

import React from 'react';

const BUBBLES = [
  { left: '8%', size: 6, dur: 14, delay: 0 },
  { left: '18%', size: 10, dur: 18, delay: 3 },
  { left: '29%', size: 5, dur: 12, delay: 6 },
  { left: '42%', size: 8, dur: 16, delay: 1.5 },
  { left: '56%', size: 6, dur: 13, delay: 4.5 },
  { left: '68%', size: 11, dur: 20, delay: 2 },
  { left: '79%', size: 7, dur: 15, delay: 7 },
  { left: '91%', size: 9, dur: 17, delay: 0.8 },
];

export function OceanParticles() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden"
    >
      {BUBBLES.map((b, i) => (
        <span
          key={i}
          className="absolute -bottom-6 rounded-full border border-cyan-300/30 bg-cyan-300/10"
          style={{
            left: b.left,
            width: `${b.size}px`,
            height: `${b.size}px`,
            animation: `riseBubble ${b.dur}s linear ${b.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
}
