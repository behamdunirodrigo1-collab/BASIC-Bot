'use strict';

async function resolveTextChannel(guild, channelId) {
  if (!guild || !channelId) return null;

  let channel = guild.channels.cache.get(channelId);
  if (!channel) {
    try {
      channel = await guild.channels.fetch(channelId);
    } catch {
      return null;
    }
  }

  if (!channel || !channel.isTextBased() || channel.isVoiceBased()) return null;
  return channel;
}

module.exports = { resolveTextChannel };
