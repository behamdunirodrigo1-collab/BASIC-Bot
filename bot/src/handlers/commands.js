'use strict';

const fs = require('fs');
const path = require('path');
const { logger } = require('../utils/logger');

function loadCommands(client) {
  const commandsPath = path.join(__dirname, '..', 'commands');
  if (!fs.existsSync(commandsPath)) {
    logger.warn('Pasta de comandos não encontrada.');
    return;
  }

  const folders = fs.readdirSync(commandsPath, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  let total = 0;

  for (const folder of folders) {
    const folderPath = path.join(commandsPath, folder);
    const files = fs.readdirSync(folderPath).filter((file) => file.endsWith('.js'));

    for (const file of files) {
      const filePath = path.join(folderPath, file);
      try {
        delete require.cache[require.resolve(filePath)];
        const command = require(filePath);
        if (!command?.data?.name || typeof command.execute !== 'function') {
          logger.warn(`Comando inválido ignorado: ${folder}/${file}`);
          continue;
        }
        command.category = folder;
        client.commands.set(command.data.name, command);
        total += 1;
      } catch (error) {
        logger.error(`Falha ao carregar o comando ${folder}/${file}:`, error.message);
      }
    }
  }

  logger.success(`${total} comando(s) carregado(s).`);
}

module.exports = { loadCommands };
