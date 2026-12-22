'use strict';

const { query, parseJson } = require('./database');
const { MODULE_DEFAULTS } = require('../utils/defaults');
const { logger } = require('../utils/logger');

const TTL = 60_000;

const cache = new Map();
const settingsCache = new Map();

function mergeConfig(defaultConfig, config) {
  return { ...defaultConfig, ...(config || {}) };
}

async function loadGuild(guildId) {
  const rows = await query(
    'SELECT module, enabled, config FROM guild_modules WHERE guild_id = ?',
    [guildId],
  );

  const modules = new Map();
  for (const [key, definition] of Object.entries(MODULE_DEFAULTS)) {
    modules.set(key, {
      enabled: definition.defaultEnabled,
      config: { ...definition.config },
    });
  }

  for (const row of rows) {
    const definition = MODULE_DEFAULTS[row.module];
    if (!definition) continue;
    modules.set(row.module, {
      enabled: Boolean(row.enabled),
      config: mergeConfig(definition.config, parseJson(row.config, {})),
    });
  }

  cache.set(guildId, { modules, loadedAt: Date.now() });
  return modules;
}

async function all(guildId, { force = false } = {}) {
  const entry = cache.get(guildId);
  if (!force && entry && Date.now() - entry.loadedAt < TTL) {
    return entry.modules;
  }
  return loadGuild(guildId);
}

async function get(guildId, moduleKey, { force = false } = {}) {
  const modules = await all(guildId, { force });
  if (modules.has(moduleKey)) return modules.get(moduleKey);
  const definition = MODULE_DEFAULTS[moduleKey];
  return {
    enabled: definition?.defaultEnabled || false,
    config: { ...(definition?.config || {}) },
  };
}

async function getSettings(guildId, { force = false } = {}) {
  const entry = settingsCache.get(guildId);
  if (!force && entry && Date.now() - entry.loadedAt < TTL) {
    return entry.settings;
  }

  let settings = { accentColor: '#5865F2', language: 'pt-BR' };
  try {
    const rows = await query(
      'SELECT accent_color, language FROM guild_settings WHERE guild_id = ? LIMIT 1',
      [guildId],
    );
    if (rows.length > 0) {
      settings = {
        accentColor: rows[0].accent_color || '#5865F2',
        language: rows[0].language || 'pt-BR',
      };
    }
  } catch (error) {
    logger.error(`Falha ao carregar configurações gerais de ${guildId}:`, error.message);
  }

  settingsCache.set(guildId, { settings, loadedAt: Date.now() });
  return settings;
}

function reload(guildId) {
  if (!guildId) {
    cache.clear();
    settingsCache.clear();
    return;
  }
  cache.delete(guildId);
  settingsCache.delete(guildId);
}

function clear() {
  cache.clear();
  settingsCache.clear();
}

module.exports = {
  all,
  get,
  getSettings,
  reload,
  clear,
  loadGuild,
};
