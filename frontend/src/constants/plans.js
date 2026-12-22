/**
 * Planos de ativação permanentes (chaves vendidas na GGMAX).
 * IMPORTANTE: mantenha em sincronia com:
 *   - backend/config/plans.php
 *   - bot/src/utils/plans.js
 */
export const PLAN_ORDER = ['bronze', 'prata', 'ouro'];

export const PLANS = {
  bronze: {
    key: 'bronze',
    name: 'Bronze',
    tagline: 'Organização essencial',
    description: 'Para começar com organização e boas-vindas.',
    modules: ['welcome', 'leave', 'autorole', 'roles', 'announcements', 'logs'],
  },
  prata: {
    key: 'prata',
    name: 'Prata',
    tagline: 'Comunidade engajada',
    description: 'Tudo do Bronze + sugestões, enquetes e feedback.',
    modules: [
      'welcome',
      'leave',
      'autorole',
      'roles',
      'announcements',
      'logs',
      'suggestions',
      'polls',
      'feedback',
    ],
  },
  ouro: {
    key: 'ouro',
    name: 'Ouro',
    tagline: 'Automação completa',
    description: 'Todos os módulos, incluindo mensagens automáticas e comunidade.',
    modules: [
      'welcome',
      'leave',
      'autorole',
      'roles',
      'announcements',
      'logs',
      'suggestions',
      'polls',
      'feedback',
      'automessages',
      'community',
    ],
  },
};

export function planName(planKey) {
  return PLANS[planKey]?.name || null;
}

export function planModules(planKey) {
  return PLANS[planKey]?.modules || [];
}

export function planIncludes(planKey, moduleKey) {
  return planModules(planKey).includes(moduleKey);
}

export function plansIncluding(moduleKey) {
  return PLAN_ORDER.filter((key) => PLANS[key].modules.includes(moduleKey));
}
