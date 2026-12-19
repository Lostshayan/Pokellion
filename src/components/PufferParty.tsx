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
import { getArtworkUrl, getSpriteUrl } from '@/lib/pokemon-db';
import { PROMPT_BANK, getValidMatches } from '@/lib/prompts';
import { getDepthTier } from '@/lib/rarity';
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
  // Ensure plenty of valid answers for a multiplayer rally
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

  // Countdown tick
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
      <div className="space-y-6 rounded-3xl border border-cyan-400/25 bg-slate-900/80 p-6 shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-4">
          <img
            src={getArtworkUrl(211)}
            alt="Qwilfish"
            className="h-16 w-16 shrink-0 object-contain drop-shadow-[0_4px_12px_rgba(34,211,238,0.35)]"
          />
          <div>
            <h2 className="text-2xl font-black text-white">Qwilfish Party</h2>
            <p className="text-sm text-slate-300">
              Pass-and-play! Name a valid, unrepeated Pokémon before the
              ticking Qwilfish spikes you.
            </p>
          </div>
        </div>

        {/* Players */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-cyan-300 uppercase">
              <Users className="h-4 w-4" />
              Trainers ({playerNames.length}/8)
            </span>
            {playerNames.length < 8 && (
              <button
                type="button"
                onClick={() =>
                  setPlayerNames((prev) => [
                    ...prev,
                    `Trainer ${prev.length + 1}`,
                  ])
                }
                className="inline-flex items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-400/15 px-3 py-1 text-xs font-bold text-cyan-200 hover:bg-cyan-400/25"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Trainer
              </button>
            )}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {playerNames.map((name, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2"
              >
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
                  className="w-full bg-transparent text-sm font-semibold text-white focus:outline-none"
                />
                {playerNames.length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      setPlayerNames((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Remove trainer"
                    className="text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Settings */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold tracking-wider text-slate-400 uppercase">
              Lives per Trainer
            </label>
            <div className="mt-2 flex gap-2">
              {[2, 3, 5].map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setStartingLives(l)}
                  className={`flex-1 rounded-xl border py-2 text-sm font-bold transition ${
                    startingLives === l
                      ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                      : 'border-white/10 bg-slate-950/50 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  {l} ❤️
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold tracking-wider text-slate-400 uppercase">
              Fuse Speed
            </label>
            <div className="mt-2 flex gap-2">
              {[
                { label: '10s Fast', val: 10 },
                { label: '15s Normal', val: 15 },
                { label: '22s Chill', val: 22 },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setTurnSeconds(opt.val)}
                  className={`flex-1 rounded-xl border py-2 text-xs font-bold transition sm:text-sm ${
                    turnSeconds === opt.val
                      ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                      : 'border-white/10 bg-slate-950/50 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={startMatch}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 py-3.5 text-base font-black text-slate-950 shadow-lg transition hover:brightness-110 active:scale-[0.99]"
        >
          <Play className="h-5 w-5 fill-current" />
          Start Qwilfish Party
        </button>
      </div>
    );
  }

  if (phase === 'gameover') {
    const winner = alivePlayers[0] ?? players[0];
    const deepestPlayer = [...players].sort(
      (a, b) => b.bestRarity - a.bestRarity
    )[0];

    return (
      <div className="animate-fade-in space-y-6 rounded-3xl border border-amber-400/35 bg-slate-900/85 p-8 text-center shadow-2xl backdrop-blur-md">
        <Crown className="mx-auto h-12 w-12 text-amber-300" />
        <h2 className="text-3xl font-black text-white">
          {winner.name} Wins!
        </h2>
        <p className="text-sm text-slate-300">
          Last Trainer standing after surviving the Qwilfish spikes!
        </p>

        {deepestPlayer?.bestPokemon && (
          <div className="mx-auto max-w-sm rounded-2xl border border-white/10 bg-slate-950/60 p-4">
            <div className="text-xs font-bold tracking-wider text-fuchsia-300 uppercase">
              Deepest Cut Award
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
                <div className="font-bold text-white">
                  {deepestPlayer.name} — {deepestPlayer.bestPokemon.name}
                </div>
                <div className="font-mono text-xs text-amber-300">
                  {deepestPlayer.bestRarity}% rarity
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={startMatch}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-3 font-bold text-slate-950 shadow-lg hover:brightness-110"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="rounded-2xl border border-white/15 bg-white/5 px-5 py-3 font-semibold text-slate-200 hover:bg-white/10"
          >
            Change Trainers
          </button>
        </div>
      </div>
    );
  }

  const activePlayer = players[activePlayerIdx];
  const urgent = timeLeft <= 5;
  const qwilfishScale =
    phase === 'playing' ? 1 + ((turnSeconds - timeLeft) / turnSeconds) * 0.28 : 1;

  return (
    <div className="space-y-5">
      {/* Player Roster */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {players.map((p, idx) => {
          const isActive = idx === activePlayerIdx && phase === 'playing';
          const dead = p.lives <= 0;
          return (
            <div
              key={p.id}
              className={`rounded-2xl border px-3 py-2.5 transition-all ${
                dead
                  ? 'border-white/5 bg-slate-950/40 opacity-45'
                  : isActive
                    ? 'border-amber-300 bg-amber-400/15 ring-2 ring-amber-300/40'
                    : 'border-white/10 bg-slate-900/60'
              }`}
            >
              <div className="truncate text-sm font-bold text-white">
                {p.name}
              </div>
              <div className="mt-1 flex items-center gap-1">
                {Array.from({ length: startingLives }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`h-3.5 w-3.5 ${
                      i < p.lives
                        ? 'fill-rose-400 text-rose-400'
                        : 'text-slate-600'
                    }`}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Bomb / Prompt Card */}
      <div className="rounded-3xl border border-cyan-400/25 bg-gradient-to-br from-slate-900/90 to-slate-950/90 p-6 shadow-2xl backdrop-blur-md">
        {phase === 'spiked' ? (
          <div className="py-4 text-center">
            <Bomb className="mx-auto h-12 w-12 text-rose-400 animate-bounce" />
            <h3 className="mt-3 text-2xl font-black text-rose-200">
              KABOOM! {spikedPlayerName} got spiked!
            </h3>
            <p className="mt-1 text-sm text-slate-300">
              Lost 1 life. Pass the device to the next Trainer!
            </p>
            <button
              type="button"
              onClick={handleNextRoundAfterSpike}
              className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-3 font-bold text-slate-950 shadow-lg hover:brightness-110"
            >
              Next Round
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <div>
                <span className="rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-200">
                  {activePlayer?.name}&apos;s Turn!
                </span>
                <h2 className="mt-3 text-2xl font-black text-white sm:text-3xl">
                  {prompt.title}
                </h2>
                {prompt.subtitle && (
                  <p className="mt-1 text-sm text-slate-400">
                    {prompt.subtitle}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-col items-center">
                <img
                  src={getArtworkUrl(211)}
                  alt="Ticking Qwilfish"
                  style={{ transform: `scale(${qwilfishScale})` }}
                  className={`h-20 w-20 object-contain transition-transform duration-300 ${
                    urgent ? 'drop-shadow-[0_0_18px_rgba(251,113,133,0.8)]' : ''
                  }`}
                />
                <span
                  className={`mt-1 font-mono text-lg font-black ${
                    urgent ? 'text-rose-400 animate-pulse' : 'text-cyan-300'
                  }`}
                >
                  {timeLeft}s
                </span>
              </div>
            </div>

            <div className="mt-6">
              <PokemonInput
                onSubmitPokemon={handleSubmitPokemon}
                errorMessage={errorMsg}
                placeholder={`${activePlayer?.name}, name a Pokémon...`}
              />
            </div>
          </>
        )}
      </div>

      {/* Rally Chain */}
      {chain.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
          <div className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
            Used This Round ({chain.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {chain.map((item, i) => {
              const tier = getDepthTier(item.pokemon.rarity);
              return (
                <div
                  key={`${item.pokemon.id}-${i}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-950/70 px-2.5 py-1 text-xs"
                >
                  <img
                    src={getSpriteUrl(item.pokemon.id)}
                    alt=""
                    width={22}
                    height={22}
                    className="h-5 w-5 object-contain [image-rendering:pixelated]"
                  />
                  <span className="font-bold text-white">
                    {item.pokemon.name}
                  </span>
                  <span className={`font-mono text-[10px] ${tier.colorClass}`}>
                    {item.pokemon.rarity}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
