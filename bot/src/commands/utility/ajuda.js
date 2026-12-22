'use strict';

const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const config = require('../../services/config');
const { normalizeColor } = require('../../utils/embeds');

const CATEGORY_LABELS = {
  utility: 'Utilidades',
  community: 'Comunidade',
  games: 'Jogos',
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ajuda')
    .setDescription('Lista todos os comandos disponíveis do BASIC.'),
  async execute(interaction, client) {
    const settings = await config.getSettings(interaction.guildId);

    const groups = new Map();
    for (const command of client.commands.values()) {
      const category = command.category || 'utility';
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category).push(command);
    }

    const embed = new EmbedBuilder()
      .setColor(normalizeColor(settings.accentColor))
      .setTitle('Central de ajuda • BASIC')
      .setDescription('Todos os comandos usam slash (`/`). Comandos marcados com 🔒 exigem **Gerenciar Servidor**.')
      .setFooter({ text: 'BASIC • Bot multifuncional' });

    for (const [category, commands] of groups.entries()) {
      const value = commands
        .sort((a, b) => a.data.name.localeCompare(b.data.name))
        .map((command) => {
          const lock = command.adminOnly ? ' 🔒' : '';
          return `**/${command.data.name}**${lock} — ${command.data.description}`;
        })
        .join('\n')
        .slice(0, 1024);

      embed.addFields({ name: CATEGORY_LABELS[category] || category, value });
    }

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
