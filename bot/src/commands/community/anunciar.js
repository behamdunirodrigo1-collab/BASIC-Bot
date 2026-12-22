'use strict';

const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const { normalizeColor } = require('../../utils/embeds');
const { isHttpUrl } = require('../../utils/variables');
const { UserError } = require('../../utils/errors');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('anunciar')
    .setDescription('Publica um anúncio em formato de embed.')
    .addChannelOption((option) =>
      option.setName('canal').setDescription('Canal do anúncio').setRequired(true))
    .addStringOption((option) =>
      option.setName('titulo').setDescription('Título do anúncio').setRequired(true).setMaxLength(256))
    .addStringOption((option) =>
      option.setName('mensagem').setDescription('Conteúdo do anúncio').setRequired(true).setMaxLength(4000))
    .addStringOption((option) =>
      option.setName('cor').setDescription('Cor em hexadecimal (ex.: #5865F2)').setRequired(false).setMaxLength(7))
    .addStringOption((option) =>
      option.setName('imagem').setDescription('URL de uma imagem (opcional)').setRequired(false).setMaxLength(500)),
  async execute(interaction) {
    const channel = interaction.options.getChannel('canal', true);
    const title = interaction.options.getString('titulo', true);
    const description = interaction.options.getString('mensagem', true);
    const color = interaction.options.getString('cor') || '#5865F2';
    const image = interaction.options.getString('imagem');

    if (!channel?.isTextBased?.()) {
      throw new UserError('O canal selecionado não aceita mensagens.');
    }

    const embed = new EmbedBuilder()
      .setColor(normalizeColor(color))
      .setTitle(title)
      .setDescription(description)
      .setFooter({ text: `Anúncio enviado por ${interaction.user.tag}` })
      .setTimestamp();

    if (isHttpUrl(image)) embed.setImage(image);

    const message = await channel.send({ embeds: [embed] });
    await interaction.reply({ content: `Anúncio publicado em ${channel}! ${message.url}`, ephemeral: true });
  },
};
