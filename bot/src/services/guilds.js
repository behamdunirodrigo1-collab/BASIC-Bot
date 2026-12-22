'use strict';

const { query } = require('./database');
const { MODULE_DEFAULTS } = require('../utils/defaults');
const { logger } = require('../utils/logger');

async function ensureModules(guildId) {
  const entries = Object.entries(MODULE_DEFAULTS);
  if (entries.length === 0) return;

  const placeholders = entries.map(() => '(?, ?, 0, ?)').join(', ');
  const params = [];
  for (const [key, definition] of entries) {
    params.push(guildId, key, JSON.stringify(definition.config));
  }

  await query(
    `INSERT IGNORE INTO guild_modules (guild_id, module, enabled, config) VALUES ${placeholders}`,
    params,
  );
}

async function upsertGuild(guild) {
  await query(
    `INSERT INTO guilds (guild_id, name, icon, owner_id, member_count, bot_present, bot_joined_at)
     VALUES (?, ?, ?, ?, ?, 1, NOW())
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       icon = VALUES(icon),
       owner_id = VALUES(owner_id),
       member_count = VALUES(member_count),
       bot_joined_at = IF(bot_present = 0, NOW(), bot_joined_at),
       bot_present = 1`,
    [
      guild.id,
      guild.name,
      guild.icon || null,
      guild.ownerId || null,
      guild.memberCount || 0,
    ],
  );

  await query(
    'INSERT IGNORE INTO guild_settings (guild_id) VALUES (?)',
    [guild.id],
  );

  await ensureModules(guild.id);
}

async function markLeft(guildId) {
  await query('UPDATE guilds SET bot_present = 0 WHERE guild_id = ?', [guildId]);
}

async function syncAll(client) {
  let count = 0;
  for (const guild of client.guilds.cache.values()) {
    try {
      await upsertGuild(guild);
      count += 1;
    } catch (error) {
      logger.error(`Falha ao sincronizar o servidor ${guild.id}:`, error.message);
    }
  }
  logger.success(`Sincronizados ${count} servidor(es) com o banco de dados.`);
}

async function syncMemberCounts(client) {
  for (const guild of client.guilds.cache.values()) {
    try {
      await query(
        'UPDATE guilds SET member_count = ?, name = ?, icon = ? WHERE guild_id = ?',
        [guild.memberCount || 0, guild.name, guild.icon || null, guild.id],
      );
    } catch (error) {
      logger.error(`Falha ao atualizar contagem de ${guild.id}:`, error.message);
    }
  }
}

async function heartbeat(client) {
  await query(
    `INSERT INTO bot_status (id, last_heartbeat, ping, uptime_seconds, guild_count)
     VALUES (1, NOW(), ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       last_heartbeat = NOW(),
       ping = VALUES(ping),
       uptime_seconds = VALUES(uptime_seconds),
       guild_count = VALUES(guild_count)`,
    [
      Number.isFinite(client.ws.ping) ? Math.max(0, Math.round(client.ws.ping)) : 0,
      Math.floor((client.uptime || 0) / 1000),
      client.guilds.cache.size,
    ],
  );
}

module.exports = {
  ensureModules,
  upsertGuild,
  markLeft,
  syncAll,
  syncMemberCounts,
  heartbeat,
};
