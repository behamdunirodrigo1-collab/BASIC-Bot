'use strict';

const config = require('../services/config');
const { DEFAULT_FACTS, DEFAULT_QUOTES } = require('../utils/defaults');
const { renderVariables } = require('../utils/variables');
const { logger } = require('../utils/logger');

const cooldowns = new Map();
const COOLDOWN_MS = 15_000;

function pickRandom(list) {
  if (!Array.isArray(list) || list.length === 0) return null;
  return list[Math.floor(Math.random() * list.length)];
}

async function getCommunity(guildId) {
  return config.get(guildId, 'community');
}

async function randomFact(guildId) {
  const module = await getCommunity(guildId);
  if (!module.enabled) return null;
  const list = Array.isArray(module.config.facts) && module.config.facts.length > 0
    ? module.config.facts
    : DEFAULT_FACTS;
  return pickRandom(list);
}

async function randomQuote(guildId) {
  const module = await getCommunity(guildId);
  if (!module.enabled) return null;
  const list = Array.isArray(module.config.quotes) && module.config.quotes.length > 0
    ? module.config.quotes
    : DEFAULT_QUOTES;
  return pickRandom(list);
}

async function gamesEnabled(guildId) {
  const module = await getCommunity(guildId);
  return Boolean(module.enabled && module.config.gamesEnabled);
}

async function handleMessage(message) {
  if (!message.guild || message.author.bot) return;
  if (!message.content || message.content.length < 2) return;

  try {
    const module = await getCommunity(message.guild.id);
    if (!module.enabled) return;

    const responses = Array.isArray(module.config.customResponses) ? module.config.customResponses : [];
    if (responses.length === 0) return;

    const content = message.content.toLowerCase().trim();

    for (const item of responses) {
      const trigger = String(item?.trigger || '').toLowerCase().trim();
      const response = String(item?.response || '').trim();
      if (!trigger || !response) continue;

      const matched = item.match === 'exact'
        ? content === trigger
        : content.includes(trigger);
      if (!matched) continue;

      const key = `${message.guild.id}:${message.channelId}:${trigger}`;
      const last = cooldowns.get(key) || 0;
      if (Date.now() - last < COOLDOWN_MS) return;
      cooldowns.set(key, Date.now());

      if (cooldowns.size > 500) {
        for (const [mapKey, timestamp] of cooldowns.entries()) {
          if (Date.now() - timestamp > COOLDOWN_MS * 4) cooldowns.delete(mapKey);
        }
      }

      const rendered = renderVariables(response, {
        member: message.member,
        guild: message.guild,
        user: message.author,
      });

      await message.reply({
        content: rendered.slice(0, 2000),
        allowedMentions: { parse: ['users'] },
      });
      return;
    }
  } catch (error) {
    logger.error('Erro nas respostas personalizadas:', error.message);
  }
}

module.exports = {
  getCommunity,
  randomFact,
  randomQuote,
  gamesEnabled,
  handleMessage,
};
