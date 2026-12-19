import { ALL_POKEMON } from '@/lib/pokemon-db';
import type { Pokemon, PromptDef } from '@/types/pokemon';

export const PROMPT_BANK: PromptDef[] = [
  // TYPE
  {
    id: 'dual-fire',
    title: 'A Dual-Type Fire Pokémon',
    subtitle: 'Has Fire plus one other type',
    category: 'Type',
    match: (p) => p.types.includes('fire') && p.types.length === 2,
  },
  {
    id: 'pure-water',
    title: 'A Pure Water-Type Pokémon',
    subtitle: 'Only Water type, no secondary type',
    category: 'Type',
    match: (p) => p.types.length === 1 && p.types[0] === 'water',
  },
  {
    id: 'bug-not-flying',
    title: 'A Bug-Type that is NOT Flying',
    subtitle: 'Bugs without the Flying type',
    category: 'Type',
    match: (p) => p.types.includes('bug') && !p.types.includes('flying'),
  },
  {
    id: 'dragon-non-legend',
    title: 'A Non-Legendary Dragon-Type',
    subtitle: 'Dragon type, excluding Legendaries & Mythicals',
    category: 'Type',
    match: (p) =>
      p.types.includes('dragon') && !p.isLegendary && !p.isMythical,
  },
  {
    id: 'ghost-type',
    title: 'Any Ghost-Type Pokémon',
    subtitle: 'Primary or secondary Ghost type',
    category: 'Type',
    match: (p) => p.types.includes('ghost'),
  },
  {
    id: 'ice-type',
    title: 'Any Ice-Type Pokémon',
    subtitle: 'Primary or secondary Ice type',
    category: 'Type',
    match: (p) => p.types.includes('ice'),
  },
  {
    id: 'steel-not-gen1',
    title: 'A Steel-Type introduced after Gen 1',
    subtitle: 'Gen 2–9 Steel types',
    category: 'Type',
    match: (p) => p.types.includes('steel') && p.gen > 1,
  },
  {
    id: 'fairy-not-pink',
    title: 'A Fairy-Type that is NOT Pink',
    subtitle: 'Fairy type with any color other than pink',
    category: 'Type',
    match: (p) => p.types.includes('fairy') && p.color !== 'pink',
  },
  {
    id: 'poison-dual',
    title: 'A Dual-Type Poison Pokémon',
    subtitle: 'Poison plus another type',
    category: 'Type',
    match: (p) => p.types.includes('poison') && p.types.length === 2,
  },
  {
    id: 'electric-non-yellow',
    title: 'An Electric-Type that is NOT Yellow',
    subtitle: 'Electric type with any color other than yellow',
    category: 'Type',
    match: (p) => p.types.includes('electric') && p.color !== 'yellow',
  },
  {
    id: 'psychic-dark-weak',
    title: 'A Pure Psychic-Type Pokémon',
    subtitle: 'Only Psychic type, no secondary type',
    category: 'Type',
    match: (p) => p.types.length === 1 && p.types[0] === 'psychic',
  },
  {
    id: 'fighting-type',
    title: 'Any Fighting-Type Pokémon',
    subtitle: 'Primary or secondary Fighting type',
    category: 'Type',
    match: (p) => p.types.includes('fighting'),
  },
  {
    id: 'ground-not-rock',
    title: 'A Ground-Type that is NOT Rock',
    subtitle: 'Ground type without Rock',
    category: 'Type',
    match: (p) => p.types.includes('ground') && !p.types.includes('rock'),
  },
  {
    id: 'flying-not-normal',
    title: 'A Flying-Type that is NOT Normal',
    subtitle: 'Flying type without Normal',
    category: 'Type',
    match: (p) => p.types.includes('flying') && !p.types.includes('normal'),
  },

  // REGION / GENERATION
  {
    id: 'gen2-johto',
    title: 'A Johto Pokémon (Gen 2)',
    subtitle: 'Dex #152–251',
    category: 'Region',
    match: (p) => p.gen === 2,
  },
  {
    id: 'gen3-hoenn',
    title: 'A Hoenn Pokémon (Gen 3)',
    subtitle: 'Dex #252–386',
    category: 'Region',
    match: (p) => p.gen === 3,
  },
  {
    id: 'gen4-sinnoh',
    title: 'A Sinnoh Pokémon (Gen 4)',
    subtitle: 'Dex #387–493',
    category: 'Region',
    match: (p) => p.gen === 4,
  },
  {
    id: 'gen5-unova',
    title: 'An Unova Pokémon (Gen 5)',
    subtitle: 'Dex #494–649',
    category: 'Region',
    match: (p) => p.gen === 5,
  },
  {
    id: 'gen6-kalos',
    title: 'A Kalos Pokémon (Gen 6)',
    subtitle: 'Dex #650–721',
    category: 'Region',
    match: (p) => p.gen === 6,
  },
  {
    id: 'gen7-alola',
    title: 'An Alola Pokémon (Gen 7)',
    subtitle: 'Dex #722–809',
    category: 'Region',
    match: (p) => p.gen === 7,
  },
  {
    id: 'gen8-galar',
    title: 'A Galar or Hisui Pokémon (Gen 8)',
    subtitle: 'Dex #810–905',
    category: 'Region',
    match: (p) => p.gen === 8,
  },
  {
    id: 'gen9-paldea',
    title: 'A Paldea Pokémon (Gen 9)',
    subtitle: 'Dex #906–1025',
    category: 'Region',
    match: (p) => p.gen === 9,
  },
  {
    id: 'gen1-non-starter',
    title: 'A Kanto (Gen 1) Non-Starter, Non-Legendary',
    subtitle: 'Gen 1 excluding starters & Legendaries/Mythicals',
    category: 'Region',
    match: (p) =>
      p.gen === 1 && !p.isStarter && !p.isLegendary && !p.isMythical,
  },

  // BIOLOGY (Color, Shape, Weight, Height, Evolution)
  {
    id: 'middle-evo',
    title: 'A Middle-Stage Evolution',
    subtitle: 'Evolves from something AND evolves into something',
    category: 'Biology',
    match: (p) => p.evoStage === 'middle',
  },
  {
    id: 'single-stage',
    title: 'A Single-Stage Pokémon (Never Evolves)',
    subtitle: 'No pre-evolution and no evolution',
    category: 'Biology',
    match: (p) => p.evoStage === 'single' && !p.isLegendary && !p.isMythical,
  },
  {
    id: 'heavy-200kg',
    title: 'A Heavyweight Pokémon (200+ kg)',
    subtitle: 'Weighs at least 200.0 kg',
    category: 'Biology',
    match: (p) => p.weight >= 2000,
  },
  {
    id: 'tiny-under-half-m',
    title: 'A Tiny Pokémon (0.5m or shorter)',
    subtitle: 'Height ≤ 0.5 meters',
    category: 'Biology',
    match: (p) => p.height <= 5,
  },
  {
    id: 'tall-over-2m',
    title: 'A Giant Pokémon (2.0m or taller)',
    subtitle: 'Height ≥ 2.0 meters',
    category: 'Biology',
    match: (p) => p.height >= 20,
  },
  {
    id: 'color-purple',
    title: 'A Purple Pokémon',
    subtitle: 'Official Pokédex color: Purple',
    category: 'Biology',
    match: (p) => p.color === 'purple',
  },
  {
    id: 'color-green',
    title: 'A Green Pokémon',
    subtitle: 'Official Pokédex color: Green',
    category: 'Biology',
    match: (p) => p.color === 'green',
  },
  {
    id: 'color-black',
    title: 'A Black Pokémon',
    subtitle: 'Official Pokédex color: Black',
    category: 'Biology',
    match: (p) => p.color === 'black',
  },
  {
    id: 'color-white',
    title: 'A White Pokémon',
    subtitle: 'Official Pokédex color: White',
    category: 'Biology',
    match: (p) => p.color === 'white',
  },
  {
    id: 'shape-fish',
    title: 'A Fish / Finned Pokémon',
    subtitle: 'Pokédex body shape: Fish',
    category: 'Biology',
    match: (p) => p.shape === 'fish',
  },
  {
    id: 'shape-quadruped',
    title: 'A Four-Legged (Quadruped) Pokémon',
    subtitle: 'Pokédex body shape: Quadruped',
    category: 'Biology',
    match: (p) => p.shape === 'quadruped',
  },
  {
    id: 'shape-ball',
    title: 'A Round / Ball-Shaped Pokémon',
    subtitle: 'Pokédex body shape: Ball',
    category: 'Biology',
    match: (p) => p.shape === 'ball',
  },
  {
    id: 'shape-wings',
    title: 'A Winged Pokémon',
    subtitle: 'Pokédex body shape: Wings',
    category: 'Biology',
    match: (p) => p.shape === 'wings',
  },

  // STATS
  {
    id: 'speed-110',
    title: 'A Speedster (Base Speed ≥ 110)',
    subtitle: 'Base Speed stat of 110 or higher',
    category: 'Stats',
    match: (p) => p.stats.spe >= 110,
  },
  {
    id: 'slow-35',
    title: 'A Slowpoke (Base Speed ≤ 35)',
    subtitle: 'Base Speed stat of 35 or lower',
    category: 'Stats',
    match: (p) => p.stats.spe <= 35,
  },
  {
    id: 'hp-110',
    title: 'A Tanky Pokémon (Base HP ≥ 110)',
    subtitle: 'Base HP stat of 110 or higher',
    category: 'Stats',
    match: (p) => p.stats.hp >= 110,
  },
  {
    id: 'atk-120',
    title: 'A Physical Powerhouse (Base Attack ≥ 120)',
    subtitle: 'Base Attack stat of 120 or higher',
    category: 'Stats',
    match: (p) => p.stats.atk >= 120,
  },
  {
    id: 'spa-120',
    title: 'A Special Attacker (Base Sp. Atk ≥ 120)',
    subtitle: 'Base Special Attack stat of 120 or higher',
    category: 'Stats',
    match: (p) => p.stats.spa >= 120,
  },
  {
    id: 'def-120',
    title: 'An Iron Wall (Base Defense ≥ 120)',
    subtitle: 'Base Defense stat of 120 or higher',
    category: 'Stats',
    match: (p) => p.stats.def >= 120,
  },
  {
    id: 'bst-under-300',
    title: 'A Weakling (Base Stat Total ≤ 300)',
    subtitle: 'BST of 300 or lower',
    category: 'Stats',
    match: (p) => p.bst <= 300,
  },
  {
    id: 'bst-exact-500-plus',
    title: 'A Non-Legendary with BST ≥ 530',
    subtitle: 'Strong non-Legendary/non-Mythical Pokémon',
    category: 'Stats',
    match: (p) => p.bst >= 530 && !p.isLegendary && !p.isMythical,
  },

  // LORE & SPECIAL GROUPS
  {
    id: 'baby-pokemon',
    title: 'A Baby Pokémon',
    subtitle: 'Official Baby Pokémon (Pichu, Togepi, etc.)',
    category: 'Lore',
    match: (p) => p.isBaby,
  },
  {
    id: 'fossil-pokemon',
    title: 'A Fossil Pokémon',
    subtitle: 'Revived from a fossil',
    category: 'Lore',
    match: (p) => p.isFossil,
  },
  {
    id: 'ultra-beast-or-paradox',
    title: 'An Ultra Beast or Paradox Pokémon',
    subtitle: 'From Ultra Space or another timeline',
    category: 'Lore',
    match: (p) => p.isUltraBeast || p.isParadox,
  },
  {
    id: 'mythical-pokemon',
    title: 'A Mythical Pokémon',
    subtitle: 'Event / Mythical species',
    category: 'Lore',
    match: (p) => p.isMythical,
  },
  {
    id: 'legendary-not-gen1',
    title: 'A Legendary Pokémon from Gen 2–9',
    subtitle: 'Excludes Articuno, Zapdos, Moltres, Mewtwo',
    category: 'Lore',
    match: (p) => p.isLegendary && p.gen > 1,
  },
  {
    id: 'starter-middle',
    title: 'A Middle-Stage Starter Evolution',
    subtitle: 'e.g., Ivysaur, Grovyle, Raboot...',
    category: 'Lore',
    match: (p) => p.isStarter && p.evoStage === 'middle',
  },

  // TRAITS / ABILITIES / NAMES
  {
    id: 'ability-levitate',
    title: 'A Pokémon with the Levitate Ability',
    subtitle: 'Can have Levitate',
    category: 'Trait',
    match: (p) => p.abilities.includes('levitate'),
  },
  {
    id: 'ability-intimidate',
    title: 'A Pokémon with the Intimidate Ability',
    subtitle: 'Can have Intimidate',
    category: 'Trait',
    match: (p) => p.abilities.includes('intimidate'),
  },
  {
    id: 'ability-sturdy',
    title: 'A Pokémon with the Sturdy Ability',
    subtitle: 'Can have Sturdy',
    category: 'Trait',
    match: (p) => p.abilities.includes('sturdy'),
  },
  {
    id: 'ability-swift-swim',
    title: 'A Pokémon with the Swift Swim Ability',
    subtitle: 'Can have Swift Swim',
    category: 'Trait',
    match: (p) => p.abilities.includes('swift-swim'),
  },
  {
    id: 'starts-with-z-or-x-or-q',
    title: 'Starts with Q, X, or Z',
    subtitle: 'First letter of name is Q, X, or Z',
    category: 'Trait',
    match: (p) => /^[qxz]/i.test(p.name),
  },
  {
    id: 'starts-with-k',
    title: 'Starts with the letter K',
    subtitle: 'First letter of name is K',
    category: 'Trait',
    match: (p) => /^k/i.test(p.name),
  },
  {
    id: 'two-word-name',
    title: 'A Pokémon with a Multi-Word or Hyphenated Name',
    subtitle: 'e.g., Mr. Mime, Ho-Oh, Iron Valiant',
    category: 'Trait',
    match: (p) => /[\s\-]/.test(p.name),
  },
  {
    id: 'name-10-plus',
    title: 'A Long-Named Pokémon (10+ characters)',
    subtitle: 'Name has at least 10 characters',
    category: 'Trait',
    match: (p) => p.name.length >= 10,
  },
  {
    id: 'name-4-or-less',
    title: 'A Short-Named Pokémon (4 characters or fewer)',
    subtitle: 'e.g., Mew, Muk, Aron, Snom',
    category: 'Trait',
    match: (p) => p.name.length <= 4,
  },
];

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailyPrompts(dateKey: string, count = 7): PromptDef[] {
  const rand = mulberry32(hashSeed(`pokekrillion-${dateKey}`));
  const pool = [...PROMPT_BANK];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // Pick up to `count` prompts while trying to maximize category diversity
  const picked: PromptDef[] = [];
  const usedCats = new Set<string>();

  for (const p of pool) {
    if (picked.length >= count) break;
    if (!usedCats.has(p.category)) {
      picked.push(p);
      usedCats.add(p.category);
    }
  }
  for (const p of pool) {
    if (picked.length >= count) break;
    if (!picked.includes(p)) {
      picked.push(p);
    }
  }
  return picked;
}

export function getRandomPrompt(excludeIds: Set<string>): PromptDef {
  const available = PROMPT_BANK.filter((p) => !excludeIds.has(p.id));
  const pool = available.length > 0 ? available : PROMPT_BANK;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getValidMatches(prompt: PromptDef): Pokemon[] {
  return ALL_POKEMON.filter(prompt.match).sort((a, b) => b.rarity - a.rarity);
}
