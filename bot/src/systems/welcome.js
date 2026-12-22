'use strict';

const { EmbedBuilder } = require('discord.js');
const config = require('../services/config');
const { renderVariables, isHttpUrl } = require('../utils/variables');
const { normalizeColor } = require('../utils/embeds');
const { resolveTextChannel } = require('../utils/channels');
const { logger } = require('../utils/logger');

function buildPayload(cfg, member, accentColor) {
  const content = renderVariables(cfg.message, { member, guild: member.guild });

  if (!cfg.embed) {
    return { content: content || undefined, allowedMentions: { parse: ['users'] } };
  }

  const embed = new EmbedBuilder()
    .setColor(normalizeColor(cfg.color, accentColor))
    .setTimestamp();

  const title = renderVariables(cfg.title, { member, guild: member.guild });
  if (title) embed.setTitle(title.slice(0, 256));

  if (content) embed.setDescription(content.slice(0, 4096));

  const image = renderVariables(cfg.image, { member, guild: member.guild });
  if (isHttpUrl(image)) embed.setImage(image);

  const thumbnail = renderVariables(cfg.thumbnail, { member, guild: member.guild });
  if (isHttpUrl(thumbnail)) embed.setThumbnail(thumbnail);

  const footer = renderVariables(cfg.footer, { member, guild: member.guild });
  if (footer) embed.setFooter({ text: footer.slice(0, 2048) });

  return { embeds: [embed], allowedMentions: { parse: ['users'] } };
}

async function handleMemberAdd(member) {
  if (!member?.guild || member.user?.bot) return;

  try {
    const module = await config.get(member.guild.id, 'welcome');
    if (!module.enabled || !module.config.channelId) return;

    const channel = await resolveTextChannel(member.guild, module.config.channelId);
    if (!channel) return;

    const settings = await config.getSettings(member.guild.id);
    await channel.send(buildPayload(module.config, member, settings.accentColor));
  } catch (error) {
    logger.error(`Falha ao enviar boas-vindas em ${member.guild.id}:`, error.message);
  }
}

module.exports = { handleMemberAdd, buildPayload };
