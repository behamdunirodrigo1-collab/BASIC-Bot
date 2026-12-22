'use strict';

const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const community = require('../../systems/community');
const config = require('../../services/config');
const { normalizeColor } = require('../../utils/embeds');

const CHOICES = {
  pedra: { emoji: '🪨', beats: 'tesoura' },
  papel: { emoji: '📄', beats: 'pedra' },
  tesoura: { emoji: '✂️', beats: 'papel' },
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('jokenpo')
    .setDescription('Jogue pedra, papel e tesoura contra o bot.')
    .addStringOption((option) =>
      option
        .setName('escolha')
        .setDescription('Sua escolha')
        .setRequired(true)
        .addChoices(
          { name: 'Pedra', value: 'pedra' },
          { name: 'Papel', value: 'papel' },
          { name: 'Tesoura', value: 'tesoura' },
        )),
  async execute(interaction) {
    if (!(await community.gamesEnabled(interaction.guildId))) {
      await interaction.reply({ content: 'Os jogos estão desativados neste servidor.', ephemeral: true });
      return;
    }

    const player = interaction.options.getString('escolha', true);
    const keys = Object.keys(CHOICES);
    const bot = keys[Math.floor(Math.random() * keys.length)];

    let result;
    if (player === bot) result = 'Empate!';
    else if (CHOICES[player].beats === bot) result = 'Você venceu!';
    else result = 'O bot venceu!';

    const settings = await config.getSettings(interaction.guildId);
    const embed = new EmbedBuilder()
      .setColor(normalizeColor(settings.accentColor))
      .setTitle('✂️ Jokenpô')
      .addFields(
        { name: 'Você', value: `${CHOICES[player].emoji} ${player}`, inline: true },
        { name: 'Bot', value: `${CHOICES[bot].emoji} ${bot}`, inline: true },
        { name: 'Resultado', value: result, inline: false },
      )
      .setFooter({ text: 'BASIC • Jogos' });

    await interaction.reply({ embeds: [embed] });
  },
};
