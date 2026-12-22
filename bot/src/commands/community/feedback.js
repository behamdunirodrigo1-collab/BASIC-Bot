'use strict';

const { SlashCommandBuilder } = require('discord.js');
const feedback = require('../../systems/feedback');
const config = require('../../services/config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('feedback')
    .setDescription('Envia um feedback para a equipe do servidor.')
    .addStringOption((option) =>
      option
        .setName('mensagem')
        .setDescription('Escreva seu feedback')
        .setRequired(true)
        .setMaxLength(1000)),
  async execute(interaction) {
    const { channel } = await feedback.createFeedback(interaction);
    const module = await config.get(interaction.guildId, 'feedback');
    await interaction.reply({
      content: module.config.message || `Feedback enviado em ${channel}. Obrigado!`,
      ephemeral: true,
    });
  },
};
