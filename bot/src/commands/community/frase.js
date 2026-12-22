'use strict';

const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const community = require('../../systems/community');
const config = require('../../services/config');
const { normalizeColor } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('frase')
    .setDescription('Mostra uma frase aleatória.'),
  async execute(interaction) {
    const quote = await community.randomQuote(interaction.guildId);
    if (!quote) {
      await interaction.reply({ content: 'O módulo de comunidade está desativado neste servidor.', ephemeral: true });
      return;
    }

    const settings = await config.getSettings(interaction.guildId);
    const embed = new EmbedBuilder()
      .setColor(normalizeColor(settings.accentColor))
      .setTitle('💬 Frase do dia')
      .setDescription(quote)
      .setFooter({ text: 'BASIC • Frases' });

    await interaction.reply({ embeds: [embed] });
  },
};
