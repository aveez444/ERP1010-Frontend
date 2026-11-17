// Goal helpers — same rules as apps/hr/performance.py so numbers here match the HR website.
import { inr, num } from './format';
import type { Goal, GoalHealth } from './types';

export const HEALTH: Record<GoalHealth, { label: string; tone: 'good' | 'warn' | 'bad' | 'info' | 'muted' }> = {
  ON_TRACK: { label: 'On track', tone: 'good' },
  AT_RISK: { label: 'At risk', tone: 'warn' },
  OFF_TRACK: { label: 'Off track', tone: 'bad' },
  DONE: { label: 'Done', tone: 'info' },
  NOT_STARTED: { label: 'Not started', tone: 'muted' },
};

/** Weighted achievement of goals that count (performance.weighted_achievement): progress capped at 120 %. */
export function weightedAchievement(goals: Pick<Goal, 'status' | 'progress' | 'weight'>[]): number | null {
  const counted = goals.filter((g) => !['CANCELLED', 'DRAFT', 'PENDING'].includes(g.status));
  if (!counted.length) return null;
  const capped = (g: { progress: string | number }) => Math.min(Number(g.progress) || 0, 120);
  const total = counted.reduce((s, g) => s + (Number(g.weight) || 0), 0);
  const value = total
    ? counted.reduce((s, g) => s + capped(g) * (Number(g.weight) || 0), 0) / total
    : counted.reduce((s, g) => s + capped(g), 0) / counted.length;
  return Math.round(value * 100) / 100;
}

/** A goal value in its own unit: ₹1,20,000 / 85% / 12 visits / Done. */
export function fmtGoalValue(goal: Pick<Goal, 'metric' | 'unit'>, value: string | number): string {
  switch (goal.metric) {
    case 'CURRENCY':
      return inr(value);
    case 'PERCENT':
    case 'MILESTONE':
      return `${num(value)}%`;
    case 'BOOLEAN':
      return Number(value) >= 1 ? 'Done' : 'Not done';
    default:
      return `${num(value)}${goal.unit ? ` ${goal.unit}` : ''}`;
  }
}

/** Can the worker update this goal by hand? (automatic goals update themselves) */
export function canUpdateByHand(goal: Pick<Goal, 'status' | 'source'>, canCheckin: boolean): boolean {
  return canCheckin && goal.status === 'ACTIVE' && (goal.source === 'MANUAL' || goal.source.startsWith('ERP_'));
}

export function groupGoals<T extends Pick<Goal, 'status'>>(goals: T[]) {
  return {
    active: goals.filter((g) => g.status === 'ACTIVE'),
    waiting: goals.filter((g) => g.status === 'PENDING' || g.status === 'DRAFT'),
    done: goals.filter((g) => g.status === 'COMPLETED'),
  };
}
