'use strict';

const { EmbedBuilder, SlashCommandBuilder, version: discordVersion } = require('discord.js');
const config = require('../../services/config');
const { query } = require('../../services/database');
const { normalizeColor } = require('../../utils/embeds');

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}min`);
  if (parts.length === 0) parts.push(`${seconds}s`);
  return parts.join(' ');
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('status')
    .setDescription('Mostra o status e as estatísticas do bot.'),
  async execute(interaction, client) {
    const settings = await config.getSettings(interaction.guildId);
    const memory = process.memoryUsage();
    const users = client.guilds.cache.reduce((sum, guild) => sum + guild.memberCount, 0);

    let databaseOnline = false;
    try {
      await query('SELECT 1');
      databaseOnline = true;
    } catch {
      databaseOnline = false;
    }

    const embed = new EmbedBuilder()
      .setColor(normalizeColor(settings.accentColor))
      .setTitle('Status • BASIC')
      .addFields(
        { name: 'Ping', value: `${Math.max(0, Math.round(client.ws.ping))} ms`, inline: true },
        { name: 'Uptime', value: formatUptime(Math.floor(client.uptime / 1000)), inline: true },
        { name: 'Servidores', value: String(client.guilds.cache.size), inline: true },
        { name: 'Usuários', value: users.toLocaleString('pt-BR'), inline: true },
        { name: 'Memória', value: `${Math.round(memory.heapUsed / 1024 / 1024)} MB`, inline: true },
        { name: 'discord.js', value: `v${discordVersion}`, inline: true },
        { name: 'Node.js', value: process.version, inline: true },
        { name: 'Banco de dados', value: databaseOnline ? 'Conectado' : 'Indisponível', inline: true },
      )
      .setFooter({ text: 'BASIC • Status do sistema' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
