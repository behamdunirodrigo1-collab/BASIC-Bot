'use strict';

const { logger } = require('../utils/logger');
const guilds = require('../services/guilds');
const config = require('../services/config');

module.exports = {
  name: 'guildDelete',
  async execute(guild) {
    try {
      await guilds.markLeft(guild.id);
      config.reload(guild.id);
      logger.warn(`Bot removido do servidor: ${guild.name || guild.id}.`);
    } catch (error) {
      logger.error(`Falha ao marcar saída do servidor ${guild.id}:`, error.message);
    }
  },
};
