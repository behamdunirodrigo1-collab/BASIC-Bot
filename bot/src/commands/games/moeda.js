'use strict';

const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const community = require('../../systems/community');
const config = require('../../services/config');
const { normalizeColor } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('moeda')
    .setDescription('Joga uma moeda para o alto.'),
  async execute(interaction) {
    if (!(await community.gamesEnabled(interaction.guildId))) {
      await interaction.reply({ content: 'Os jogos estão desativados neste servidor.', ephemeral: true });
      return;
    }

    const result = Math.random() < 0.5 ? 'Cara' : 'Coroa';
    const settings = await config.getSettings(interaction.guildId);

    const embed = new EmbedBuilder()
      .setColor(normalizeColor(settings.accentColor))
      .setTitle('🪙 Cara ou coroa')
      .setDescription(`Deu **${result}**!`)
      .setFooter({ text: 'BASIC • Jogos' });

    await interaction.reply({ embeds: [embed] });
  },
};
