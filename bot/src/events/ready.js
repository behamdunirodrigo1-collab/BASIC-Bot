'use strict';

const { ActivityType } = require('discord.js');
const { logger } = require('../utils/logger');
const guilds = require('../services/guilds');
const { deployCommands } = require('../handlers/deploy');
const { startInternalServer } = require('../services/internalServer');
const { startScheduler } = require('../services/scheduler');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    logger.success(`Bot conectado como ${client.user.tag} (${client.guilds.cache.size} servidor(es)).`);

    client.user.setPresence({
      activities: [{ name: '/ajuda • BASIC', type: ActivityType.Watching }],
      status: 'online',
    });

    try {
      await guilds.syncAll(client);
      await guilds.heartbeat(client);
    } catch (error) {
      logger.error('Falha ao sincronizar servidores:', error.message);
    }

    await deployCommands(client);

    startInternalServer(client);
    startScheduler(client);
  },
};
