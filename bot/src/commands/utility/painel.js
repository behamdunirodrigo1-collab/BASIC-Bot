'use strict';

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  SlashCommandBuilder,
} = require('discord.js');
const config = require('../../services/config');
const { normalizeColor } = require('../../utils/embeds');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('painel')
    .setDescription('Abre o painel administrativo do BASIC.'),
  async execute(interaction) {
    const settings = await config.getSettings(interaction.guildId);
    const panelUrl = process.env.PANEL_URL || 'http://localhost:5173';
    const validUrl = /^https?:\/\//i.test(panelUrl) ? panelUrl : 'http://localhost:5173';

    const embed = new EmbedBuilder()
      .setColor(normalizeColor(settings.accentColor))
      .setTitle('Painel administrativo • BASIC')
      .setDescription(
        'Gerencie boas-vindas, autorole, cargos, sugestões, enquetes, feedback, '
        + 'mensagens automáticas e muito mais sem editar nenhum arquivo.\n\n'
        + 'Clique no botão abaixo para entrar com sua conta do Discord. '
        + 'Somente administradores do servidor terão acesso às configurações.',
      )
      .setFooter({ text: 'BASIC • Acesso protegido por OAuth2' });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setStyle(ButtonStyle.Link)
        .setLabel('Abrir painel')
        .setURL(validUrl),
    );

    await interaction.reply({ embeds: [embed], components: [row], ephemeral: true });
  },
};
