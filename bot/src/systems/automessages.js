'use strict';

const { EmbedBuilder } = require('discord.js');
const { query, parseJson } = require('../services/database');
const { normalizeColor } = require('../utils/embeds');
const { isHttpUrl } = require('../utils/variables');
const { logger } = require('../utils/logger');

function buildEmbed(data) {
  if (!data || typeof data !== 'object') return null;

  const embed = new EmbedBuilder();
  let hasContent = false;

  if (data.title) {
    embed.setTitle(String(data.title).slice(0, 256));
    hasContent = true;
  }
  if (data.description) {
    embed.setDescription(String(data.description).slice(0, 4096));
    hasContent = true;
  }
  if (data.color) {
    embed.setColor(normalizeColor(data.color));
  } else {
    embed.setColor('#5865F2');
  }
  if (isHttpUrl(data.image)) {
    embed.setImage(data.image);
    hasContent = true;
  }
  if (isHttpUrl(data.thumbnail)) {
    embed.setThumbnail(data.thumbnail);
    hasContent = true;
  }
  if (data.footer) {
    embed.setFooter({ text: String(data.footer).slice(0, 2048) });
    hasContent = true;
  }
  if (data.author) {
    const author = typeof data.author === 'string' ? { name: data.author } : data.author;
    if (author?.name) {
      embed.setAuthor({
        name: String(author.name).slice(0, 256),
        iconURL: isHttpUrl(author.iconUrl) ? author.iconUrl : undefined,
      });
      hasContent = true;
    }
  }
  if (Array.isArray(data.fields)) {
    const fields = data.fields
      .filter((field) => field && field.name && field.value)
      .slice(0, 25)
      .map((field) => ({
        name: String(field.name).slice(0, 256),
        value: String(field.value).slice(0, 1024),
        inline: Boolean(field.inline),
      }));
    if (fields.length > 0) {
      embed.addFields(fields);
      hasContent = true;
    }
  }

  return hasContent ? embed : null;
}

const warned = new Set();

function warnOnce(key, message) {
  if (warned.has(key)) return;
  warned.add(key);
  logger.warn(message);
}

async function tick(client) {
  const rows = await query(
    `SELECT m.guild_id, m.config
     FROM guild_modules m
     INNER JOIN guilds g ON g.guild_id = m.guild_id
     WHERE m.module = 'automessages' AND m.enabled = 1 AND g.bot_present = 1`,
  );

  for (const row of rows) {
    try {
      const config = parseJson(row.config, {}) || {};
      const intervalMinutes = Math.min(Math.max(Number(config.intervalMinutes) || 60, 5), 10080);

      const states = await query(
        `SELECT next_index, TIMESTAMPDIFF(SECOND, last_sent_at, NOW()) AS elapsed_seconds
         FROM auto_message_state WHERE guild_id = ? LIMIT 1`,
        [row.guild_id],
      );
      const state = states[0] || { elapsed_seconds: null, next_index: 0 };

      if (state.elapsed_seconds !== null && Number(state.elapsed_seconds) < intervalMinutes * 60) {
        continue;
      }

      const messages = await query(
        `SELECT * FROM auto_messages
         WHERE guild_id = ? AND enabled = 1
         ORDER BY sort_order ASC, id ASC`,
        [row.guild_id],
      );
      if (messages.length === 0) continue;

      const guild = client.guilds.cache.get(row.guild_id);
      if (!guild) continue;

      const startIndex = Number(state.next_index || 0) % messages.length;
      let nextIndex = null;

      for (let offset = 0; offset < messages.length; offset += 1) {
        const index = (startIndex + offset) % messages.length;
        const message = messages[index];
        const warningKey = `${row.guild_id}:${message.id}`;

        let channel = guild.channels.cache.get(message.channel_id);
        if (!channel) {
          channel = await guild.channels.fetch(message.channel_id).catch(() => null);
        }
        if (!channel || !channel.isTextBased()) {
          warnOnce(
            `${warningKey}:channel`,
            `Mensagem automática #${message.id} de ${row.guild_id} ignorada: canal ${message.channel_id} inválido.`,
          );
          continue;
        }

        const embed = buildEmbed(parseJson(message.embed, null));
        const payload = {
          content: message.content ? String(message.content).slice(0, 2000) : undefined,
          embeds: embed ? [embed] : [],
          allowedMentions: { parse: [] },
        };

        if (!payload.content && payload.embeds.length === 0) {
          warnOnce(
            `${warningKey}:empty`,
            `Mensagem automática #${message.id} de ${row.guild_id} ignorada: sem texto nem embed válido.`,
          );
          continue;
        }

        try {
          await channel.send(payload);
        } catch (error) {
          warnOnce(
            `${warningKey}:send`,
            `Falha ao enviar mensagem automática #${message.id} em ${row.guild_id}: ${error.message}`,
          );
          continue;
        }

        warned.delete(`${warningKey}:channel`);
        warned.delete(`${warningKey}:empty`);
        warned.delete(`${warningKey}:send`);
        nextIndex = (index + 1) % messages.length;
        break;
      }

      if (nextIndex === null) continue;

      await query(
        `INSERT INTO auto_message_state (guild_id, last_sent_at, next_index)
         VALUES (?, NOW(), ?)
         ON DUPLICATE KEY UPDATE last_sent_at = VALUES(last_sent_at), next_index = VALUES(next_index)`,
        [row.guild_id, nextIndex],
      );
    } catch (error) {
      logger.error(`Falha ao processar mensagens automáticas em ${row.guild_id}:`, error.message);
    }
  }
}

module.exports = { tick, buildEmbed };
