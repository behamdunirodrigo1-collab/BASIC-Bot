'use strict';

const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const config = require('../../services/config');
const { normalizeColor } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('membros')
    .setDescription('Mostra a contagem de membros do servidor.'),
  async execute(interaction) {
    const { guild } = interaction;
    const settings = await config.getSettings(guild.id);

    const cached = guild.members.cache;
    const bots = cached.filter((member) => member.user.bot).size;
    const humans = cached.filter((member) => !member.user.bot).size;
    const approximate = cached.size < guild.memberCount;

    const embed = new EmbedBuilder()
      .setColor(normalizeColor(settings.accentColor))
      .setTitle(`Membros • ${guild.name}`)
      .addFields(
        { name: 'Total', value: String(guild.memberCount), inline: true },
        { name: 'Humanos', value: `${humans}${approximate ? ' (aprox.)' : ''}`, inline: true },
        { name: 'Bots', value: `${bots}${approximate ? ' (aprox.)' : ''}`, inline: true },
      )
      .setFooter({ text: 'BASIC • Contagem de membros' })
      .setTimestamp();

    if (guild.iconURL()) embed.setThumbnail(guild.iconURL({ size: 256, extension: 'png' }));

    await interaction.reply({ embeds: [embed] });
  },
};
