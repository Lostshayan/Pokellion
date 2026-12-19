'use client';

import React, { useState } from 'react';
import { HelpCircle, Volume2, VolumeX } from 'lucide-react';
import { DailyDive } from '@/components/DailyDive';
import { EndlessMode } from '@/components/EndlessMode';
import { HowToPlayModal } from '@/components/HowToPlayModal';
import { PufferParty } from '@/components/PufferParty';
import { PxButton, PxTabs, PxWordmark } from '@/components/px';
import {
  COMPANIONS,
  type CompanionOption,
  type CompanionState,
  WorldStage,
} from '@/components/WorldStage';
import { sound } from '@/lib/sound';
import type { RoundAnswer } from '@/types/pokemon';

type GameMode = 'daily' | 'endless' | 'party';

const MODE_TABS: Array<{ id: GameMode; label: string }> = [
  { id: 'daily', label: 'Daily Route' },
  { id: 'endless', label: 'Endless' },
  { id: 'party', label: 'Qwilfish Party' },
];

export default function HomePage() {
  const [mode, setMode] = useState<GameMode>('daily');
  const [muted, setMuted] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [distance, setDistance] = useState(0);
  const [encounter, setEncounter] = useState<RoundAnswer | null>(null);
  const [companionState, setCompanionState] = useState<CompanionState>('IDLE');
  const [companion, setCompanion] = useState<CompanionOption>(COMPANIONS[0]);

  function toggleMute() {
    const next = !muted;
    sound.muted = next;
    setMuted(next);
  }

  function handleModeChange(nextMode: GameMode) {
    setMode(nextMode);
    setEncounter(null);
    setCompanionState('IDLE');
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      {/* Full-Screen 16-Bit Pixel-Art Pokémon World */}
      <WorldStage
        distanceMeters={mode === 'party' ? 0 : distance}
        companion={companion}
        companionState={companionState}
        encounter={mode === 'party' ? null : encounter}
        isPartyMode={mode === 'party'}
      />

      {/* Slim Pixel Header: Wordmark left, Tabs + Controls right */}
      <header className="relative z-20 mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <PxWordmark size={26} />

        <div className="flex flex-wrap items-center gap-3">
          <PxTabs value={mode} onChange={handleModeChange} items={MODE_TABS} />

          <div className="flex items-center gap-2">
            <PxButton
              onClick={toggleMute}
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              className="!px-2.5 !py-1.5"
            >
              {muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </PxButton>
            <PxButton
              onClick={() => setHelpOpen(true)}
              aria-label="How to play"
              className="!px-2.5 !py-1.5"
            >
              <HelpCircle className="h-4 w-4" />
            </PxButton>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 pb-5 pt-1">
        {mode === 'daily' && (
          <DailyDive
            onDistanceChange={setDistance}
            onEncounterChange={setEncounter}
            onCompanionStateChange={setCompanionState}
            companion={companion}
            onSelectCompanion={setCompanion}
          />
        )}
        {mode === 'endless' && (
          <EndlessMode
            onDistanceChange={setDistance}
            onEncounterChange={setEncounter}
            onCompanionStateChange={setCompanionState}
          />
        )}
        {mode === 'party' && (
          <div className="my-auto w-full">
            <PufferParty />
          </div>
        )}
      </main>

      <HowToPlayModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
