'use strict';

const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const community = require('../../systems/community');
const config = require('../../services/config');
const { normalizeColor } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('curiosidade')
    .setDescription('Mostra uma curiosidade aleatória.'),
  async execute(interaction) {
    const fact = await community.randomFact(interaction.guildId);
    if (!fact) {
      await interaction.reply({ content: 'O módulo de comunidade está desativado neste servidor.', ephemeral: true });
      return;
    }

    const settings = await config.getSettings(interaction.guildId);
    const embed = new EmbedBuilder()
      .setColor(normalizeColor(settings.accentColor))
      .setTitle('💡 Curiosidade')
      .setDescription(fact)
      .setFooter({ text: 'BASIC • Curiosidades' });

    await interaction.reply({ embeds: [embed] });
  },
};
