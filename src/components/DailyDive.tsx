'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { JourneyComplete } from '@/components/JourneyComplete';
import { PokemonInput } from '@/components/PokemonInput';
import { PokemonSprite } from '@/components/PokemonSprite';
import { DialogueBox, PxBox, PxButton, PxMeter } from '@/components/px';
import { RouteProgressTrack } from '@/components/RouteProgressTrack';
import {
  COMPANIONS,
  type CompanionOption,
  type CompanionState,
} from '@/components/WorldStage';
import { getPokemonById } from '@/lib/pokemon-db';
import {
  getDailyPrompts,
  getTodayDateKey,
  getValidMatches,
} from '@/lib/prompts';
import {
  buildShareText,
  calculatePoints,
  getCrowdPercent,
  getDepthMeters,
  getDepthTier,
} from '@/lib/rarity';
import { sound } from '@/lib/sound';
import type { DailySaveState, Pokemon, PromptDef, RoundAnswer } from '@/types/pokemon';

const ROUND_SECONDS = 25;
const STORAGE_KEY_PREFIX = 'pokekrillion_daily_v2_';

function buildRoundAnswer(
  prompt: PromptDef,
  pokemon: Pokemon | null,
  valid: boolean,
  timeTakenMs: number
): RoundAnswer {
  const matches = getValidMatches(prompt);
  const rarity = valid && pokemon ? pokemon.rarity : 0;
  const tier = getDepthTier(rarity, valid);
  return {
    promptId: prompt.id,
    promptTitle: prompt.title,
    category: prompt.category,
    pokemon,
    valid,
    rarity,
    points: calculatePoints(rarity, valid),
    depthMeters: getDepthMeters(rarity, valid),
    tier,
    timeTakenMs,
    topExamples: matches.slice(0, 3),
    surfaceExample: matches[matches.length - 1] ?? null,
  };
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

interface DailyDiveProps {
  autoStart?: boolean;
  onDistanceChange?: (distanceMeters: number) => void;
  onEncounterChange?: (encounter: RoundAnswer | null) => void;
  onCompanionStateChange?: (state: CompanionState) => void;
  companion: CompanionOption;
  onSelectCompanion: (c: CompanionOption) => void;
}

export function DailyDive({
  autoStart = false,
  onDistanceChange,
  onEncounterChange,
  onCompanionStateChange,
  companion,
  onSelectCompanion,
}: DailyDiveProps) {
  const [dateKey, setDateKey] = useState<string>('');
  const prompts = useMemo(
    () => (dateKey ? getDailyPrompts(dateKey, 7) : []),
    [dateKey]
  );

  const [hydrated, setHydrated] = useState(false);
  const [started, setStarted] = useState(autoStart);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<RoundAnswer[]>([]);
  const [activeResult, setActiveResult] = useState<RoundAnswer | null>(null);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [roundStartMs, setRoundStartMs] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const totalDistance = useMemo(
    () => answers.reduce((s, a) => s + a.depthMeters, 0),
    [answers]
  );

  useEffect(() => {
    onDistanceChange?.(totalDistance);
  }, [totalDistance, onDistanceChange]);

  useEffect(() => {
    onEncounterChange?.(activeResult);
  }, [activeResult, onEncounterChange]);

  useEffect(() => {
    const today = getTodayDateKey();
    const todayPrompts = getDailyPrompts(today, 7);

    queueMicrotask(() => {
      setDateKey(today);
      try {
        const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${today}`);
        if (raw) {
          const parsed: DailySaveState = JSON.parse(raw);
          const restored: RoundAnswer[] = parsed.answers.map((a, idx) => {
            const prompt = todayPrompts[idx] ?? todayPrompts[0];
            const poke = a.pokemonId ? getPokemonById(a.pokemonId) ?? null : null;
            return buildRoundAnswer(prompt, poke, a.valid, a.timeTakenMs);
          });
          setAnswers(restored);
          setCurrentIndex(parsed.currentIndex);
          if (restored.length > 0) setStarted(true);
        }
      } catch {
        // ignore corrupted storage
      }
      setRoundStartMs(Date.now());
      setHydrated(true);
    });
  }, []);

  const persistState = useCallback(
    (nextAnswers: RoundAnswer[], nextIndex: number) => {
      try {
        const completed = nextAnswers.length >= prompts.length;
        const totalPoints = nextAnswers.reduce((s, a) => s + a.points, 0);
        const avgRarity =
          nextAnswers.length > 0
            ? Math.round(
                nextAnswers.reduce((s, a) => s + a.rarity, 0) /
                  nextAnswers.length
              )
            : 0;
        const payload: DailySaveState = {
          dateKey,
          completed,
          currentIndex: nextIndex,
          answers: nextAnswers.map((a) => ({
            promptId: a.promptId,
            pokemonId: a.pokemon?.id ?? null,
            valid: a.valid,
            rarity: a.rarity,
            points: a.points,
            timeTakenMs: a.timeTakenMs,
          })),
          totalPoints,
          avgRarity,
        };
        localStorage.setItem(
          `${STORAGE_KEY_PREFIX}${dateKey}`,
          JSON.stringify(payload)
        );
      } catch {
        // ignore
      }
    },
    [dateKey, prompts.length]
  );

  const isFinished =
    hydrated && answers.length >= prompts.length && !activeResult;
  const currentPrompt = prompts[currentIndex];

  useEffect(() => {
    if (!started) {
      onCompanionStateChange?.('IDLE');
    } else if (isFinished) {
      onCompanionStateChange?.('CELEBRATE');
    } else if (activeResult) {
      onCompanionStateChange?.(activeResult.valid ? 'CELEBRATE' : 'ENCOUNTER');
    } else {
      onCompanionStateChange?.('WALK');
    }
  }, [started, activeResult, isFinished, onCompanionStateChange]);

  const finishRound = useCallback(
    (pokemon: Pokemon | null, valid: boolean) => {
      if (!currentPrompt || activeResult) return;
      const elapsed = Date.now() - roundStartMs;
      const res = buildRoundAnswer(currentPrompt, pokemon, valid, elapsed);
      if (valid && pokemon) {
        sound.playSuccess(res.rarity);
      } else {
        sound.playError();
      }

      const nextAnswers = [...answers, res];
      setAnswers(nextAnswers);
      setActiveResult(res);
      setErrorMsg(null);
      persistState(nextAnswers, currentIndex + 1);
    },
    [currentPrompt, activeResult, roundStartMs, answers, currentIndex, persistState]
  );

  const finishRoundRef = useRef(finishRound);
  useEffect(() => {
    finishRoundRef.current = finishRound;
  }, [finishRound]);

  useEffect(() => {
    if (!hydrated || !started || isFinished || activeResult) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          queueMicrotask(() => finishRoundRef.current(null, false));
          return 0;
        }
        if (prev <= 5) sound.playTick(true);
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [hydrated, started, isFinished, activeResult, currentIndex]);

  function handlePokemonSubmit(pokemon: Pokemon) {
    if (!currentPrompt || activeResult) return;
    if (currentPrompt.match(pokemon)) {
      finishRound(pokemon, true);
    } else {
      sound.playError();
      setErrorMsg(`Nothing there. That one isn't ${currentPrompt.title.toLowerCase()}.`);
    }
  }

  function handleNext() {
    setActiveResult(null);
    setErrorMsg(null);
    setTimeLeft(ROUND_SECONDS);
    setRoundStartMs(Date.now());
    setCurrentIndex((prev) => prev + 1);
  }

  function handleCopyShare() {
    const text = buildShareText(dateKey, answers);
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleResetToday() {
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}${dateKey}`);
    setAnswers([]);
    setCurrentIndex(0);
    setActiveResult(null);
    setTimeLeft(ROUND_SECONDS);
    setRoundStartMs(Date.now());
    setErrorMsg(null);
    setStarted(false);
  }

  if (!hydrated) return null;

  // STAGE A: Compact Bottom Adventure Start
  if (!started && answers.length === 0) {
    return (
      <div className="mx-auto mt-auto w-full max-w-2xl">
        <PxBox className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="px-label text-[var(--ball-yellow)]">
              DAILY ROUTE • {dateKey}
            </div>
            <div className="mt-1 text-xl font-bold">
              Choose your partner and begin!
            </div>
          </div>

          <div className="flex items-center gap-2">
            {COMPANIONS.map((c) => {
              const selected = c.id === companion.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCompanion(c)}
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
                    className="h-9 w-9 object-contain"
                  />
                </button>
              );
            })}
            <PxButton
              go
              onClick={() => {
                sound.playPop(520);
                setRoundStartMs(Date.now());
                setTimeLeft(ROUND_SECONDS);
                setStarted(true);
              }}
            >
              Start
            </PxButton>
          </div>
        </PxBox>
      </div>
    );
  }

  // STAGE D: Journey Completion
  if (isFinished) {
    return (
      <div className="my-auto w-full">
        <JourneyComplete
          dateKey={dateKey}
          answers={answers}
          onShare={handleCopyShare}
          copied={copied}
          onReplay={handleResetToday}
        />
      </div>
    );
  }

  const resultText = activeResult
    ? activeResult.valid && activeResult.pokemon
      ? `A wild ${activeResult.pokemon.name} appeared! +${activeResult.depthMeters}m. Only ${getCrowdPercent(activeResult.rarity)} of trainers named it.`
      : `Time's up! 0m.`
    : '';

  // STAGE B & C: Top RouteProgressTrack + Bottom-Anchored Pixel Stack
  return (
    <div className="flex flex-1 flex-col justify-between">
      <div className="pt-1">
        <RouteProgressTrack
          totalPrompts={prompts.length}
          currentIndex={currentIndex}
          answers={answers}
          totalDistance={totalDistance}
          markerDistance={totalDistance - (activeResult?.depthMeters ?? 0)}
          maxDistance={prompts.length * 1000}
          companion={companion}
        />
      </div>

      {/* Bottom-Anchored Stack: Meter on top, DialogueBox below */}
      <div className="mx-auto mt-auto w-full max-w-2xl space-y-2">
        {currentPrompt && !activeResult ? (
          <>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <PxMeter value={timeLeft / ROUND_SECONDS} label="Time left" />
              </div>
              <span className="px-label shrink-0 bg-[var(--ink)] px-2 py-1 text-[var(--bone)]">
                {timeLeft}S
              </span>
            </div>

            <DialogueBox text={formatPromptSentence(currentPrompt.title)}>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start">
                <div className="flex-1">
                  <PokemonInput
                    onSubmitPokemon={handlePokemonSubmit}
                    errorMessage={errorMsg}
                    dropdownDirection="up"
                  />
                </div>
                <PxButton onClick={() => finishRound(null, false)}>
                  Skip
                </PxButton>
              </div>
            </DialogueBox>
          </>
        ) : (
          activeResult && (
            <DialogueBox text={resultText} onAdvance={handleNext}>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="px-label flex flex-wrap gap-4 text-[var(--bone-dim)]">
                  {activeResult.surfaceExample && (
                    <span>
                      COMMON: {activeResult.surfaceExample.name.toUpperCase()} (
                      {activeResult.surfaceExample.rarity * 10}M)
                    </span>
                  )}
                  {activeResult.topExamples[0] && (
                    <span className="text-[var(--ball-yellow)]">
                      RAREST: {activeResult.topExamples[0].name.toUpperCase()} (
                      {activeResult.topExamples[0].rarity * 10}M)
                    </span>
                  )}
                </div>
                <PxButton go onClick={handleNext}>
                  Continue
                </PxButton>
              </div>
            </DialogueBox>
          )
        )}
      </div>
    </div>
  );
}
