'use strict';

const config = require('../services/config');
const { logger } = require('../utils/logger');

async function handleMemberAdd(member) {
  if (!member?.guild) return;

  try {
    const module = await config.get(member.guild.id, 'autorole');
    if (!module.enabled) return;
    if (member.user?.bot && !module.config.includeBots) return;

    const roleIds = Array.isArray(module.config.roleIds) ? module.config.roleIds : [];
    if (roleIds.length === 0) return;

    const me = member.guild.members.me;
    for (const roleId of roleIds) {
      const role = member.guild.roles.cache.get(roleId);
      if (!role) continue;
      if (role.id === member.guild.id || role.managed) continue;
      if (me && me.roles.highest.position <= role.position) {
        logger.warn(`Autorole ignorado: cargo ${role.name} está acima do cargo do bot em ${member.guild.name}.`);
        continue;
      }

      try {
        await member.roles.add(role, 'Autorole automático');
      } catch (error) {
        logger.error(`Falha ao aplicar o cargo ${role.name} em ${member.guild.name}:`, error.message);
      }
    }
  } catch (error) {
    logger.error(`Falha no autorole de ${member.guild.id}:`, error.message);
  }
}

module.exports = { handleMemberAdd };
