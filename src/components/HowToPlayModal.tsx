'use client';

import React, { useEffect, useRef } from 'react';
import { BALL_NAME, PxBox, PxButton, TIER_BALL, TierBadge } from '@/components/px';
import { DEPTH_TIERS } from '@/lib/rarity';

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowToPlayModal({ open, onClose }: HowToPlayModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[min(92vw,34rem)] bg-transparent p-0 backdrop:bg-[#0c1230]/80"
    >
      <PxBox className="space-y-4">
        <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-2">
          <h2 className="text-xl font-bold">How to play PokéKrillion</h2>
          <PxButton onClick={onClose} className="!px-3 !py-1">
            Close
          </PxButton>
        </div>

        <p className="text-base leading-snug text-[var(--bone)]">
          Unlike normal trivia, obvious Pokémon barely move you forward. The
          rarer your valid answer is, the further you travel down the route.
        </p>

        <PxBox well className="space-y-2">
          <div className="px-label text-[var(--ball-yellow)]">
            ENCOUNTER TIERS
          </div>
          {[...DEPTH_TIERS].reverse().map((t) => {
            const ballId = TIER_BALL[t.id] ?? 'poke';
            return (
              <div
                key={t.id}
                className="flex items-center justify-between text-sm"
              >
                <span className="flex items-center gap-2 font-bold">
                  <TierBadge tierId={t.id} size={2} />
                  {BALL_NAME(ballId)} ({t.label})
                </span>
                <span className="px-label text-[var(--bone-dim)]">
                  {t.minRarity * 10}M+
                </span>
              </div>
            );
          })}
        </PxBox>

        <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--bone-dim)]">
          <li>
            <strong className="text-[var(--bone)]">Daily Route:</strong> 7
            encounters every day (25s each).
          </li>
          <li>
            <strong className="text-[var(--bone)]">Endless:</strong> Unlimited
            prompts with category filters.
          </li>
          <li>
            <strong className="text-[var(--bone)]">Qwilfish Party:</strong>{' '}
            Pass-and-play for 2–8 trainers.
          </li>
        </ul>

        <div className="flex justify-end pt-1">
          <PxButton go onClick={onClose}>
            Continue
          </PxButton>
        </div>
      </PxBox>
    </dialog>
  );
}
