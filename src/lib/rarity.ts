import type { DepthTier, RoundAnswer } from '@/types/pokemon';

export const DEPTH_TIERS: DepthTier[] = [
  {
    id: 'krillion',
    label: 'One in a Krillion',
    zone: 'Legendary Horizon',
    minRarity: 90,
    colorClass: 'text-amber-300',
    badgeClass: 'bg-amber-400/20 border-amber-300/70 text-amber-100',
    glowColor: 'rgba(251, 191, 36, 0.5)',
    emoji: '★',
  },
  {
    id: 'abyssal',
    label: 'Ultra Rare',
    zone: 'Mythic Wilds',
    minRarity: 75,
    colorClass: 'text-fuchsia-300',
    badgeClass: 'bg-fuchsia-500/20 border-fuchsia-400/60 text-fuchsia-100',
    glowColor: 'rgba(232, 121, 249, 0.42)',
    emoji: '◆',
  },
  {
    id: 'midnight',
    label: 'Rare Encounter',
    zone: 'Hidden Grotto',
    minRarity: 50,
    colorClass: 'text-emerald-300',
    badgeClass: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100',
    glowColor: 'rgba(52, 211, 153, 0.35)',
    emoji: '●',
  },
  {
    id: 'twilight',
    label: 'Uncommon',
    zone: 'Route Trail',
    minRarity: 25,
    colorClass: 'text-sky-300',
    badgeClass: 'bg-sky-500/20 border-sky-400/50 text-sky-100',
    glowColor: 'rgba(56, 189, 248, 0.3)',
    emoji: '▲',
  },
  {
    id: 'surface',
    label: 'Common Sighting',
    zone: 'Tall Grass',
    minRarity: 0,
    colorClass: 'text-lime-200',
    badgeClass: 'bg-lime-500/15 border-lime-400/40 text-lime-100',
    glowColor: 'rgba(163, 230, 53, 0.25)',
    emoji: '•',
  },
];

export const MISS_TIER: DepthTier = {
  id: 'surface',
  label: 'Fled into Tall Grass',
  zone: 'Route',
  minRarity: 0,
  colorClass: 'text-rose-300',
  badgeClass: 'bg-rose-500/20 border-rose-400/50 text-rose-100',
  glowColor: 'rgba(251, 113, 133, 0.3)',
  emoji: '—',
};

export function getDepthTier(rarity: number, valid = true): DepthTier {
  if (!valid) return MISS_TIER;
  for (const tier of DEPTH_TIERS) {
    if (rarity >= tier.minRarity) return tier;
  }
  return DEPTH_TIERS[DEPTH_TIERS.length - 1];
}

// Krillion math: 1 rarity point = 10 meters (max 1,000m per prompt, 7,000m total)
export function getDepthMeters(rarity: number, valid = true): number {
  if (!valid || rarity <= 0) return 0;
  return Math.round(rarity * 10);
}

export function calculatePoints(rarity: number, valid: boolean): number {
  if (!valid) return 0;
  return rarity;
}

export function getCrowdPercent(rarity: number): string {
  const pct = Math.max(0.2, Math.pow((100 - rarity) / 100, 1.7) * 65);
  return pct < 1 ? `${pct.toFixed(1)}%` : `${Math.round(pct)}%`;
}

export function getOverallDiveRank(totalDepth: number, maxRounds = 7): {
  title: string;
  subtitle: string;
} {
  const avg = totalDepth / maxRounds;
  if (avg >= 850) {
    return {
      title: 'One in a Krillion',
      subtitle: 'Reached the ocean floor',
    };
  }
  if (avg >= 700) {
    return {
      title: 'Deep Cut Diver',
      subtitle: 'True Pokédex deep-diver',
    };
  }
  if (avg >= 500) {
    return {
      title: 'Midnight Explorer',
      subtitle: 'Swimming far below the crowd',
    };
  }
  if (avg >= 300) {
    return {
      title: 'Schooler',
      subtitle: 'Moving past the obvious picks',
    };
  }
  return {
    title: 'Plankton',
    subtitle: 'Floating near the sunlit surface',
  };
}

export function buildShareText(dateKey: string, answers: RoundAnswer[]): string {
  const totalDepth = answers.reduce((sum, a) => sum + a.depthMeters, 0);
  const emojis = answers.map((a) => a.tier.emoji).join('');
  const deepest = answers.reduce(
    (best, a) => (a.depthMeters > best.depthMeters ? a : best),
    answers[0]
  );

  const lines = [
    `🦐 PokéKrillion — ${dateKey}`,
    `Depth: ${totalDepth.toLocaleString()}m / ${(answers.length * 1000).toLocaleString()}m`,
    emojis,
  ];
  if (deepest && deepest.valid && deepest.pokemon) {
    lines.push(
      `Deepest: ${deepest.pokemon.name} (${deepest.depthMeters}m • ${deepest.tier.label})`
    );
  }
  return lines.join('\n');
}
