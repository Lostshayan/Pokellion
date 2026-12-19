export type EvoStage = 'single' | 'base' | 'middle' | 'final';

export interface PokemonStats {
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}

export interface Pokemon {
  id: number;
  slug: string;
  name: string;
  gen: number;
  types: string[];
  color: string;
  shape: string;
  habitat: string | null;
  isLegendary: boolean;
  isMythical: boolean;
  isBaby: boolean;
  isStarter: boolean;
  isFossil: boolean;
  isUltraBeast: boolean;
  isParadox: boolean;
  evoStage: EvoStage;
  bst: number;
  stats: PokemonStats;
  height: number; // decimeters (10 = 1.0m)
  weight: number; // hectograms (10 = 1.0kg)
  abilities: string[];
  rarity: number; // 5..99 (higher = rarer / deeper)
}

export type PromptCategory =
  | 'Type'
  | 'Region'
  | 'Biology'
  | 'Stats'
  | 'Lore'
  | 'Trait';

export interface PromptDef {
  id: string;
  title: string;
  subtitle?: string;
  category: PromptCategory;
  match: (p: Pokemon) => boolean;
}

export type DepthTierId =
  | 'surface'
  | 'twilight'
  | 'midnight'
  | 'abyssal'
  | 'krillion';

export interface DepthTier {
  id: DepthTierId;
  label: string;
  zone: string;
  minRarity: number;
  colorClass: string;
  badgeClass: string;
  glowColor: string;
  emoji: string;
}

export interface RoundAnswer {
  promptId: string;
  promptTitle: string;
  category: PromptCategory;
  pokemon: Pokemon | null; // null if timed out / skipped
  valid: boolean;
  rarity: number; // 0 if invalid/skipped
  points: number;
  depthMeters: number;
  tier: DepthTier;
  timeTakenMs: number;
  topExamples: Pokemon[]; // 3 deepest valid answers + 1 surface example
  surfaceExample: Pokemon | null;
}

export interface DailySaveState {
  dateKey: string;
  completed: boolean;
  currentIndex: number;
  answers: Array<{
    promptId: string;
    pokemonId: number | null;
    valid: boolean;
    rarity: number;
    points: number;
    timeTakenMs: number;
  }>;
  totalPoints: number;
  avgRarity: number;
}
