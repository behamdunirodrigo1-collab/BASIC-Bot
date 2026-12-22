'use strict';

const fs = require('fs');
const path = require('path');
const { logger } = require('../utils/logger');

function loadEvents(client) {
  const eventsPath = path.join(__dirname, '..', 'events');
  if (!fs.existsSync(eventsPath)) {
    logger.warn('Pasta de eventos não encontrada.');
    return;
  }

  const files = fs.readdirSync(eventsPath).filter((file) => file.endsWith('.js'));
  let total = 0;

  for (const file of files) {
    const filePath = path.join(eventsPath, file);
    try {
      delete require.cache[require.resolve(filePath)];
      const event = require(filePath);
      if (!event?.name || typeof event.execute !== 'function') {
        logger.warn(`Evento inválido ignorado: ${file}`);
        continue;
      }

      if (event.once) {
        client.once(event.name, (...args) => event.execute(...args, client));
      } else {
        client.on(event.name, (...args) => event.execute(...args, client));
      }
      total += 1;
    } catch (error) {
      logger.error(`Falha ao carregar o evento ${file}:`, error.message);
    }
  }

  logger.success(`${total} evento(s) carregado(s).`);
}

module.exports = { loadEvents };
