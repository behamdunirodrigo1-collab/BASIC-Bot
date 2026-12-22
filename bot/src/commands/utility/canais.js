'use strict';

const { ChannelType, EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const config = require('../../services/config');
const { normalizeColor } = require('../../utils/embeds');

const TYPE_NAMES = {
  [ChannelType.GuildText]: 'Texto',
  [ChannelType.GuildVoice]: 'Voz',
  [ChannelType.GuildCategory]: 'Categoria',
  [ChannelType.GuildAnnouncement]: 'Anúncios',
  [ChannelType.GuildStageVoice]: 'Palco',
  [ChannelType.GuildForum]: 'Fórum',
  [ChannelType.GuildMedia]: 'Mídia',
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('canais')
    .setDescription('Lista os canais do servidor por categoria.'),
  async execute(interaction) {
    const { guild } = interaction;
    const settings = await config.getSettings(guild.id);

    const channels = [...guild.channels.cache.values()]
      .filter((channel) => channel.type !== ChannelType.GuildCategory)
      .sort((a, b) => a.rawPosition - b.rawPosition);

    const text = channels.filter((channel) => channel.isTextBased() && !channel.isVoiceBased());
    const voice = channels.filter((channel) => channel.isVoiceBased());
    const other = channels.filter((channel) => !text.includes(channel) && !voice.includes(channel));

    const format = (list, limit = 20) => list
      .slice(0, limit)
      .map((channel) => `<#${channel.id}>`)
      .join(' • ')
      .slice(0, 1024) || 'Nenhum';

    const embed = new EmbedBuilder()
      .setColor(normalizeColor(settings.accentColor))
      .setTitle(`Canais • ${guild.name}`)
      .addFields(
        { name: `Texto (${text.length})`, value: format(text) },
        { name: `Voz (${voice.length})`, value: format(voice) },
      )
      .setFooter({ text: `Total: ${channels.length} canais • BASIC` })
      .setTimestamp();

    if (other.length > 0) {
      embed.addFields({ name: `Outros (${other.length})`, value: format(other) });
    }

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
