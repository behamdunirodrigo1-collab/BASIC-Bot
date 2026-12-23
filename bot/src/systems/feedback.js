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
const { normalizeColor } = require('../utils/embeds');
const { resolveTextChannel } = require('../utils/channels');
const { UserError } = require('../utils/errors');
const { logger } = require('../utils/logger');

function buildEmbed(feedback, moduleConfig, guildName) {
  const resolved = feedback.status === 'resolved';

  const embed = new EmbedBuilder()
    .setColor(resolved ? '#3BA55D' : normalizeColor(moduleConfig.color))
    .setTitle(String(moduleConfig.title || 'Feedback recebido').slice(0, 256))
    .setDescription(String(feedback.content).slice(0, 4096))
    .addFields(
      { name: 'Autor', value: `<@${feedback.author_id}>`, inline: true },
      { name: 'Status', value: resolved ? 'Resolvido' : 'Aberto', inline: true },
    )
    .setFooter({ text: `ID #${feedback.id}${guildName ? ` • ${guildName}` : ''}` })
    .setTimestamp(feedback.created_at ? new Date(feedback.created_at) : new Date());

  if (resolved && feedback.resolved_by) {
    embed.addFields({ name: 'Resolvido por', value: `<@${feedback.resolved_by}>`, inline: true });
  }

  return embed;
}

function buildComponents(feedback) {
  if (feedback.status === 'resolved') return [];

  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`feedback:resolve:${feedback.id}`)
        .setLabel('Marcar como resolvido')
        .setEmoji('✅')
        .setStyle(ButtonStyle.Success),
    ),
  ];
}

async function createFeedback(interaction) {
  const content = interaction.options.getString('mensagem', true).trim();
  if (!content) throw new UserError('Escreva sua mensagem de feedback.');

  const module = await config.get(interaction.guildId, 'feedback');
  if (!module.enabled) throw new UserError('O sistema de feedback está desativado neste servidor.');
  if (!module.config.channelId) throw new UserError('O canal de feedback ainda não foi configurado no painel.');

  const channel = await resolveTextChannel(interaction.guild, module.config.channelId);
  if (!channel) throw new UserError('O canal de feedback configurado não foi encontrado.');

  const result = await query(
    'INSERT INTO feedback (guild_id, channel_id, author_id, content) VALUES (?, ?, ?, ?)',
    [interaction.guildId, channel.id, interaction.user.id, content],
  );

  const feedback = {
    id: result.insertId,
    guild_id: interaction.guildId,
    channel_id: channel.id,
    author_id: interaction.user.id,
    content,
    status: 'open',
    created_at: new Date(),
  };

  let message;
  try {
    message = await channel.send({
      embeds: [buildEmbed(feedback, module.config, interaction.guild.name)],
      components: buildComponents(feedback),
      allowedMentions: { parse: [] },
    });
  } catch (error) {
    await query('DELETE FROM feedback WHERE id = ? AND guild_id = ?', [feedback.id, interaction.guildId]).catch((cleanupError) => {
      logger.error('Falha ao remover feedback sem mensagem publicada:', cleanupError.message);
    });
    throw error;
  }

  await query(
    'UPDATE feedback SET message_id = ? WHERE id = ? AND guild_id = ?',
    [message.id, feedback.id, interaction.guildId],
  );

  return { feedback, message, channel };
}

async function handleButton(interaction) {
  const [, action, id] = interaction.customId.split(':');
  if (action !== 'resolve') return;

  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({
      content: 'Apenas administradores podem resolver feedbacks.',
      ephemeral: true,
    });
    return;
  }

  try {
    const rows = await query(
      'SELECT * FROM feedback WHERE id = ? AND guild_id = ? LIMIT 1',
      [id, interaction.guildId],
    );
    const feedback = rows[0];
    if (!feedback) {
      await interaction.reply({ content: 'Este feedback não existe mais.', ephemeral: true });
      return;
    }

    if (feedback.status === 'resolved') {
      await interaction.reply({ content: 'Este feedback já foi resolvido.', ephemeral: true });
      return;
    }

    await query('UPDATE feedback SET status = ?, resolved_by = ? WHERE id = ? AND guild_id = ?', [
      'resolved',
      interaction.user.id,
      feedback.id,
      interaction.guildId,
    ]);
    feedback.status = 'resolved';
    feedback.resolved_by = interaction.user.id;

    const module = await config.get(interaction.guildId, 'feedback');
    await interaction.message.edit({
      embeds: [buildEmbed(feedback, module.config, interaction.guild?.name)],
      components: [],
    });

    await interaction.reply({ content: 'Feedback marcado como resolvido.', ephemeral: true });
  } catch (error) {
    logger.error('Erro ao resolver feedback:', error);
    if (!interaction.replied) {
      await interaction.reply({ content: 'Não foi possível resolver este feedback.', ephemeral: true }).catch(() => {});
    }
  }
}

module.exports = {
  createFeedback,
  handleButton,
  buildEmbed,
  buildComponents,
};
