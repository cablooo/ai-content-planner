import type { Plan } from '@shared/types';

const KEY = 'postwise.plans.v1';
const MAX = 8;

/** Recent plans (newest first), kept in localStorage so edits survive a reload. */
export function loadPlans(): Plan[] {
  try {
    const plans = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Plan[];
    return Array.isArray(plans) ? plans : [];
  } catch {
    return [];
  }
}

export function savePlans(plans: Plan[]): Plan[] {
  const trimmed = plans.slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(trimmed));
  } catch {
    // storage full or blocked: the plan still lives in memory
  }
  return trimmed;
}

/** Inserts or replaces a plan and moves it to the top. */
export const upsertPlan = (plans: Plan[], plan: Plan): Plan[] => savePlans([plan, ...plans.filter((p) => p.id !== plan.id)]);
