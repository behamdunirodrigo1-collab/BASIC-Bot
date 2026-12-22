'use strict';

const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const community = require('../../systems/community');
const config = require('../../services/config');
const { normalizeColor } = require('../../utils/embeds');
const { EIGHTBALL } = require('../../utils/defaults');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('8ball')
    .setDescription('Faça uma pergunta para a bola mágica.')
    .addStringOption((option) =>
      option.setName('pergunta').setDescription('Sua pergunta').setRequired(true).setMaxLength(500)),
  async execute(interaction) {
    if (!(await community.gamesEnabled(interaction.guildId))) {
      await interaction.reply({ content: 'Os jogos estão desativados neste servidor.', ephemeral: true });
      return;
    }

    const question = interaction.options.getString('pergunta', true);
    const answer = EIGHTBALL[Math.floor(Math.random() * EIGHTBALL.length)];
    const settings = await config.getSettings(interaction.guildId);

    const embed = new EmbedBuilder()
      .setColor(normalizeColor(settings.accentColor))
      .setTitle('🎱 Bola mágica')
      .addFields(
        { name: 'Pergunta', value: question.slice(0, 1024) },
        { name: 'Resposta', value: answer },
      )
      .setFooter({ text: 'BASIC • Jogos' });

    await interaction.reply({ embeds: [embed] });
  },
};
