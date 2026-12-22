'use strict';

const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const config = require('../../services/config');
const { normalizeColor } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('usuario')
    .setDescription('Mostra informações sobre um membro.')
    .addUserOption((option) =>
      option.setName('membro').setDescription('Membro a consultar (padrão: você)').setRequired(false)),
  async execute(interaction) {
    const target = interaction.options.getMember('membro') || interaction.member;
    const user = target.user || target;
    const settings = await config.getSettings(interaction.guildId);

    const roles = target.roles?.cache
      ? target.roles.cache
        .filter((role) => role.id !== interaction.guild.id)
        .sort((a, b) => b.position - a.position)
        .map((role) => `<@&${role.id}>`)
        .slice(0, 15)
        .join(', ')
      : '';

    const embed = new EmbedBuilder()
      .setColor(normalizeColor(settings.accentColor))
      .setTitle(user.tag || user.username)
      .setThumbnail(user.displayAvatarURL({ size: 256, extension: 'png' }))
      .addFields(
        { name: 'ID', value: `\`${user.id}\``, inline: true },
        { name: 'Apelido', value: target.nickname || 'Nenhum', inline: true },
        { name: 'Bot', value: user.bot ? 'Sim' : 'Não', inline: true },
        { name: 'Conta criada', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:F>`, inline: true },
      )
      .setFooter({ text: 'BASIC • Informações do usuário' });

    if (target.joinedTimestamp) {
      embed.addFields({
        name: 'Entrou no servidor',
        value: `<t:${Math.floor(target.joinedTimestamp / 1000)}:F>`,
        inline: true,
      });
    }

    if (roles) {
      embed.addFields({ name: `Cargos (${target.roles.cache.size - 1})`, value: roles.slice(0, 1024) });
    }

    await interaction.reply({ embeds: [embed] });
  },
};
