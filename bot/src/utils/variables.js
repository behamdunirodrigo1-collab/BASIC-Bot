'use strict';

/**
 * Substitui variáveis de mensagem pelos dados reais do membro/servidor.
 * Variáveis suportadas:
 *   {user} {user.name} {user.tag} {user.id} {user.avatar}
 *   {server} {server.id} {server.icon}
 *   {memberCount} {createdAt} {joinedAt}
 */
function renderVariables(template, { member, guild, user }) {
  if (typeof template !== 'string' || template.length === 0) return '';

  const targetUser = user || member?.user;
  if (!targetUser) return template;

  const avatar = targetUser.displayAvatarURL
    ? targetUser.displayAvatarURL({ size: 256, extension: 'png' })
    : '';
  const guildIcon = guild?.iconURL ? guild.iconURL({ size: 256, extension: 'png' }) : '';

  const map = {
    '{user}': `<@${targetUser.id}>`,
    '{user.name}': targetUser.username || '',
    '{user.tag}': targetUser.tag || targetUser.username || '',
    '{user.id}': targetUser.id,
    '{user.avatar}': avatar || '',
    '{server}': guild?.name || '',
    '{server.id}': guild?.id || '',
    '{server.icon}': guildIcon || '',
    '{memberCount}': guild?.memberCount != null ? String(guild.memberCount) : '',
    '{createdAt}': targetUser.createdTimestamp
      ? `<t:${Math.floor(targetUser.createdTimestamp / 1000)}:D>`
      : '',
    '{joinedAt}': member?.joinedTimestamp
      ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>`
      : '',
  };

  return template.replace(/\{(?:user|server|memberCount|createdAt|joinedAt)(?:\.[a-zA-Z]+)?\}/g, (match) => {
    return Object.prototype.hasOwnProperty.call(map, match) ? map[match] : match;
  });
}

function isHttpUrl(value) {
  return typeof value === 'string' && /^https?:\/\//i.test(value.trim());
}

module.exports = { renderVariables, isHttpUrl };
