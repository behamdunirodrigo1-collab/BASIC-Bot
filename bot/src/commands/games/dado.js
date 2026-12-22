'use strict';

const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const community = require('../../systems/community');
const config = require('../../services/config');
const { normalizeColor } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('dado')
    .setDescription('Rola um dado com a quantidade de faces escolhida.')
    .addIntegerOption((option) =>
      option
        .setName('faces')
        .setDescription('Quantidade de faces (padrão: 6)')
        .setRequired(false)
        .setMinValue(2)
        .setMaxValue(1000)),
  async execute(interaction) {
    if (!(await community.gamesEnabled(interaction.guildId))) {
      await interaction.reply({ content: 'Os jogos estão desativados neste servidor.', ephemeral: true });
      return;
    }

    const faces = interaction.options.getInteger('faces') || 6;
    const result = Math.floor(Math.random() * faces) + 1;
    const settings = await config.getSettings(interaction.guildId);

    const embed = new EmbedBuilder()
      .setColor(normalizeColor(settings.accentColor))
      .setTitle('🎲 Dado')
      .setDescription(`Você rolou um **d${faces}** e tirou **${result}**!`)
      .setFooter({ text: 'BASIC • Jogos' });

    await interaction.reply({ embeds: [embed] });
  },
};
