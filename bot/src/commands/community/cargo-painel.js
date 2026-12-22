'use strict';

const { SlashCommandBuilder } = require('discord.js');
const rolePanels = require('../../systems/rolePanels');
const { UserError } = require('../../utils/errors');

function parseRoleIds(input, guild) {
  const ids = new Set();

  const mentionRegex = /<@&(\d+)>/g;
  let match;
  while ((match = mentionRegex.exec(input)) !== null) {
    ids.add(match[1]);
  }

  const tokens = input
    .replace(/<@&(\d+)>/g, ' ')
    .split(/[\s,;]+/)
    .map((token) => token.trim())
    .filter(Boolean);

  for (const token of tokens) {
    if (/^\d{5,32}$/.test(token)) {
      ids.add(token);
      continue;
    }
    const role = guild.roles.cache.find((item) => item.name.toLowerCase() === token.toLowerCase());
    if (role) ids.add(role.id);
  }

  return [...ids];
}

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('cargo-painel')
    .setDescription('Cria um painel de cargos com botões, menu ou reações.')
    .addChannelOption((option) =>
      option.setName('canal').setDescription('Canal onde o painel será publicado').setRequired(true))
    .addStringOption((option) =>
      option
        .setName('tipo')
        .setDescription('Formato do painel')
        .setRequired(true)
        .addChoices(
          { name: 'Botões', value: 'buttons' },
          { name: 'Menu de seleção', value: 'select' },
          { name: 'Reações', value: 'reaction' },
        ))
    .addStringOption((option) =>
      option.setName('titulo').setDescription('Título do painel').setRequired(true).setMaxLength(256))
    .addStringOption((option) =>
      option
        .setName('cargos')
        .setDescription('Cargos mencionados ou IDs separados por vírgula (até 25)')
        .setRequired(true)
        .setMaxLength(1500))
    .addStringOption((option) =>
      option.setName('descricao').setDescription('Descrição do painel').setRequired(false).setMaxLength(2000))
    .addStringOption((option) =>
      option
        .setName('placeholder')
        .setDescription('Texto do menu de seleção (apenas no modo menu)')
        .setRequired(false)
        .setMaxLength(150)),
  async execute(interaction) {
    const channel = interaction.options.getChannel('canal', true);
    const mode = interaction.options.getString('tipo', true);
    const title = interaction.options.getString('titulo', true);
    const description = interaction.options.getString('descricao') || '';
    const placeholder = interaction.options.getString('placeholder') || undefined;
    const roleIds = parseRoleIds(interaction.options.getString('cargos', true), interaction.guild);

    if (roleIds.length === 0) {
      throw new UserError('Nenhum cargo válido foi encontrado. Mencione os cargos ou informe os IDs.');
    }

    if (mode === 'buttons' && roleIds.length > 25) {
      throw new UserError('O modo de botões aceita no máximo 25 cargos.');
    }

    const { message } = await rolePanels.createPanel(interaction, {
      channelId: channel.id,
      mode,
      title,
      description,
      roles: roleIds,
      placeholder,
    });

    await interaction.reply({
      content: `Painel de cargos publicado em ${channel}! ${message.url}`,
      ephemeral: true,
    });
  },
};
