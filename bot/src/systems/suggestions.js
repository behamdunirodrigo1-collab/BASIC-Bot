'use strict';

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  PermissionFlagsBits,
} = require('discord.js');
const config = require('../services/config');
const { query } = require('../services/database');
const { renderVariables } = require('../utils/variables');
const { normalizeColor } = require('../utils/embeds');
const { resolveTextChannel } = require('../utils/channels');
const { UserError } = require('../utils/errors');
const { logger } = require('../utils/logger');

const STATUS_LABELS = {
  pending: 'Pendente',
  approved: 'Aprovada',
  rejected: 'Rejeitada',
};

const STATUS_COLORS = {
  pending: null,
  approved: '#3BA55D',
  rejected: '#ED4245',
};

function buildEmbed(suggestion, moduleConfig, guildName) {
  const status = suggestion.status || 'pending';
  const color = STATUS_COLORS[status] || normalizeColor(moduleConfig.color);

  const fields = [
    { name: 'Status', value: STATUS_LABELS[status] || status, inline: true },
    {
      name: 'Votos',
      value: `👍 ${suggestion.upvotes || 0} • 👎 ${suggestion.downvotes || 0}`,
      inline: true,
    },
  ];

  if (!moduleConfig.anonymous) {
    fields.push({ name: 'Autor', value: `<@${suggestion.author_id}>`, inline: true });
  }

  if (suggestion.review_note) {
    fields.push({ name: 'Observação', value: String(suggestion.review_note).slice(0, 1024), inline: false });
  }

  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle('Sugestão')
    .setDescription(String(suggestion.content).slice(0, 4096))
    .addFields(fields)
    .setFooter({ text: `ID #${suggestion.id}${guildName ? ` • ${guildName}` : ''}` });

  if (suggestion.created_at) {
    const date = new Date(suggestion.created_at);
    if (!Number.isNaN(date.getTime())) embed.setTimestamp(date);
  } else {
    embed.setTimestamp();
  }

  return embed;
}

function buildComponents(suggestion, moduleConfig) {
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`sug:up:${suggestion.id}`)
      .setLabel(String(moduleConfig.upLabel || 'Apoiar').slice(0, 80))
      .setEmoji('👍')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`sug:down:${suggestion.id}`)
      .setLabel(String(moduleConfig.downLabel || 'Não apoio').slice(0, 80))
      .setEmoji('👎')
      .setStyle(ButtonStyle.Danger),
  );

  if (moduleConfig.staffReview) {
    row.addComponents(
      new ButtonBuilder()
        .setCustomId(`sug:approve:${suggestion.id}`)
        .setLabel('Aprovar')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`sug:reject:${suggestion.id}`)
        .setLabel('Rejeitar')
        .setStyle(ButtonStyle.Secondary),
    );
  }

  return [row];
}

async function fetchSuggestion(id, guildId) {
  const rows = await query(
    'SELECT * FROM suggestions WHERE id = ? AND guild_id = ? LIMIT 1',
    [id, guildId],
  );
  return rows[0] || null;
}

async function createSuggestion(interaction) {
  const { guild, member } = interaction;
  const content = interaction.options.getString('sugestao', true).trim();
  if (!content) throw new UserError('Escreva sua sugestão.');

  const module = await config.get(guild.id, 'suggestions');
  if (!module.enabled) throw new UserError('O sistema de sugestões está desativado neste servidor.');
  if (!module.config.channelId) throw new UserError('O canal de sugestões ainda não foi configurado no painel.');

  const channel = await resolveTextChannel(guild, module.config.channelId);
  if (!channel) throw new UserError('O canal de sugestões configurado não foi encontrado.');

  const result = await query(
    'INSERT INTO suggestions (guild_id, channel_id, author_id, content) VALUES (?, ?, ?, ?)',
    [guild.id, channel.id, interaction.user.id, content],
  );

  const suggestion = {
    id: result.insertId,
    guild_id: guild.id,
    channel_id: channel.id,
    author_id: interaction.user.id,
    content,
    status: 'pending',
    upvotes: 0,
    downvotes: 0,
    created_at: new Date(),
  };

  const intro = module.config.message
    ? renderVariables(module.config.message, { member, guild })
    : null;

  let message;
  try {
    message = await channel.send({
      content: intro || undefined,
      embeds: [buildEmbed(suggestion, module.config, guild.name)],
      components: buildComponents(suggestion, module.config),
      allowedMentions: { parse: ['users'] },
    });
  } catch (error) {
    await query('DELETE FROM suggestions WHERE id = ? AND guild_id = ?', [suggestion.id, guild.id]).catch((cleanupError) => {
      logger.error('Falha ao remover sugestão sem mensagem publicada:', cleanupError.message);
    });
    throw error;
  }

  await query(
    'UPDATE suggestions SET message_id = ? WHERE id = ? AND guild_id = ?',
    [message.id, suggestion.id, guild.id],
  );

  return { suggestion, channel, message };
}

async function recount(suggestionId, guildId) {
  const rows = await query(
    'SELECT vote, COUNT(*) AS total FROM suggestion_votes WHERE suggestion_id = ? GROUP BY vote',
    [suggestionId],
  );
  let up = 0;
  let down = 0;
  for (const row of rows) {
    if (row.vote === 'up') up = Number(row.total);
    if (row.vote === 'down') down = Number(row.total);
  }
  await query(
    'UPDATE suggestions SET upvotes = ?, downvotes = ? WHERE id = ? AND guild_id = ?',
    [up, down, suggestionId, guildId],
  );
  return { up, down };
}

async function handleVote(interaction, vote) {
  const suggestion = await fetchSuggestion(interaction.customId.split(':')[2], interaction.guildId);
  if (!suggestion) {
    await interaction.reply({ content: 'Esta sugestão não existe mais.', ephemeral: true });
    return;
  }

  const existing = await query(
    'SELECT vote FROM suggestion_votes WHERE suggestion_id = ? AND user_id = ? LIMIT 1',
    [suggestion.id, interaction.user.id],
  );

  let action;
  if (existing.length > 0 && existing[0].vote === vote) {
    await query('DELETE FROM suggestion_votes WHERE suggestion_id = ? AND user_id = ?', [
      suggestion.id,
      interaction.user.id,
    ]);
    action = 'removido';
  } else {
    await query(
      `INSERT INTO suggestion_votes (suggestion_id, user_id, vote) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE vote = VALUES(vote)`,
      [suggestion.id, interaction.user.id, vote],
    );
    action = 'registrado';
  }

  const counts = await recount(suggestion.id, interaction.guildId);
  suggestion.upvotes = counts.up;
  suggestion.downvotes = counts.down;

  const module = await config.get(interaction.guildId, 'suggestions');
  try {
    await interaction.message.edit({
      embeds: [buildEmbed(suggestion, module.config, interaction.guild?.name)],
      components: buildComponents(suggestion, module.config),
    });
  } catch (error) {
    logger.warn('Não foi possível atualizar o embed da sugestão:', error.message);
  }

  await interaction.reply({
    content: `Seu voto foi ${action}. 👍 ${counts.up} • 👎 ${counts.down}`,
    ephemeral: true,
  });
}

async function handleReview(interaction, status) {
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({
      content: 'Apenas administradores podem aprovar ou rejeitar sugestões.',
      ephemeral: true,
    });
    return;
  }

  const suggestion = await fetchSuggestion(interaction.customId.split(':')[2], interaction.guildId);
  if (!suggestion) {
    await interaction.reply({ content: 'Esta sugestão não existe mais.', ephemeral: true });
    return;
  }

  if (suggestion.status === status) {
    await interaction.reply({
      content: `Esta sugestão já está como **${STATUS_LABELS[status]}**.`,
      ephemeral: true,
    });
    return;
  }

  await query(
    'UPDATE suggestions SET status = ?, reviewed_by = ? WHERE id = ? AND guild_id = ?',
    [status, interaction.user.id, suggestion.id, interaction.guildId],
  );
  suggestion.status = status;
  suggestion.reviewed_by = interaction.user.id;

  const module = await config.get(interaction.guildId, 'suggestions');
  const embed = buildEmbed(suggestion, module.config, interaction.guild?.name);

  try {
    await interaction.message.edit({ embeds: [embed], components: buildComponents(suggestion, module.config) });
  } catch (error) {
    logger.warn('Não foi possível atualizar o embed da sugestão:', error.message);
  }

  const targetChannelId = status === 'approved'
    ? module.config.approvedChannelId
    : module.config.rejectedChannelId;

  if (targetChannelId) {
    const target = await resolveTextChannel(interaction.guild, targetChannelId);
    if (target) {
      await target
        .send({ embeds: [embed], allowedMentions: { parse: [] } })
        .catch((error) => logger.error('Falha ao publicar sugestão revisada:', error.message));
    }
  }

  await interaction.reply({
    content: `Sugestão **${STATUS_LABELS[status]}** com sucesso.`,
    ephemeral: true,
  });
}

async function handleButton(interaction) {
  const [, action] = interaction.customId.split(':');
  try {
    if (action === 'up') return await handleVote(interaction, 'up');
    if (action === 'down') return await handleVote(interaction, 'down');
    if (action === 'approve') return await handleReview(interaction, 'approved');
    if (action === 'reject') return await handleReview(interaction, 'rejected');
  } catch (error) {
    logger.error('Erro no sistema de sugestões:', error);
    if (!interaction.replied) {
      await interaction.reply({ content: 'Não foi possível processar esta ação.', ephemeral: true }).catch(() => {});
    }
  }
}

module.exports = {
  createSuggestion,
  handleButton,
  buildEmbed,
  buildComponents,
};
