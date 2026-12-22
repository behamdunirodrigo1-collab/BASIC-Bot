'use strict';

const { SlashCommandBuilder } = require('discord.js');
const suggestions = require('../../systems/suggestions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('sugerir')
    .setDescription('Envia uma sugestão para o servidor.')
    .addStringOption((option) =>
      option
        .setName('sugestao')
        .setDescription('Descreva sua sugestão')
        .setRequired(true)
        .setMaxLength(1000)),
  async execute(interaction) {
    const { message, channel } = await suggestions.createSuggestion(interaction);
    await interaction.reply({
      content: `Sugestão enviada em ${channel}! ${message.url}`,
      ephemeral: true,
    });
  },
};
