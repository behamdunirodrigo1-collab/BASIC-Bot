'use strict';

const { logger } = require('../utils/logger');

async function deployCommands(client) {
  if (process.env.DEPLOY_COMMANDS === 'false') {
    logger.info('Registro automático de comandos desativado (DEPLOY_COMMANDS=false).');
    return;
  }

  const commands = [...client.commands.values()].map((command) => command.data.toJSON());
  if (commands.length === 0) return;

  const guildId = process.env.GUILD_ID;
  try {
    if (guildId) {
      await client.application.commands.set(commands, guildId);
      logger.success(`${commands.length} comando(s) registrado(s) no servidor ${guildId}.`);
    } else {
      await client.application.commands.set(commands);
      logger.success(`${commands.length} comando(s) registrado(s) globalmente.`);
    }
  } catch (error) {
    logger.error('Falha ao registrar os comandos:', error.message);
  }
}

module.exports = { deployCommands };
