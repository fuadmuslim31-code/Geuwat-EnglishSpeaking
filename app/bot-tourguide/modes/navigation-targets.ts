// Simplified version - vocabulary and pronunciation features removed
import type { GuideDashboardViewId } from '../types';
import { SPEAKING_GOALS } from '../../skill/speaking/data/goals';
import type { CefrSpeakingPhaseId } from '../../skill/speaking/data/types';

export type NavigationDashboardTarget = {
  viewId: GuideDashboardViewId;
  label: string;
  triggers: string[];
};

export type NavigationHubTarget = {
  path: string;
  label: string;
  triggers: string[];
};

export type NavigationSpeakingTargetType = 'hub' | 'phase' | 'goal';

export type NavigationSpeakingTarget = {
  path: string;
  label: string;
  triggers: string[];
  targetType: NavigationSpeakingTargetType;
  phaseId?: CefrSpeakingPhaseId;
  goalId?: string;
  shortCode?: string;
  isGenericTrigger?: boolean;
};

export type NavigationTypoRule = {
  pattern: RegExp;
  replacement: string;
};

export const DASHBOARD_VIEW_TARGETS: NavigationDashboardTarget[] = [
  {
    viewId: 'dashboard',
    label: 'Start Journey',
    triggers: ['dashboard', 'start journey', 'beranda', 'home', 'home private'],
  },
  {
    viewId: 'notifications',
    label: 'Notifications',
    triggers: ['notifications', 'notification', 'notifikasi', 'notif'],
  },
  {
    viewId: 'progress',
    label: 'Progress',
    triggers: ['progress', 'progres', 'kemajuan'],
  },
  {
    viewId: 'achievements',
    label: 'Achievements',
    triggers: ['achievements', 'achievement', 'pencapaian', 'prestasi'],
  },
  {
    viewId: 'tutorial',
    label: 'Tutorial',
    triggers: ['tutorial', 'panduan', 'guide'],
  },
  {
    viewId: 'settings',
    label: 'Settings',
    triggers: ['settings', 'setting', 'pengaturan'],
  },
  {
    viewId: 'help-support',
    label: 'Help & Support',
    triggers: ['help support', 'help', 'support', 'bantuan'],
  },
];

export const HUB_ROUTE_TARGETS: NavigationHubTarget[] = [
  {
    path: '/skill',
    label: 'Skill Hub',
    triggers: ['skill hub', 'menu skill', 'halaman skill', 'skill'],
  },
];

const SPEAKING_GOAL_TOKEN_STOPWORDS = new Set([
  'dan',
  'yang',
  'untuk',
  'dengan',
  'pada',
  'di',
  'ke',
  'dari',
  'secara',
  'lalu',
  'agar',
  'saat',
  'dalam',
]);

const normalizeNavigationTrigger = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9/\-\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const buildSpeakingGoalCompactTrigger = (goalText: string): string => {
  const tokens = normalizeNavigationTrigger(goalText)
    .split(' ')
    .filter((token) => token.length > 2 && !SPEAKING_GOAL_TOKEN_STOPWORDS.has(token));

  return tokens.slice(0, 6).join(' ').trim();
};

const dedupeNonEmpty = (items: string[]): string[] => {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const normalized = normalizeNavigationTrigger(item);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(normalized);
  }
  return out;
};

// Grammar routes removed - keeping empty array for compatibility
export const GRAMMAR_ROUTE_TARGETS: any[] = [];

export const SPEAKING_HUB_TARGET: NavigationSpeakingTarget = {
  path: '/skill/speaking',
  label: 'Speaking Roadmap',
  targetType: 'hub',
  isGenericTrigger: true,
  triggers: [
    'speaking',
    'roadmap speaking',
    'speaking roadmap',
    'latihan speaking',
    'cefr speaking',
    'speaking a1',
  ],
};

export const SPEAKING_PHASE_TARGETS: NavigationSpeakingTarget[] = [
  {
    path: '/skill/speaking?phase=cefr-a1-1',
    label: 'Survival Response',
    targetType: 'phase',
    phaseId: 'cefr-a1-1',
    triggers: [
      'phase a1.1',
      'phase a1 1',
      'cefr a1 1',
      'cefr-a1-1',
      'survival response',
      'respons survival',
    ],
  },
  {
    path: '/skill/speaking?phase=cefr-a1-2',
    label: 'Identity and Daily Needs',
    targetType: 'phase',
    phaseId: 'cefr-a1-2',
    triggers: [
      'phase a1.2',
      'phase a1 2',
      'cefr a1 2',
      'cefr-a1-2',
      'identity and daily needs',
      'identitas kebutuhan harian',
    ],
  },
  {
    path: '/skill/speaking?phase=cefr-a1-3',
    label: 'Simple Transaction and Direction',
    targetType: 'phase',
    phaseId: 'cefr-a1-3',
    triggers: [
      'phase a1.3',
      'phase a1 3',
      'cefr a1 3',
      'cefr-a1-3',
      'simple transaction and direction',
      'transaksi sederhana arah',
    ],
  },
];

export const SPEAKING_GOAL_TARGETS: NavigationSpeakingTarget[] = SPEAKING_GOALS.map((goal) => {
  const shortCode = (goal.id.match(/g\d{2}$/i)?.[0] ?? '').toLowerCase();
  const fullGoalId = goal.id.toLowerCase();
  const compact = buildSpeakingGoalCompactTrigger(goal.goal);

  return {
    path: `/skill/speaking/cefr-a1/${goal.id}`,
    label: goal.goal,
    targetType: 'goal',
    phaseId: goal.phaseId,
    goalId: goal.id,
    shortCode: shortCode || undefined,
    triggers: dedupeNonEmpty([
      fullGoalId,
      shortCode,
      goal.goal,
      compact,
      `${goal.phaseId} ${shortCode}`,
      `${goal.phaseId} ${goal.goal}`,
    ]),
  };
});

export const SPEAKING_ROUTE_TARGETS: NavigationSpeakingTarget[] = [
  SPEAKING_HUB_TARGET,
  ...SPEAKING_PHASE_TARGETS,
  ...SPEAKING_GOAL_TARGETS,
];

// Pronunciation and Vocabulary removed - keeping empty arrays for compatibility
export const PRONUNCIATION_ROUTE_TARGETS: any[] = [];
export const VOCABULARY_ROUTE_TARGETS: any[] = [];

export const LOGOUT_TRIGGERS = ['logout', 'log out', 'sign out', 'keluar akun'];

export const NAVIGATION_TYPO_RULES: NavigationTypoRule[] = [
  { pattern: /\bnotifkasi\b/g, replacement: 'notifikasi' },
  { pattern: /\bnotifiksi\b/g, replacement: 'notifikasi' },
  { pattern: /\bachievment\b/g, replacement: 'achievement' },
  { pattern: /\bseting\b/g, replacement: 'setting' },
  { pattern: /\bspeking\b/g, replacement: 'speaking' },
  { pattern: /\bsurvival respon\b/g, replacement: 'survival response' },
  { pattern: /\bidentitiy\b/g, replacement: 'identity' },
  { pattern: /\btransction\b/g, replacement: 'transaction' },
  { pattern: /\bdirrection\b/g, replacement: 'direction' },
];

export const applyNavigationTypoRules = (query: string): string =>
  NAVIGATION_TYPO_RULES.reduce((acc, rule) => acc.replace(rule.pattern, rule.replacement), query);
