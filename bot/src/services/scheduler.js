'use strict';

const { logger } = require('../utils/logger');
const guilds = require('./guilds');
const automessages = require('../systems/automessages');

let started = false;
let memberCountTicks = 0;

function startScheduler(client) {
  if (started) return;
  started = true;

  // Heartbeat do bot + verificação de mensagens automáticas a cada 30s.
  setInterval(async () => {
    try {
      await guilds.heartbeat(client);
    } catch (error) {
      logger.error('Falha no heartbeat do bot:', error.message);
    }

    try {
      await automessages.tick(client);
    } catch (error) {
      logger.error('Falha no agendador de mensagens automáticas:', error.message);
    }

    memberCountTicks += 1;
    // Atualiza a contagem de membros a cada 5 minutos (10 x 30s).
    if (memberCountTicks >= 10) {
      memberCountTicks = 0;
      try {
        await guilds.syncMemberCounts(client);
      } catch (error) {
        logger.error('Falha ao sincronizar contagem de membros:', error.message);
      }
    }
  }, 30_000);

  logger.success('Agendador iniciado (heartbeat, mensagens automáticas e contagem de membros).');
}

module.exports = { startScheduler };
