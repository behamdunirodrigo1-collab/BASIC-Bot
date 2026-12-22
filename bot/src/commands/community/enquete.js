'use strict';

const { SlashCommandBuilder } = require('discord.js');
const polls = require('../../systems/polls');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('enquete')
    .setDescription('Cria uma enquete com votação por botões ou menu.')
    .addStringOption((option) =>
      option.setName('pergunta').setDescription('Pergunta da enquete').setRequired(true).setMaxLength(300))
    .addStringOption((option) =>
      option
        .setName('opcoes')
        .setDescription('Opções separadas por vírgula (2 a 10)')
        .setRequired(true)
        .setMaxLength(1000))
    .addChannelOption((option) =>
      option.setName('canal').setDescription('Canal onde a enquete será publicada').setRequired(false)),
  async execute(interaction) {
    const question = interaction.options.getString('pergunta', true);
    const rawOptions = interaction.options.getString('opcoes', true).split(',');
    const requestedChannel = interaction.options.getChannel('canal');

    const channel = await polls.resolveChannel(interaction, requestedChannel?.id);
    const { message } = await polls.createPoll(interaction, {
      question,
      options: rawOptions,
      channel,
    });

    await interaction.reply({ content: `Enquete criada em ${channel}! ${message.url}`, ephemeral: true });
  },
};
