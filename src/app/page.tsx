'use client';

import React, { useState } from 'react';
import { HelpCircle, Home, Infinity as InfinityIcon, Volume2, VolumeX } from 'lucide-react';
import { DailyDive } from '@/components/DailyDive';
import { EndlessMode } from '@/components/EndlessMode';
import { HowToPlayModal } from '@/components/HowToPlayModal';
import { PokemonSprite } from '@/components/PokemonSprite';
import { PufferParty } from '@/components/PufferParty';
import { BallIcon, PxBox, PxButton } from '@/components/px';
import {
  COMPANIONS,
  type CompanionOption,
  type CompanionState,
  WorldStage,
} from '@/components/WorldStage';
import { sound } from '@/lib/sound';
import type { RoundAnswer } from '@/types/pokemon';

type Screen = 'home' | 'daily' | 'endless' | 'party';

export default function HomePage() {
  const [screen, setScreen] = useState<Screen>('home');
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

  function goTo(next: Screen) {
    sound.playPop(500);
    setScreen(next);
    setEncounter(null);
    setCompanionState('IDLE');
    if (next === 'home') setDistance(0);
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      {/* Full-Screen 16-Bit Pixel-Art Pokémon World */}
      <WorldStage
        distanceMeters={screen === 'party' || screen === 'home' ? 0 : distance}
        companion={companion}
        companionState={screen === 'home' ? 'IDLE' : companionState}
        encounter={screen === 'daily' || screen === 'endless' ? encounter : null}
        isPartyMode={screen === 'party'}
      />

      {/* Corner Controls (keeps sky & masthead unobstructed, high contrast) */}
      <header className="relative z-20 flex w-full items-start justify-between px-4 py-3">
        <div>
          {screen !== 'home' ? (
            <PxButton
              onClick={() => goTo('home')}
              className="!inline-flex !items-center !gap-2 !px-3 !py-1.5 !text-sm"
            >
              <Home className="h-4 w-4" />
              HOME
            </PxButton>
          ) : (
            <PxButton
              onClick={() => setHelpOpen(true)}
              aria-label="How to play"
              className="!inline-flex !items-center !gap-1.5 !px-3 !py-1.5 !text-sm"
            >
              <HelpCircle className="h-4 w-4" />
              RULES
            </PxButton>
          )}
        </div>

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
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 pb-6 pt-1">
        {screen === 'home' && (
          <div className="flex flex-1 flex-col items-center justify-between py-2 text-center">
            {/* Upper Sky Masthead (like Krillion) */}
            <div className="mt-2 flex flex-col items-center sm:mt-6">
              <div className="px-wordmark flex items-center gap-3 text-5xl sm:text-6xl">
                <BallIcon ball="poke" size={5} />
                <span>POKÉKRILLION</span>
              </div>
              <div
                className="px-label mt-3 bg-[var(--ink)] px-4 py-1.5 text-[var(--ball-yellow)]"
                style={{ boxShadow: '0 0 0 2px var(--slate-hi)' }}
              >
                THE DAILY ROUTE
              </div>
              <p
                className="mt-2 bg-[var(--ink)]/85 px-4 py-1 text-xl font-normal text-[var(--bone)] sm:text-2xl"
                style={{ boxShadow: '0 0 0 2px var(--ink)' }}
              >
                7 encounters · 25 seconds each · rarer Pokémon travel further
              </p>
            </div>

            {/* Lower Mode Selection Stack (all modes clearly visible) */}
            <div className="mx-auto mb-2 flex w-full max-w-md flex-col gap-3">
              {/* Partner Selector */}
              <PxBox className="flex items-center justify-between !px-3.5 !py-2">
                <span className="px-label text-[var(--bone-dim)]">
                  PARTNER: {companion.name.toUpperCase()}
                </span>
                <div className="flex items-center gap-1.5">
                  {COMPANIONS.map((c) => {
                    const selected = c.id === companion.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          sound.playPop(560);
                          setCompanion(c);
                        }}
                        title={c.name}
                        className={`p-1 transition ${
                          selected
                            ? 'bg-[var(--ink)] outline-2 outline-[var(--ball-yellow)]'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                      >
                        <PokemonSprite
                          id={c.id}
                          name={c.name}
                          className="h-8 w-8 object-contain"
                        />
                      </button>
                    );
                  })}
                </div>
              </PxBox>

              {/* Qwilfish Party Mode Card */}
              <button
                type="button"
                onClick={() => goTo('party')}
                className="px-btn flex w-full items-center justify-between !px-4 !py-3 text-left"
              >
                <span>
                  <span className="flex items-center gap-3">
                    <PokemonSprite
                      id={211}
                      name="Qwilfish"
                      className="h-9 w-9 object-contain"
                    />
                    <span>
                      <span className="block text-xl font-bold">
                        QWILFISH PARTY
                      </span>
                      <span className="px-label block text-[var(--bone-dim)]">
                        2–8 TRAINERS · PASS &amp; PLAY
                      </span>
                    </span>
                  </span>
                </span>
                <span className="px-label bg-[var(--ball-yellow)] px-2 py-0.5 text-[var(--ink)]">
                  PARTY
                </span>
              </button>

              {/* Primary CTA: Begin Daily Route */}
              <PxButton
                go
                onClick={() => goTo('daily')}
                className="w-full !py-3.5 !text-xl tracking-wide"
              >
                ▶ BEGIN JOURNEY ▶
              </PxButton>

              {/* Secondary Row: Endless + How to Play */}
              <div className="grid grid-cols-2 gap-3">
                <PxButton
                  onClick={() => goTo('endless')}
                  className="flex items-center justify-center gap-2 !py-2.5 !text-sm"
                >
                  <InfinityIcon className="h-4 w-4 text-[var(--ball-yellow)]" />
                  ENDLESS
                </PxButton>
                <PxButton
                  onClick={() => setHelpOpen(true)}
                  className="flex items-center justify-center gap-2 !py-2.5 !text-sm"
                >
                  ▸ HOW TO PLAY
                </PxButton>
              </div>
            </div>
          </div>
        )}

        {screen === 'daily' && (
          <DailyDive
            autoStart
            onDistanceChange={setDistance}
            onEncounterChange={setEncounter}
            onCompanionStateChange={setCompanionState}
            companion={companion}
            onSelectCompanion={setCompanion}
          />
        )}

        {screen === 'endless' && (
          <EndlessMode
            onDistanceChange={setDistance}
            onEncounterChange={setEncounter}
            onCompanionStateChange={setCompanionState}
          />
        )}

        {screen === 'party' && (
          <div className="my-auto w-full">
            <PufferParty />
          </div>
        )}
      </main>

      <HowToPlayModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
