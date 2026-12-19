import rawPokemon from '@/data/pokemon.json';
import type { Pokemon } from '@/types/pokemon';

export const ALL_POKEMON: Pokemon[] = rawPokemon as Pokemon[];

export function normalizeName(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/♀/g, ' f')
    .replace(/♂/g, ' m')
    .replace(/['’.:\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const byId = new Map<number, Pokemon>();
const byNormalized = new Map<string, Pokemon>();
const searchIndex: Array<{ pokemon: Pokemon; normName: string; normSlug: string }> = [];

for (const p of ALL_POKEMON) {
  byId.set(p.id, p);
  const normName = normalizeName(p.name);
  const normSlug = normalizeName(p.slug);
  byNormalized.set(normName, p);
  byNormalized.set(normSlug, p);
  // Also allow compact without spaces (e.g. "mrmime", "hooh")
  byNormalized.set(normName.replace(/\s+/g, ''), p);
  searchIndex.push({ pokemon: p, normName, normSlug });
}

// Common aliases
const ALIASES: Record<string, number> = {
  'nidoran': 29,
  'nidoran female': 29,
  'nidoran male': 32,
  'mr mime': 122,
  'mime jr': 439,
  'mr rime': 866,
  'type null': 772,
  'jangmo o': 782,
  'hakamo o': 783,
  'kommo o': 784,
  'tapu koko': 785,
  'tapu lele': 786,
  'tapu bulu': 787,
  'tapu fini': 788,
  'chi yu': 1004,
  'chien pao': 1002,
  'ting lu': 1003,
  'wo chien': 1001,
};

for (const [alias, id] of Object.entries(ALIAS_MAP_SAFE(ALIASES))) {
  const p = byId.get(id);
  if (p) byNormalized.set(alias, p);
}

function ALIAS_MAP_SAFE(map: Record<string, number>) {
  return map;
}

export function getPokemonById(id: number): Pokemon | undefined {
  return byId.get(id);
}

export function findPokemonByInput(input: string): Pokemon | undefined {
  const norm = normalizeName(input);
  if (!norm) return undefined;
  return byNormalized.get(norm) || byNormalized.get(norm.replace(/\s+/g, ''));
}

export function searchPokemon(query: string, limit = 8): Pokemon[] {
  const norm = normalizeName(query);
  if (!norm) return [];

  const startsWith: Pokemon[] = [];
  const contains: Pokemon[] = [];

  for (const entry of searchIndex) {
    if (entry.normName.startsWith(norm) || entry.normSlug.startsWith(norm)) {
      startsWith.push(entry.pokemon);
    } else if (entry.normName.includes(norm) || entry.normSlug.includes(norm)) {
      contains.push(entry.pokemon);
    }
  }

  return [...startsWith, ...contains].slice(0, limit);
}

export function getArtworkUrl(id: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
}

export function getAnimatedSpriteUrl(id: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${id}.gif`;
}

export function getSpriteUrl(id: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
}
