'use strict';

const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const config = require('../../services/config');
const { normalizeColor } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('cargos')
    .setDescription('Lista os cargos do servidor.'),
  async execute(interaction) {
    const { guild } = interaction;
    const settings = await config.getSettings(guild.id);

    const roles = [...guild.roles.cache.values()]
      .filter((role) => role.id !== guild.id)
      .sort((a, b) => b.position - a.position);

    const lines = roles.slice(0, 40).map((role) => {
      const color = role.hexColor === '#000000' ? 'padrão' : role.hexColor;
      return `<@&${role.id}> • ${color}${role.managed ? ' • integrado' : ''}`;
    });

    const embed = new EmbedBuilder()
      .setColor(normalizeColor(settings.accentColor))
      .setTitle(`Cargos • ${guild.name}`)
      .setDescription(lines.join('\n').slice(0, 4096) || 'Nenhum cargo encontrado.')
      .setFooter({ text: `Total: ${roles.length} cargos • BASIC` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
