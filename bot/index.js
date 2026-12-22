'use strict';

const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const {
  Client,
  Collection,
  GatewayIntentBits,
  Partials,
} = require('discord.js');

const { loadCommands } = require('./src/handlers/commands');
const { loadEvents } = require('./src/handlers/events');
const { logger } = require('./src/utils/logger');
const { closePool } = require('./src/services/database');

const required = ['DISCORD_TOKEN', 'DISCORD_CLIENT_ID'];
const missing = required.filter((key) => !process.env[key] || process.env[key].startsWith('SEU_'));
if (missing.length > 0) {
  logger.error(`Variáveis ausentes no .env: ${missing.join(', ')}`);
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
  ],
  partials: [
    Partials.Channel,
    Partials.GuildMember,
    Partials.Message,
    Partials.Reaction,
    Partials.User,
  ],
});

client.commands = new Collection();

loadCommands(client);
loadEvents(client);

process.on('unhandledRejection', (error) => {
  logger.error('Promise rejeitada sem tratamento:', error);
});

process.on('uncaughtException', (error) => {
  logger.error('Exceção não tratada:', error);
});

async function shutdown(signal) {
  logger.warn(`Recebido ${signal}. Encerrando o bot...`);
  try {
    await client.destroy();
    await closePool();
  } finally {
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

client.login(process.env.DISCORD_TOKEN).catch((error) => {
  logger.error('Falha ao autenticar o bot. Verifique o DISCORD_TOKEN.', error);
  process.exit(1);
});
