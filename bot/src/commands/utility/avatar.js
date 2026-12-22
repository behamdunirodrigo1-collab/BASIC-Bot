'use strict';

const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const config = require('../../services/config');
const { normalizeColor } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('avatar')
    .setDescription('Exibe o avatar (e o banner) de um usuário.')
    .addUserOption((option) =>
      option.setName('usuario').setDescription('Usuário a consultar (padrão: você)').setRequired(false)),
  async execute(interaction) {
    const user = interaction.options.getUser('usuario') || interaction.user;
    const settings = await config.getSettings(interaction.guildId);

    const avatar = user.displayAvatarURL({ size: 1024, extension: 'png' });
    const embed = new EmbedBuilder()
      .setColor(normalizeColor(settings.accentColor))
      .setTitle(`Avatar de ${user.tag || user.username}`)
      .setImage(avatar)
      .setDescription(`[Abrir em tamanho real](${avatar})`)
      .setFooter({ text: 'BASIC • Avatar' });

    const banner = user.bannerURL?.({ size: 1024, extension: 'png' });
    if (banner) {
      embed.setThumbnail(banner);
      embed.addFields({ name: 'Banner', value: `[Abrir banner](${banner})` });
    }

    await interaction.reply({ embeds: [embed] });
  },
};
