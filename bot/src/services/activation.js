'use strict';

/**
 * Cache da ativação/plano de cada servidor.
 *
 * A fonte da verdade é a tabela guilds (colunas plan e activated_at).
 * O cache tem TTL curto e é limpo quando o painel PHP chama /reload
 * na API interna do bot (ativação, desvinculação etc.).
 */

const { query } = require('./database');
const { logger } = require('../utils/logger');
const { PLANS, MODULE_LABELS, planName } = require('../utils/plans');

const TTL = 60_000;

const INACTIVE_NOTICE =
  'O BASIC ainda não foi ativado neste servidor. Peça a um administrador para ativar usando uma chave de ativação no painel.';

/** @type {Map<string, {activated:boolean, plan:string|null, planName:string|null, modules:string[], loadedAt:number}>} */
const cache = new Map();

function inactiveStatus(now = Date.now()) {
  return { activated: false, plan: null, planName: null, modules: [], loadedAt: now };
}

async function load(guildId, { force = false } = {}) {
  const entry = cache.get(guildId);
  if (!force && entry && Date.now() - entry.loadedAt < TTL) {
    return entry;
  }

  try {
    const rows = await query(
      'SELECT plan, activated_at FROM guilds WHERE guild_id = ? LIMIT 1',
      [guildId],
    );
    const row = rows[0];
    const plan = row && row.plan ? String(row.plan) : null;
    const activated = Boolean(row && row.activated_at) && Boolean(plan && PLANS[plan]);

    const status = activated
      ? {
          activated: true,
          plan,
          planName: planName(plan),
          modules: [...PLANS[plan].modules],
          loadedAt: Date.now(),
        }
      : inactiveStatus();

    cache.set(guildId, status);
    return status;
  } catch (error) {
    // Em caso de falha temporária do banco, bloqueia sem gravar no cache.
    logger.error(`Falha ao verificar ativação de ${guildId}:`, error.message);
    return inactiveStatus();
  }
}

async function get(guildId, options = {}) {
  if (!guildId) return inactiveStatus();
  return load(String(guildId), options);
}

async function isActive(guildId, options = {}) {
  return (await get(guildId, options)).activated;
}

async function canUseModule(guildId, moduleKey, options = {}) {
  const status = await get(guildId, options);
  return Boolean(status.activated && moduleKey && status.modules.includes(moduleKey));
}

function moduleNotice(moduleKey, status) {
  const label = MODULE_LABELS[moduleKey];
  const planLabel = status.planName || 'atual';
  if (label) {
    return `O recurso "${label}" não está incluído no plano ${planLabel} deste servidor.`;
  }
  return `Este recurso não está incluído no plano ${planLabel} deste servidor.`;
}

/**
 * Retorna null quando o módulo pode ser usado; caso contrário,
 * a mensagem de aviso para responder ao usuário.
 */
async function checkModule(guildId, moduleKey, options = {}) {
  if (!guildId) return null;
  const status = await get(guildId, options);
  if (!status.activated) return INACTIVE_NOTICE;
  if (moduleKey && !status.modules.includes(moduleKey)) {
    return moduleNotice(moduleKey, status);
  }
  return null;
}

function reload(guildId) {
  if (!guildId) {
    cache.clear();
    return;
  }
  cache.delete(String(guildId));
}

function clear() {
  cache.clear();
}

module.exports = {
  INACTIVE_NOTICE,
  get,
  isActive,
  canUseModule,
  checkModule,
  moduleNotice,
  reload,
  clear,
};
