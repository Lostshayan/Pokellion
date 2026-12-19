import fs from 'node:fs';
import path from 'node:path';

const TOTAL_POKEMON = 1025;
const CONCURRENCY = 30;
const OUT_PATH = path.resolve(process.cwd(), 'src/data/pokemon.json');

const STARTER_IDS = new Set([
  1, 2, 3, 4, 5, 6, 7, 8, 9, // Gen 1
  152, 153, 154, 155, 156, 157, 158, 159, 160, // Gen 2
  252, 253, 254, 255, 256, 257, 258, 259, 260, // Gen 3
  387, 388, 389, 390, 391, 392, 393, 394, 395, // Gen 4
  495, 496, 497, 498, 499, 500, 501, 502, 503, // Gen 5
  650, 651, 652, 653, 654, 655, 656, 657, 658, // Gen 6
  722, 723, 724, 725, 726, 727, 728, 729, 730, // Gen 7
  810, 811, 812, 813, 814, 815, 816, 817, 818, // Gen 8
  906, 907, 908, 909, 910, 911, 912, 913, 914, // Gen 9
]);

const ICONIC_IDS = new Set([
  25, 26, 172, // Pikachu line
  133, 134, 135, 136, 196, 197, 470, 471, 700, // Eevee + Eeveelutions
  39, 52, 54, 58, 59, 65, 68, 94, 129, 130, 131, 132, 143, 149, 150, 151, // Gen 1 icons
  212, 248, 249, 250, 251, // Gen 2 icons
  282, 302, 359, 373, 376, 382, 383, 384, // Gen 3 icons
  445, 448, 483, 484, 487, 491, 493, // Gen 4 icons
  571, 609, 635, 643, 644, // Gen 5 icons
  681, 706, 716, 717, 718, // Gen 6 icons
  778, 785, 791, 792, // Gen 7 icons
  887, 888, 889, 890, // Gen 8 icons
  959, 1000, 1007, 1008, // Gen 9 icons
]);

const FOSSIL_IDS = new Set([
  138, 139, 140, 141, 142, // Omanyte..Aerodactyl
  345, 346, 347, 348, // Lileep..Armaldo
  408, 409, 410, 411, // Cranidos..Bastiodon
  564, 565, 566, 567, // Tirtouga..Archeops
  696, 697, 698, 699, // Tyrunt..Aurorus
  880, 881, 882, 883, // Galar fossils
]);

const ULTRA_BEAST_IDS = new Set([
  793, 794, 795, 796, 797, 798, 799, 803, 804, 805, 806,
]);

const PARADOX_IDS = new Set([
  984, 985, 986, 987, 988, 989, 990, 991, 992, 993, 994, 995,
  1005, 1006, 1009, 1010, 1020, 1021, 1022, 1023,
]);

const GEN_MAP = {
  'generation-i': 1,
  'generation-ii': 2,
  'generation-iii': 3,
  'generation-iv': 4,
  'generation-v': 5,
  'generation-vi': 6,
  'generation-vii': 7,
  'generation-viii': 8,
  'generation-ix': 9,
};

function formatDisplayName(slug, speciesNameObj) {
  const en = speciesNameObj?.find((n) => n.language?.name === 'en')?.name;
  if (en) return en;
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

async function fetchJson(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.json();
    } catch (err) {
      if (i === retries - 1) throw err;
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
}

async function fetchOne(id) {
  const [poke, species] = await Promise.all([
    fetchJson(`https://pokeapi.co/api/v2/pokemon/${id}`),
    fetchJson(`https://pokeapi.co/api/v2/pokemon-species/${id}`),
  ]);

  const stats = {};
  let bst = 0;
  for (const s of poke.stats) {
    const k = s.stat.name;
    const val = s.base_stat;
    bst += val;
    if (k === 'hp') stats.hp = val;
    else if (k === 'attack') stats.atk = val;
    else if (k === 'defense') stats.def = val;
    else if (k === 'special-attack') stats.spa = val;
    else if (k === 'special-defense') stats.spd = val;
    else if (k === 'speed') stats.spe = val;
  }

  return {
    id: poke.id,
    slug: poke.name,
    name: formatDisplayName(poke.name, species.names),
    gen: GEN_MAP[species.generation?.name] || 1,
    types: poke.types.sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
    color: species.color?.name || 'gray',
    shape: species.shape?.name || 'upright',
    habitat: species.habitat?.name || null,
    isLegendary: Boolean(species.is_legendary),
    isMythical: Boolean(species.is_mythical),
    isBaby: Boolean(species.is_baby),
    evolvesFromId: species.evolves_from_species
      ? Number(species.evolves_from_species.url.split('/').filter(Boolean).pop())
      : null,
    bst,
    stats,
    height: poke.height,
    weight: poke.weight,
    abilities: poke.abilities.map((a) => a.ability.name),
  };
}

function computeRarity(p, parentSet) {
  let score = 52;

  const genBias = {
    1: -20,
    2: -10,
    3: -6,
    4: -4,
    5: 7,
    6: 6,
    7: 8,
    8: 9,
    9: 11,
  };
  score += genBias[p.gen] ?? 0;

  if (STARTER_IDS.has(p.id)) score -= 20;
  if (ICONIC_IDS.has(p.id)) score -= 24;
  if (p.isLegendary) score -= 14;
  if (p.isMythical) score -= 10;
  if (p.isBaby) score += 6;
  if (FOSSIL_IDS.has(p.id)) score += 3;
  if (ULTRA_BEAST_IDS.has(p.id)) score += 7;
  if (PARADOX_IDS.has(p.id)) score += 6;

  // Evolution stage: middle stage (evolvesFromId && is parent of another)
  const hasPrev = p.evolvesFromId !== null;
  const hasNext = parentSet.has(p.id);
  if (hasPrev && hasNext && !STARTER_IDS.has(p.id)) {
    score += 15; // Middle evolutions are notoriously forgotten!
  } else if (!hasPrev && !hasNext && !p.isLegendary && !p.isMythical) {
    score += 10; // Single-stage non-legendaries
  } else if (!hasNext && p.bst >= 530) {
    score -= 7; // Strong final forms are memorable
  }

  if (p.bst >= 580) score -= 7;
  else if (p.bst <= 460 && p.bst >= 320) score += 5;

  // Deterministic micro-variance 0..5
  const jitter = ((p.id * 2654435761) >>> 0) % 6;
  score += jitter;

  return Math.max(5, Math.min(99, Math.round(score)));
}

async function main() {
  console.log(`Fetching ${TOTAL_POKEMON} Pokemon from PokeAPI...`);
  const results = new Array(TOTAL_POKEMON);
  let nextId = 1;
  let completed = 0;

  async function worker() {
    while (true) {
      const id = nextId++;
      if (id > TOTAL_POKEMON) return;
      results[id - 1] = await fetchOne(id);
      completed++;
      if (completed % 100 === 0 || completed === TOTAL_POKEMON) {
        console.log(`Fetched ${completed}/${TOTAL_POKEMON}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  const parentSet = new Set(
    results.map((p) => p.evolvesFromId).filter((id) => id !== null)
  );

  const finalData = results.map((p) => {
    const hasPrev = p.evolvesFromId !== null;
    const hasNext = parentSet.has(p.id);
    let evoStage = 'single';
    if (hasPrev && hasNext) evoStage = 'middle';
    else if (!hasPrev && hasNext) evoStage = 'base';
    else if (hasPrev && !hasNext) evoStage = 'final';

    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      gen: p.gen,
      types: p.types,
      color: p.color,
      shape: p.shape,
      habitat: p.habitat,
      isLegendary: p.isLegendary,
      isMythical: p.isMythical,
      isBaby: p.isBaby,
      isStarter: STARTER_IDS.has(p.id),
      isFossil: FOSSIL_IDS.has(p.id),
      isUltraBeast: ULTRA_BEAST_IDS.has(p.id),
      isParadox: PARADOX_IDS.has(p.id),
      evoStage,
      bst: p.bst,
      stats: p.stats,
      height: p.height,
      weight: p.weight,
      abilities: p.abilities,
      rarity: computeRarity(p, parentSet),
    };
  });

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(finalData));
  const sizeKb = (fs.statSync(OUT_PATH).size / 1024).toFixed(1);
  console.log(`Saved ${finalData.length} Pokemon to ${OUT_PATH} (${sizeKb} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
