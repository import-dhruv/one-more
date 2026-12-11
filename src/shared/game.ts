export interface LevelDef {
  id: number;
  name: string;
  /** Clicks required inside this level. */
  goal: number;
  timeLimitSec: number;
  tagline: string;
}

export const LEVELS: readonly LevelDef[] = [
  {
    id: 1,
    name: 'Warm Up',
    goal: 100,
    timeLimitSec: 20,
    tagline: 'One hundred clicks. Twenty seconds.',
  },
  {
    id: 2,
    name: 'Momentum',
    goal: 200,
    timeLimitSec: 30,
    tagline: 'Two hundred clicks. Thirty seconds.',
  },
  {
    id: 3,
    name: 'Rhythm',
    goal: 300,
    timeLimitSec: 40,
    tagline: 'Three hundred clicks. Forty seconds.',
  },
  {
    id: 4,
    name: 'Pressure',
    goal: 400,
    timeLimitSec: 50,
    tagline: 'Four hundred clicks. Fifty seconds.',
  },
  {
    id: 5,
    name: 'Overdrive',
    goal: 500,
    timeLimitSec: 60,
    tagline: 'Five hundred clicks. One minute.',
  },
  {
    id: 6,
    name: 'Velocity',
    goal: 600,
    timeLimitSec: 70,
    tagline: 'Six hundred clicks. Seventy seconds.',
  },
  {
    id: 7,
    name: 'Frenzy',
    goal: 700,
    timeLimitSec: 80,
    tagline: 'Seven hundred clicks. Eighty seconds.',
  },
  {
    id: 8,
    name: 'Blitz',
    goal: 800,
    timeLimitSec: 90,
    tagline: 'Eight hundred clicks. Ninety seconds.',
  },
  {
    id: 9,
    name: 'Gauntlet',
    goal: 900,
    timeLimitSec: 100,
    tagline: 'Nine hundred clicks. One hundred seconds.',
  },
  {
    id: 10,
    name: 'The One',
    goal: 1_000,
    timeLimitSec: 110,
    tagline: 'One thousand clicks. One hundred ten seconds.',
  },
] as const;

/** Cumulative total clicks required to finish each level. */
export const LEVEL_TARGETS: readonly number[] = LEVELS.reduce<number[]>((acc, level) => {
  const previous = acc.length > 0 ? acc[acc.length - 1] : 0;
  acc.push(previous + level.goal);
  return acc;
}, []);

export const TARGET_CLICKS = LEVEL_TARGETS[LEVEL_TARGETS.length - 1];

export function getLevelIndexForClicks(clicks: number): number {
  for (let i = 0; i < LEVEL_TARGETS.length; i += 1) {
    if (clicks < LEVEL_TARGETS[i]) return i;
  }
  return LEVELS.length - 1;
}

export function getLevelStartClicks(index: number): number {
  return index <= 0 ? 0 : LEVEL_TARGETS[index - 1];
}

export function getLevelProgress(clicks: number, index: number): number {
  const start = getLevelStartClicks(index);
  return Math.max(0, Math.min(LEVELS[index].goal, clicks - start));
}

export interface AchievementDef {
  id: string;
  name: string;
  /** Cumulative total clicks required to unlock this level. */
  requirement: number;
  /** Clicks required inside this level. */
  goal: number;
  tagline: string;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = LEVELS.map((level, index) => ({
  id: `level_${level.id}`,
  name: level.name,
  requirement: LEVEL_TARGETS[index],
  goal: level.goal,
  tagline: level.tagline,
}));

export interface ButtonAnimationDef {
  id: string;
  name: string;
  requirement: number;
  description: string;
}

export const BUTTON_ANIMATIONS: readonly ButtonAnimationDef[] = [
  { id: 'precision', name: 'Precision Press', requirement: 0, description: 'Crisp tactile depression.' },
  { id: 'ripple', name: 'Swiss Ripple', requirement: 200, description: 'Hairline radial wave on press.' },
  { id: 'recoil', name: 'Kinetic Recoil', requirement: 600, description: 'Snappy spring rebound.' },
  { id: 'halo', name: 'Accent Halo', requirement: 1_200, description: 'Subtle luminous edge pulse.' },
  { id: 'chronograph', name: 'Chronograph Tick', requirement: 2_000, description: 'Mechanical detent rotation.' },
  { id: 'monolith', name: 'Monolith Pulse', requirement: 3_000, description: 'Deep architectural impact.' },
] as const;

export interface ThemeDef {
  id: string;
  name: string;
  requirement: number;
  isDark: boolean;
  bg: string;
  surface: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  buttonBg: string;
  buttonText: string;
  buttonBorder: string;
}

export const THEMES: readonly ThemeDef[] = [
  {
    id: 'alabaster',
    name: 'Alabaster',
    requirement: 0,
    isDark: false,
    bg: '#F8F8F6',
    surface: '#FFFFFF',
    border: 'rgba(17, 17, 17, 0.09)',
    text: '#111111',
    muted: '#6E6E73',
    accent: '#D92D20',
    accentText: '#FFFFFF',
    buttonBg: '#111111',
    buttonText: '#FAFAFA',
    buttonBorder: 'rgba(17, 17, 17, 0.14)',
  },
  {
    id: 'obsidian',
    name: 'Obsidian',
    requirement: 500,
    isDark: true,
    bg: '#0C0C0E',
    surface: '#141417',
    border: 'rgba(255, 255, 255, 0.1)',
    text: '#F5F5F7',
    muted: '#8E8E93',
    accent: '#FF453A',
    accentText: '#FFFFFF',
    buttonBg: '#F5F5F7',
    buttonText: '#0C0C0E',
    buttonBorder: 'rgba(255, 255, 255, 0.16)',
  },
  {
    id: 'swiss_red',
    name: 'Signal Vermilion',
    requirement: 1_500,
    isDark: false,
    bg: '#F7F6F3',
    surface: '#FFFFFF',
    border: 'rgba(217, 45, 32, 0.14)',
    text: '#141414',
    muted: '#6B6A67',
    accent: '#D92D20',
    accentText: '#FFFFFF',
    buttonBg: '#D92D20',
    buttonText: '#FFFFFF',
    buttonBorder: 'rgba(217, 45, 32, 0.25)',
  },
  {
    id: 'slate_ink',
    name: 'Cobalt Ink',
    requirement: 2_500,
    isDark: true,
    bg: '#0D1117',
    surface: '#161B22',
    border: 'rgba(230, 237, 243, 0.1)',
    text: '#F0F6FC',
    muted: '#8B949E',
    accent: '#2F81F7',
    accentText: '#FFFFFF',
    buttonBg: '#2F81F7',
    buttonText: '#FFFFFF',
    buttonBorder: 'rgba(47, 129, 247, 0.35)',
  },
  {
    id: 'stone',
    name: 'Architectural Stone',
    requirement: 3_500,
    isDark: false,
    bg: '#EFEFEA',
    surface: '#F9F9F6',
    border: 'rgba(28, 25, 23, 0.11)',
    text: '#1C1917',
    muted: '#696560',
    accent: '#1C1917',
    accentText: '#FAFAF9',
    buttonBg: '#1C1917',
    buttonText: '#FAFAF9',
    buttonBorder: 'rgba(28, 25, 23, 0.16)',
  },
  {
    id: 'graphite',
    name: 'Graphite Gold',
    requirement: 4_500,
    isDark: true,
    bg: '#121213',
    surface: '#1B1B1D',
    border: 'rgba(244, 244, 245, 0.09)',
    text: '#FAFAFA',
    muted: '#9A9AA0',
    accent: '#E5B84B',
    accentText: '#121213',
    buttonBg: '#E5B84B',
    buttonText: '#121213',
    buttonBorder: 'rgba(229, 184, 75, 0.3)',
  },
] as const;

export const RARE_MESSAGES: readonly string[] = [
  "You're still here?",
  'This is getting ridiculous.',
  'You have too much free time.',
  'Your dedication is concerning.',
  'One more. Seriously.',
  'You are statistically unusual.',
  'Nothing changes. Yet you continue.',
  'The counter does not care. You do.',
  'Just one more.',
  'Your index finger deserves a raise.',
  'Almost there. (Not really.)',
  'Is this meditation or stubbornness?',
  'Time passes. The number grows.',
  'You could stop. You will not.',
] as const;

export function getHighestMilestone(clicks: number): string {
  let highest = 'None';
  for (let i = 0; i < LEVELS.length; i += 1) {
    if (clicks >= LEVEL_TARGETS[i]) {
      highest = LEVELS[i].name;
    }
  }
  return highest;
}

export function getUnlockedAchievements(clicks: number): AchievementDef[] {
  return ACHIEVEMENTS.filter((a) => clicks >= a.requirement);
}

export function getUnlockedAnimations(clicks: number): ButtonAnimationDef[] {
  return BUTTON_ANIMATIONS.filter((a) => clicks >= a.requirement);
}

export function getUnlockedThemes(clicks: number): ThemeDef[] {
  return THEMES.filter((t) => clicks >= t.requirement);
}

export function formatExactPercentage(clicks: number): string {
  if (clicks <= 0) return '0.0000000%';
  if (clicks >= TARGET_CLICKS) return '100%';
  const pct = (clicks / TARGET_CLICKS) * 100;
  if (pct < 0.01) {
    return `${pct.toFixed(7)}%`;
  }
  if (pct < 1) {
    return `${pct.toFixed(5)}%`;
  }
  return `${pct.toFixed(4)}%`;
}

export function formatDuration(startedAtIso: string, completedAtIso: string): string {
  const start = new Date(startedAtIso).getTime();
  const end = new Date(completedAtIso).getTime();
  const diffSec = Math.max(0, Math.floor((end - start) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0 || days > 0) parts.push(`${hours}h`);
  if (minutes > 0 || hours > 0 || days > 0) parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);
  return parts.join(' ');
}
