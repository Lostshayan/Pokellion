'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bomb,
  Crown,
  Heart,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import { PokemonInput } from '@/components/PokemonInput';
import { PxBox, PxButton, TierBadge } from '@/components/px';
import { getArtworkUrl, getSpriteUrl } from '@/lib/pokemon-db';
import { PROMPT_BANK, getValidMatches } from '@/lib/prompts';
import { sound } from '@/lib/sound';
import type { Pokemon, PromptDef } from '@/types/pokemon';

interface Player {
  id: string;
  name: string;
  lives: number;
  bestRarity: number;
  bestPokemon: Pokemon | null;
}

type PartyPhase = 'setup' | 'playing' | 'spiked' | 'gameover';

function pickPartyPrompt(excludeIds: Set<string>): PromptDef {
  const rich = PROMPT_BANK.filter(
    (p) => !excludeIds.has(p.id) && getValidMatches(p).length >= 15
  );
  const pool = rich.length > 0 ? rich : PROMPT_BANK;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function PufferParty() {
  const [phase, setPhase] = useState<PartyPhase>('setup');
  const [playerNames, setPlayerNames] = useState<string[]>([
    'Trainer 1',
    'Trainer 2',
  ]);
  const [startingLives, setStartingLives] = useState(3);
  const [turnSeconds, setTurnSeconds] = useState(15);

  const [players, setPlayers] = useState<Player[]>([]);
  const [activePlayerIdx, setActivePlayerIdx] = useState(0);
  const [prompt, setPrompt] = useState<PromptDef>(() =>
    pickPartyPrompt(new Set())
  );
  const [usedPromptIds, setUsedPromptIds] = useState<Set<string>>(
    () => new Set()
  );
  const [usedPokemonIds, setUsedPokemonIds] = useState<Set<number>>(
    () => new Set()
  );
  const [chain, setChain] = useState<Array<{ player: string; pokemon: Pokemon }>>(
    []
  );
  const [timeLeft, setTimeLeft] = useState(15);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [spikedPlayerName, setSpikedPlayerName] = useState<string | null>(null);

  const alivePlayers = useMemo(
    () => players.filter((p) => p.lives > 0),
    [players]
  );

  const startMatch = () => {
    const clean = playerNames
      .map((n, i) => n.trim() || `Trainer ${i + 1}`)
      .slice(0, 8);
    const initial: Player[] = clean.map((name, i) => ({
      id: `p-${i}`,
      name,
      lives: startingLives,
      bestRarity: 0,
      bestPokemon: null,
    }));
    const firstPrompt = pickPartyPrompt(new Set());
    setPlayers(initial);
    setActivePlayerIdx(0);
    setPrompt(firstPrompt);
    setUsedPromptIds(new Set([firstPrompt.id]));
    setUsedPokemonIds(new Set());
    setChain([]);
    setTimeLeft(turnSeconds);
    setErrorMsg(null);
    setSpikedPlayerName(null);
    setPhase('playing');
    sound.playPop(500);
  };

  const findNextAliveIndex = useCallback(
    (list: Player[], fromIdx: number): number => {
      for (let offset = 1; offset <= list.length; offset++) {
        const idx = (fromIdx + offset) % list.length;
        if (list[idx].lives > 0) return idx;
      }
      return 0;
    },
    []
  );

  const handleBoom = useCallback(() => {
    sound.playBoom();
    const victim = players[activePlayerIdx];
    const updated = players.map((p, idx) =>
      idx === activePlayerIdx ? { ...p, lives: Math.max(0, p.lives - 1) } : p
    );
    setPlayers(updated);
    setSpikedPlayerName(victim?.name ?? 'Trainer');

    const remaining = updated.filter((p) => p.lives > 0);
    if (remaining.length <= 1) {
      setPhase('gameover');
    } else {
      setPhase('spiked');
    }
  }, [players, activePlayerIdx]);

  const boomRef = useRef(handleBoom);
  useEffect(() => {
    boomRef.current = handleBoom;
  }, [handleBoom]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          queueMicrotask(() => boomRef.current());
          return 0;
        }
        if (prev <= 5) sound.playTick(true);
        else sound.playTick(false);
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [phase, activePlayerIdx, prompt.id]);

  function handleSubmitPokemon(pokemon: Pokemon) {
    if (phase !== 'playing') return;

    if (usedPokemonIds.has(pokemon.id)) {
      sound.playError();
      setErrorMsg(`${pokemon.name} was already used this round!`);
      return;
    }

    if (!prompt.match(pokemon)) {
      sound.playError();
      setErrorMsg(`${pokemon.name} doesn't match this prompt!`);
      return;
    }

    sound.playPop(460 + pokemon.rarity * 2);
    const nextUsed = new Set(usedPokemonIds);
    nextUsed.add(pokemon.id);
    setUsedPokemonIds(nextUsed);

    const active = players[activePlayerIdx];
    const updatedPlayers = players.map((p, idx) => {
      if (idx !== activePlayerIdx) return p;
      if (pokemon.rarity > p.bestRarity) {
        return { ...p, bestRarity: pokemon.rarity, bestPokemon: pokemon };
      }
      return p;
    });
    setPlayers(updatedPlayers);
    setChain((prev) => [{ player: active.name, pokemon }, ...prev]);
    setErrorMsg(null);
    setActivePlayerIdx(findNextAliveIndex(updatedPlayers, activePlayerIdx));
    setTimeLeft(turnSeconds);
  }

  function handleNextRoundAfterSpike() {
    const nextP = pickPartyPrompt(usedPromptIds);
    const nextUsedPrompts = new Set(usedPromptIds);
    nextUsedPrompts.add(nextP.id);
    if (nextUsedPrompts.size > 30) nextUsedPrompts.clear();

    setPrompt(nextP);
    setUsedPromptIds(nextUsedPrompts);
    setUsedPokemonIds(new Set());
    setChain([]);
    setErrorMsg(null);
    setActivePlayerIdx(findNextAliveIndex(players, activePlayerIdx));
    setTimeLeft(turnSeconds);
    setPhase('playing');
  }

  if (phase === 'setup') {
    return (
      <PxBox className="mx-auto max-w-2xl space-y-5 !p-6">
        <div className="flex items-center gap-4">
          <img
            src={getArtworkUrl(211)}
            alt="Qwilfish"
            className="h-16 w-16 shrink-0 object-contain"
          />
          <div>
            <h2 className="text-3xl font-bold text-[var(--bone)]">
              Qwilfish Party
            </h2>
            <p className="text-xl text-[var(--bone-dim)]">
              Pass-and-play! Name a valid, unrepeated Pokémon before Qwilfish
              spikes you.
            </p>
          </div>
        </div>

        {/* Players */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="px-label inline-flex items-center gap-2 text-[var(--ball-yellow)]">
              <Users className="h-4 w-4" />
              TRAINERS ({playerNames.length}/8)
            </span>
            {playerNames.length < 8 && (
              <PxButton
                onClick={() =>
                  setPlayerNames((prev) => [
                    ...prev,
                    `Trainer ${prev.length + 1}`,
                  ])
                }
                className="!inline-flex !items-center !gap-1 !px-3 !py-1 !text-lg"
              >
                <Plus className="h-4 w-4" />
                Add Trainer
              </PxButton>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {playerNames.map((name, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={name}
                  maxLength={18}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPlayerNames((prev) =>
                      prev.map((n, i) => (i === idx ? val : n))
                    );
                  }}
                  aria-label={`Trainer ${idx + 1} name`}
                  className="px-input !py-2 !text-xl"
                />
                {playerNames.length > 2 && (
                  <PxButton
                    onClick={() =>
                      setPlayerNames((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Remove trainer"
                    className="!px-2.5 !py-2"
                  >
                    <Trash2 className="h-4 w-4" />
                  </PxButton>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Settings */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="px-label text-[var(--bone-dim)]">
              LIVES PER TRAINER
            </div>
            <div className="mt-2 flex gap-2">
              {[2, 3, 5].map((l) => (
                <PxButton
                  key={l}
                  go={startingLives === l}
                  onClick={() => setStartingLives(l)}
                  className="flex-1 !py-1.5"
                >
                  {l} ♥
                </PxButton>
              ))}
            </div>
          </div>

          <div>
            <div className="px-label text-[var(--bone-dim)]">FUSE SPEED</div>
            <div className="mt-2 flex gap-2">
              {[
                { label: '10s', val: 10 },
                { label: '15s', val: 15 },
                { label: '22s', val: 22 },
              ].map((opt) => (
                <PxButton
                  key={opt.val}
                  go={turnSeconds === opt.val}
                  onClick={() => setTurnSeconds(opt.val)}
                  className="flex-1 !py-1.5"
                >
                  {opt.label}
                </PxButton>
              ))}
            </div>
          </div>
        </div>

        <PxButton
          go
          onClick={startMatch}
          className="flex w-full items-center justify-center gap-2 !py-3 !text-2xl"
        >
          <Play className="h-5 w-5 fill-current" />
          Start Qwilfish Party
        </PxButton>
      </PxBox>
    );
  }

  if (phase === 'gameover') {
    const winner = alivePlayers[0] ?? players[0];
    const deepestPlayer = [...players].sort(
      (a, b) => b.bestRarity - a.bestRarity
    )[0];

    return (
      <PxBox className="mx-auto max-w-xl space-y-5 !p-7 text-center">
        <Crown className="mx-auto h-12 w-12 text-[var(--ball-yellow)]" />
        <h2 className="text-4xl font-bold text-[var(--bone)]">
          {winner.name} Wins!
        </h2>
        <p className="text-xl text-[var(--bone-dim)]">
          Last Trainer standing after surviving the Qwilfish spikes!
        </p>

        {deepestPlayer?.bestPokemon && (
          <PxBox well className="mx-auto max-w-sm">
            <div className="px-label text-[var(--ball-yellow)]">
              DEEPEST CUT AWARD
            </div>
            <div className="mt-2 flex items-center justify-center gap-3">
              <img
                src={getSpriteUrl(deepestPlayer.bestPokemon.id)}
                alt={deepestPlayer.bestPokemon.name}
                width={44}
                height={44}
                className="h-11 w-11 object-contain [image-rendering:pixelated]"
              />
              <div className="text-left">
                <div className="text-xl font-bold">
                  {deepestPlayer.name} — {deepestPlayer.bestPokemon.name}
                </div>
                <div className="px-label text-[var(--ball-yellow)]">
                  {deepestPlayer.bestRarity * 10}M
                </div>
              </div>
            </div>
          </PxBox>
        )}

        <div className="flex flex-wrap justify-center gap-3">
          <PxButton
            go
            onClick={startMatch}
            className="inline-flex items-center gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </PxButton>
          <PxButton onClick={() => setPhase('setup')}>Change Trainers</PxButton>
        </div>
      </PxBox>
    );
  }

  const activePlayer = players[activePlayerIdx];
  const urgent = timeLeft <= 5;
  const qwilfishScale =
    phase === 'playing'
      ? 1 + ((turnSeconds - timeLeft) / turnSeconds) * 0.25
      : 1;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Player Roster */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {players.map((p, idx) => {
          const isActive = idx === activePlayerIdx && phase === 'playing';
          const dead = p.lives <= 0;
          return (
            <PxBox
              key={p.id}
              well={!isActive}
              className={`!px-3 !py-2 ${dead ? 'opacity-40' : ''} ${
                isActive ? 'outline-2 outline-[var(--ball-yellow)]' : ''
              }`}
            >
              <div className="truncate text-lg font-bold">{p.name}</div>
              <div className="mt-1 flex items-center gap-1">
                {Array.from({ length: startingLives }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`h-4 w-4 ${
                      i < p.lives
                        ? 'fill-[#c92d35] text-[#c92d35]'
                        : 'text-[var(--bone-dim)]/30'
                    }`}
                  />
                ))}
              </div>
            </PxBox>
          );
        })}
      </div>

      {/* Main Bomb / Prompt Box */}
      <PxBox className="!p-6">
        {phase === 'spiked' ? (
          <div className="py-4 text-center">
            <Bomb className="mx-auto h-12 w-12 animate-bounce text-[#ee7a7f]" />
            <h3 className="mt-3 text-3xl font-bold text-[#ee7a7f]">
              KABOOM! {spikedPlayerName} got spiked!
            </h3>
            <p className="mt-1 text-xl text-[var(--bone-dim)]">
              Lost 1 life. Pass the device to the next Trainer!
            </p>
            <PxButton
              go
              onClick={handleNextRoundAfterSpike}
              className="mt-5"
            >
              Continue
            </PxButton>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <div>
                <span className="px-label bg-[var(--ink)] px-2.5 py-1 text-[var(--ball-yellow)]">
                  {activePlayer?.name.toUpperCase()}&apos;S TURN!
                </span>
                <h2 className="mt-3 text-3xl font-bold text-[var(--bone)]">
                  {prompt.title}
                </h2>
                {prompt.subtitle && (
                  <p className="mt-1 text-lg text-[var(--bone-dim)]">
                    {prompt.subtitle}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-col items-center">
                <img
                  src={getArtworkUrl(211)}
                  alt="Ticking Qwilfish"
                  style={{ transform: `scale(${qwilfishScale})` }}
                  className="h-20 w-20 object-contain transition-transform duration-300"
                />
                <span
                  className={`px-label mt-1 text-base ${
                    urgent ? 'animate-pulse text-[#ee7a7f]' : 'text-[var(--ball-yellow)]'
                  }`}
                >
                  {timeLeft}S
                </span>
              </div>
            </div>

            <div className="mt-5">
              <PokemonInput
                onSubmitPokemon={handleSubmitPokemon}
                errorMessage={errorMsg}
                placeholder={`${activePlayer?.name}, name a Pokémon...`}
              />
            </div>
          </>
        )}
      </PxBox>

      {/* Rally Chain */}
      {chain.length > 0 && (
        <PxBox well className="!p-3">
          <div className="px-label mb-2 text-[var(--bone-dim)]">
            USED THIS ROUND ({chain.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {chain.map((item, i) => (
              <div
                key={`${item.pokemon.id}-${i}`}
                className="inline-flex items-center gap-1.5 bg-[var(--slate)] px-2.5 py-1 text-base"
              >
                <img
                  src={getSpriteUrl(item.pokemon.id)}
                  alt=""
                  width={22}
                  height={22}
                  className="h-5 w-5 object-contain [image-rendering:pixelated]"
                />
                <span className="font-bold">{item.pokemon.name}</span>
                <TierBadge tierId={item.pokemon.rarity >= 90 ? 'krillion' : item.pokemon.rarity >= 75 ? 'abyssal' : item.pokemon.rarity >= 50 ? 'midnight' : item.pokemon.rarity >= 25 ? 'twilight' : 'surface'} size={1} />
              </div>
            ))}
          </div>
        </PxBox>
      )}
    </div>
  );
}
