'use strict';

const { logger } = require('../utils/logger');
const guilds = require('../services/guilds');

module.exports = {
  name: 'guildCreate',
  async execute(guild) {
    try {
      await guilds.upsertGuild(guild);
      logger.success(`Novo servidor registrado: ${guild.name} (${guild.id}).`);
    } catch (error) {
      logger.error(`Falha ao registrar o servidor ${guild.id}:`, error.message);
    }
  },
};
