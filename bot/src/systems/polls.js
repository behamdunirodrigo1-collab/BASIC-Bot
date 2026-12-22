'use strict';

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  StringSelectMenuBuilder,
} = require('discord.js');
const config = require('../services/config');
const { query } = require('../services/database');
const { normalizeColor } = require('../utils/embeds');
const { resolveTextChannel } = require('../utils/channels');
const { UserError } = require('../utils/errors');
const { logger } = require('../utils/logger');

const NUMBER_EMOJIS = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

async function getPollWithOptions(pollId) {
  const polls = await query('SELECT * FROM polls WHERE id = ? LIMIT 1', [pollId]);
  if (polls.length === 0) return null;

  const options = await query(
    'SELECT * FROM poll_options WHERE poll_id = ? ORDER BY sort_order ASC, id ASC',
    [pollId],
  );

  const counts = await query(
    'SELECT option_id, COUNT(*) AS total FROM poll_votes WHERE poll_id = ? GROUP BY option_id',
    [pollId],
  );
  const countMap = new Map(counts.map((row) => [String(row.option_id), Number(row.total)]));

  for (const option of options) {
    option.votes = countMap.get(String(option.id)) || 0;
  }

  const totalVotes = counts.reduce((sum, row) => sum + Number(row.total), 0);

  return { poll: polls[0], options, totalVotes };
}

function buildEmbed(data, accentColor) {
  const { poll, options, totalVotes } = data;

  const lines = options.map((option, index) => {
    const emoji = option.emoji || NUMBER_EMOJIS[index] || '•';
    return `${emoji} **${option.label}** — ${option.votes} voto(s)`;
  });

  return new EmbedBuilder()
    .setColor(normalizeColor(accentColor))
    .setTitle('📊 ' + String(poll.question).slice(0, 256))
    .setDescription(lines.join('\n').slice(0, 4096))
    .setFooter({ text: `Total: ${totalVotes} voto(s) • Enquete #${poll.id}` })
    .setTimestamp(new Date(poll.created_at));
}

function buildComponents(data) {
  const { poll, options } = data;

  if (options.length <= 5) {
    const row = new ActionRowBuilder();
    for (const option of options) {
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`poll:${poll.id}:${option.id}`)
          .setLabel(String(option.label).slice(0, 80))
          .setStyle(ButtonStyle.Secondary),
      );
    }
    return [row];
  }

  const select = new StringSelectMenuBuilder()
    .setCustomId(`pollsel:${poll.id}`)
    .setPlaceholder('Selecione uma opção para votar')
    .setMinValues(1)
    .setMaxValues(1);

  for (const option of options) {
    select.addOptions({
      label: String(option.label).slice(0, 100),
      value: String(option.id),
    });
  }

  return [new ActionRowBuilder().addComponents(select)];
}

async function createPoll(interaction, { question, options, channel }) {
  const module = await config.get(interaction.guildId, 'polls');
  if (!module.enabled) throw new UserError('O sistema de enquetes está desativado neste servidor.');

  const cleaned = options
    .map((option) => option.trim())
    .filter(Boolean)
    .slice(0, 10);

  if (cleaned.length < 2) {
    throw new UserError('Informe pelo menos duas opções, separadas por vírgula.');
  }

  const unique = [...new Set(cleaned)];
  if (unique.length < 2) {
    throw new UserError('As opções precisam ser diferentes entre si.');
  }

  const result = await query(
    'INSERT INTO polls (guild_id, channel_id, author_id, question) VALUES (?, ?, ?, ?)',
    [interaction.guildId, channel.id, interaction.user.id, question.slice(0, 300)],
  );
  const pollId = result.insertId;

  for (let index = 0; index < unique.length; index += 1) {
    await query(
      'INSERT INTO poll_options (poll_id, label, sort_order) VALUES (?, ?, ?)',
      [pollId, unique[index].slice(0, 100), index],
    );
  }

  const data = await getPollWithOptions(pollId);
  const settings = await config.getSettings(interaction.guildId);

  const message = await channel.send({
    embeds: [buildEmbed(data, settings.accentColor)],
    components: buildComponents(data),
  });

  await query('UPDATE polls SET message_id = ? WHERE id = ?', [message.id, pollId]);

  return { pollId, message, channel };
}

async function refreshPollMessage(interaction, pollId) {
  const data = await getPollWithOptions(pollId);
  if (!data) return;

  const settings = await config.getSettings(interaction.guildId);
  try {
    await interaction.message.edit({
      embeds: [buildEmbed(data, settings.accentColor)],
      components: buildComponents(data),
    });
  } catch (error) {
    logger.warn('Não foi possível atualizar a enquete:', error.message);
  }

  return data;
}

async function handleButton(interaction) {
  const [, pollId, optionId] = interaction.customId.split(':');

  try {
    const data = await getPollWithOptions(pollId);
    if (!data) {
      await interaction.reply({ content: 'Esta enquete não existe mais.', ephemeral: true });
      return;
    }

    const option = data.options.find((item) => String(item.id) === String(optionId));
    if (!option) {
      await interaction.reply({ content: 'Opção inválida.', ephemeral: true });
      return;
    }

    const existing = await query(
      'SELECT option_id FROM poll_votes WHERE poll_id = ? AND user_id = ? LIMIT 1',
      [pollId, interaction.user.id],
    );

    if (existing.length > 0 && String(existing[0].option_id) === String(option.id)) {
      await query('DELETE FROM poll_votes WHERE poll_id = ? AND user_id = ?', [pollId, interaction.user.id]);
      await interaction.reply({ content: 'Seu voto foi removido.', ephemeral: true });
    } else {
      await query(
        `INSERT INTO poll_votes (poll_id, option_id, user_id) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE option_id = VALUES(option_id)`,
        [pollId, option.id, interaction.user.id],
      );
      await interaction.reply({ content: `Voto registrado em **${option.label}**.`, ephemeral: true });
    }

    await refreshPollMessage(interaction, pollId);
  } catch (error) {
    logger.error('Erro no sistema de enquetes:', error);
    if (!interaction.replied) {
      await interaction.reply({ content: 'Não foi possível votar agora.', ephemeral: true }).catch(() => {});
    }
  }
}

async function handleSelect(interaction) {
  const [, pollId] = interaction.customId.split(':');
  const optionId = interaction.values?.[0];

  try {
    const data = await getPollWithOptions(pollId);
    if (!data) {
      await interaction.reply({ content: 'Esta enquete não existe mais.', ephemeral: true });
      return;
    }

    const option = data.options.find((item) => String(item.id) === String(optionId));
    if (!option) {
      await interaction.reply({ content: 'Opção inválida.', ephemeral: true });
      return;
    }

    const existing = await query(
      'SELECT option_id FROM poll_votes WHERE poll_id = ? AND user_id = ? LIMIT 1',
      [pollId, interaction.user.id],
    );

    if (existing.length > 0 && String(existing[0].option_id) === String(option.id)) {
      await query('DELETE FROM poll_votes WHERE poll_id = ? AND user_id = ?', [pollId, interaction.user.id]);
      await interaction.reply({ content: 'Seu voto foi removido.', ephemeral: true });
    } else {
      await query(
        `INSERT INTO poll_votes (poll_id, option_id, user_id) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE option_id = VALUES(option_id)`,
        [pollId, option.id, interaction.user.id],
      );
      await interaction.reply({ content: `Voto registrado em **${option.label}**.`, ephemeral: true });
    }

    await refreshPollMessage(interaction, pollId);
  } catch (error) {
    logger.error('Erro no sistema de enquetes:', error);
    if (!interaction.replied) {
      await interaction.reply({ content: 'Não foi possível votar agora.', ephemeral: true }).catch(() => {});
    }
  }
}

async function resolveChannel(interaction, requestedChannelId) {
  const module = await config.get(interaction.guildId, 'polls');
  if (!module.enabled) throw new UserError('O sistema de enquetes está desativado neste servidor.');

  const channelId = requestedChannelId || module.config.channelId || interaction.channelId;
  const channel = await resolveTextChannel(interaction.guild, channelId);
  if (!channel) throw new UserError('Canal inválido para criar a enquete.');
  return channel;
}

module.exports = {
  createPoll,
  handleButton,
  handleSelect,
  resolveChannel,
  getPollWithOptions,
  buildEmbed,
  buildComponents,
};
