'use strict';

const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const config = require('../../services/config');
const { normalizeColor } = require('../../utils/embeds');

const VERIFICATION = {
  0: 'Nenhuma',
  1: 'Baixa',
  2: 'Média',
  3: 'Alta',
  4: 'Muito alta',
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('servidor')
    .setDescription('Mostra informações detalhadas sobre este servidor.'),
  async execute(interaction) {
    const { guild } = interaction;
    const settings = await config.getSettings(guild.id);
    const owner = await guild.fetchOwner().catch(() => null);

    const embed = new EmbedBuilder()
      .setColor(normalizeColor(settings.accentColor))
      .setTitle(guild.name)
      .setThumbnail(guild.iconURL({ size: 256, extension: 'png' }))
      .addFields(
        { name: 'ID', value: `\`${guild.id}\``, inline: true },
        { name: 'Proprietário', value: owner ? `${owner.user.tag}` : 'Desconhecido', inline: true },
        { name: 'Criado em', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`, inline: true },
        { name: 'Membros', value: String(guild.memberCount), inline: true },
        { name: 'Canais', value: String(guild.channels.cache.size), inline: true },
        { name: 'Cargos', value: String(guild.roles.cache.size), inline: true },
        { name: 'Boosts', value: `${guild.premiumSubscriptionCount || 0} (nível ${guild.premiumTier})`, inline: true },
        { name: 'Verificação', value: VERIFICATION[guild.verificationLevel] || 'Desconhecida', inline: true },
        { name: 'Bot', value: 'BASIC', inline: true },
      )
      .setFooter({ text: 'BASIC • Informações do servidor' });

    if (guild.bannerURL()) embed.setImage(guild.bannerURL({ size: 1024 }));
    if (guild.description) embed.setDescription(guild.description.slice(0, 2048));

    await interaction.reply({ embeds: [embed] });
  },
};
