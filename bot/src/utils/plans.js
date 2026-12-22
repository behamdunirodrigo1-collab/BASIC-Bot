'use strict';

/**
 * Planos de ativação permanentes (chaves vendidas na GGMAX).
 * IMPORTANTE: mantenha em sincronia com:
 *   - backend/config/plans.php
 *   - frontend/src/constants/plans.js
 */
const PLANS = {
  bronze: {
    name: 'Bronze',
    modules: [
      'welcome',
      'leave',
      'autorole',
      'roles',
      'announcements',
      'logs',
    ],
  },
  prata: {
    name: 'Prata',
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
    name: 'Ouro',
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

/** Nomes amigáveis usados apenas nas mensagens de bloqueio. */
const MODULE_LABELS = {
  welcome: 'Boas-vindas',
  leave: 'Despedida',
  autorole: 'Autorole',
  roles: 'Cargos por botões',
  suggestions: 'Sugestões',
  polls: 'Enquetes',
  feedback: 'Feedback',
  automessages: 'Mensagens automáticas',
  community: 'Comunidade',
  announcements: 'Anúncios',
  logs: 'Registros',
};

function plan(planKey) {
  if (!planKey) return null;
  return PLANS[planKey] || null;
}

function planName(planKey) {
  const found = plan(planKey);
  return found ? found.name : null;
}

function planModules(planKey) {
  const found = plan(planKey);
  return found ? found.modules : [];
}

function moduleAllowed(planKey, moduleKey) {
  return planModules(planKey).includes(moduleKey);
}

module.exports = {
  PLANS,
  MODULE_LABELS,
  plan,
  planName,
  planModules,
  moduleAllowed,
};
