'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PokemonInput } from '@/components/PokemonInput';
import { DialogueBox, PxButton, PxMeter } from '@/components/px';
import type { CompanionState } from '@/components/WorldStage';
import { PROMPT_BANK, getValidMatches } from '@/lib/prompts';
import {
  calculatePoints,
  getCrowdPercent,
  getDepthMeters,
  getDepthTier,
} from '@/lib/rarity';
import { sound } from '@/lib/sound';
import type { Pokemon, PromptCategory, PromptDef, RoundAnswer } from '@/types/pokemon';

const CATEGORIES: Array<'All' | PromptCategory> = [
  'All',
  'Type',
  'Region',
  'Biology',
  'Stats',
  'Lore',
  'Trait',
];

const BEST_DEPTH_KEY = 'pokekrillion_endless_best_depth_v2';

function pickPrompt(
  category: 'All' | PromptCategory,
  excludeIds: Set<string>
): PromptDef {
  const filtered = PROMPT_BANK.filter(
    (p) => (category === 'All' || p.category === category) && !excludeIds.has(p.id)
  );
  const pool =
    filtered.length > 0
      ? filtered
      : PROMPT_BANK.filter((p) => category === 'All' || p.category === category);
  return pool[Math.floor(Math.random() * pool.length)];
}

function formatPromptSentence(title: string): string {
  const trimmed = title.trim();
  if (/^(a |an |any |starts )/i.test(trimmed)) {
    const lower = trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
    return trimmed.toLowerCase().startsWith('starts')
      ? `Name a Pokémon that ${lower}!`
      : `Name ${lower}!`;
  }
  return `Name ${trimmed}!`;
}

export function EndlessMode({
  onDistanceChange,
  onEncounterChange,
  onCompanionStateChange,
}: {
  onDistanceChange?: (distanceMeters: number) => void;
  onEncounterChange?: (encounter: RoundAnswer | null) => void;
  onCompanionStateChange?: (state: CompanionState) => void;
} = {}) {
  const [category, setCategory] = useState<'All' | PromptCategory>('All');
  const [usedIds, setUsedIds] = useState<Set<string>>(() => new Set());
  const [prompt, setPrompt] = useState<PromptDef>(() => pickPrompt('All', new Set()));
  const [result, setResult] = useState<RoundAnswer | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [timed, setTimed] = useState(false);
  const [timeLeft, setTimeLeft] = useState(25);
  const [streak, setStreak] = useState(0);
  const [totalDist, setTotalDist] = useState(0);
  const [bestDist, setBestDist] = useState(0);

  useEffect(() => {
    onDistanceChange?.(totalDist);
  }, [totalDist, onDistanceChange]);

  useEffect(() => {
    onEncounterChange?.(result);
  }, [result, onEncounterChange]);

  useEffect(() => {
    if (result) {
      onCompanionStateChange?.(result.valid ? 'CELEBRATE' : 'ENCOUNTER');
    } else {
      onCompanionStateChange?.('WALK');
    }
  }, [result, onCompanionStateChange]);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = Number(localStorage.getItem(BEST_DEPTH_KEY) || '0');
        setBestDist(saved);
      } catch {
        // ignore
      }
    });
  }, []);

  const finalizeRound = useCallback(
    (pokemon: Pokemon | null, valid: boolean) => {
      const matches = getValidMatches(prompt);
      const rarity = valid && pokemon ? pokemon.rarity : 0;
      const tier = getDepthTier(rarity, valid);
      const depthMeters = getDepthMeters(rarity, valid);
      const points = calculatePoints(rarity, valid);

      if (valid && pokemon) {
        sound.playSuccess(rarity);
        setStreak((s) => s + 1);
        setTotalDist((d) => d + depthMeters);
        if (depthMeters > bestDist) {
          setBestDist(depthMeters);
          try {
            localStorage.setItem(BEST_DEPTH_KEY, String(depthMeters));
          } catch {
            // ignore
          }
        }
      } else {
        sound.playError();
        setStreak(0);
      }

      setErrorMsg(null);
      setResult({
        promptId: prompt.id,
        promptTitle: prompt.title,
        category: prompt.category,
        pokemon,
        valid,
        rarity,
        points,
        depthMeters,
        tier,
        timeTakenMs: 0,
        topExamples: matches.slice(0, 3),
        surfaceExample: matches[matches.length - 1] ?? null,
      });
    },
    [prompt, bestDist]
  );

  const finalizeRef = useRef(finalizeRound);
  useEffect(() => {
    finalizeRef.current = finalizeRound;
  }, [finalizeRound]);

  useEffect(() => {
    if (!timed || result) return;
    const id = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          queueMicrotask(() => finalizeRef.current(null, false));
          return 0;
        }
        if (prev <= 5) sound.playTick(true);
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timed, result, prompt.id]);

  function handleNext(nextCat = category) {
    const nextUsed = new Set(usedIds);
    nextUsed.add(prompt.id);
    if (nextUsed.size > 35) nextUsed.clear();
    const nextP = pickPrompt(nextCat, nextUsed);
    setUsedIds(nextUsed);
    setPrompt(nextP);
    setResult(null);
    setErrorMsg(null);
    setTimeLeft(25);
  }

  function handleCategoryChange(cat: 'All' | PromptCategory) {
    setCategory(cat);
    handleNext(cat);
  }

  function handleSubmit(pokemon: Pokemon) {
    if (result) return;
    if (prompt.match(pokemon)) {
      finalizeRound(pokemon, true);
    } else {
      sound.playError();
      setErrorMsg(`Nothing there. That one isn't ${prompt.title.toLowerCase()}.`);
    }
  }

  const resultText = result
    ? result.valid && result.pokemon
      ? `A wild ${result.pokemon.name} appeared! +${result.depthMeters}m. Only ${getCrowdPercent(result.rarity)} of trainers named it.`
      : `Skipped! 0m.`
    : '';

  return (
    <div className="flex flex-1 flex-col justify-between">
      {/* Top Stats & Category Filter */}
      <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-2 pt-1">
        <div
          className="px-label flex items-center gap-3 bg-[var(--slate)] px-3 py-1.5 text-[var(--bone)]"
          style={{ boxShadow: '0 0 0 2px var(--ink)' }}
        >
          <span className="text-[var(--ball-yellow)]">
            {totalDist.toLocaleString()}M
          </span>
          <span>STREAK {streak}</span>
          <span className="px-dim">BEST {bestDist.toLocaleString()}M</span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat)}
              className={`px-label px-2 py-1 transition ${
                category === cat
                  ? 'bg-[var(--ball-yellow)] text-[var(--ink)]'
                  : 'bg-[var(--ink)] text-[var(--bone-dim)] hover:text-[var(--bone)]'
              }`}
            >
              {cat.toUpperCase()}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setTimed((t) => !t);
              setTimeLeft(25);
            }}
            className={`px-label px-2 py-1 ${
              timed
                ? 'bg-[var(--ball-red)] text-[var(--bone)]'
                : 'bg-[var(--ink)] text-[var(--bone-dim)]'
            }`}
          >
            {timed ? `${timeLeft}S` : 'UNTIMED'}
          </button>
        </div>
      </div>

      {/* Bottom-Anchored Stack */}
      <div className="mx-auto mt-auto w-full max-w-2xl space-y-2">
        {!result ? (
          <>
            {timed && <PxMeter value={timeLeft / 25} label="Time left" />}
            <DialogueBox text={formatPromptSentence(prompt.title)}>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start">
                <div className="flex-1">
                  <PokemonInput
                    onSubmitPokemon={handleSubmit}
                    errorMessage={errorMsg}
                    dropdownDirection="up"
                  />
                </div>
                <PxButton onClick={() => finalizeRound(null, false)}>
                  Skip
                </PxButton>
              </div>
            </DialogueBox>
          </>
        ) : (
          <DialogueBox text={resultText} onAdvance={() => handleNext()}>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="px-label flex flex-wrap gap-4 text-[var(--bone-dim)]">
                {result.surfaceExample && (
                  <span>
                    COMMON: {result.surfaceExample.name.toUpperCase()} (
                    {result.surfaceExample.rarity * 10}M)
                  </span>
                )}
                {result.topExamples[0] && (
                  <span className="text-[var(--ball-yellow)]">
                    RAREST: {result.topExamples[0].name.toUpperCase()} (
                    {result.topExamples[0].rarity * 10}M)
                  </span>
                )}
              </div>
              <PxButton go onClick={() => handleNext()}>
                Continue
              </PxButton>
            </div>
          </DialogueBox>
        )}
      </div>
    </div>
  );
}
