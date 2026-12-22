'use strict';

const { EmbedBuilder } = require('discord.js');
const config = require('../services/config');
const { truncate } = require('../utils/embeds');
const { resolveTextChannel } = require('../utils/channels');
const { logger } = require('../utils/logger');

function userTag(user) {
  if (!user) return 'Desconhecido';
  if (user.discriminator && user.discriminator !== '0') {
    return `${user.username}#${user.discriminator}`;
  }
  return user.username || 'Desconhecido';
}

function buildPayload(type, member) {
  const user = member.user || {};
  const isJoin = type === 'join';
  const mention = `<@${member.id}>`;

  const embed = new EmbedBuilder()
    .setColor(isJoin ? 0x22c55e : 0xef4444)
    .setTitle(isJoin ? 'Membro entrou' : 'Membro saiu')
    .setDescription(isJoin ? `${mention} entrou no servidor.` : `${mention} saiu do servidor.`)
    .setTimestamp();

  const author = { name: userTag(user) };
  if (typeof user.displayAvatarURL === 'function' && user.avatar) {
    author.iconURL = user.displayAvatarURL({ extension: 'png', size: 128 });
  }
  embed.setAuthor(author);

  const fields = [{ name: 'ID', value: `\`${member.id}\``, inline: true }];

  if (isJoin) {
    if (user.createdTimestamp) {
      fields.push({
        name: 'Conta criada',
        value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`,
        inline: true,
      });
    }
    fields.push({
      name: 'Membros agora',
      value: String(member.guild?.memberCount ?? '—'),
      inline: true,
    });
  } else if (member.joinedTimestamp) {
    fields.push({
      name: 'Entrou no servidor',
      value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>`,
      inline: true,
    });
  }

  embed.addFields(fields);

  const guildName = member.guild?.name ? truncate(member.guild.name, 120) : 'Servidor';
  embed.setFooter({ text: `BASIC • Registros • ${guildName}` });

  return { embeds: [embed], allowedMentions: { parse: [] } };
}

async function sendMemberLog(guild, type, member) {
  if (!guild || !member) return;

  try {
    // Bots nunca são registrados, mesmo que o módulo esteja ativo.
    if (member.user?.bot) return;

    const module = await config.get(guild.id, 'logs');
    if (!module.enabled || !module.config.channelId || !module.config.members) return;

    const channel = await resolveTextChannel(guild, module.config.channelId);
    if (!channel) return;

    await channel.send(buildPayload(type, member));
  } catch (error) {
    logger.error(`Falha ao enviar registro de membro em ${guild.id}:`, error.message);
  }
}

async function handleMemberAdd(member) {
  await sendMemberLog(member?.guild, 'join', member);
}

async function handleMemberRemove(member) {
  await sendMemberLog(member?.guild, 'leave', member);
}

module.exports = { handleMemberAdd, handleMemberRemove, buildPayload };
