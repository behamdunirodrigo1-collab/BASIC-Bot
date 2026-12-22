'use strict';

const { PermissionFlagsBits } = require('discord.js');
const { logger } = require('../utils/logger');
const { UserError } = require('../utils/errors');
const activation = require('../services/activation');
const suggestions = require('../systems/suggestions');
const polls = require('../systems/polls');
const feedback = require('../systems/feedback');
const rolePanels = require('../systems/rolePanels');

/** Comandos que pertencem a um módulo (bloqueados se o plano não incluir o módulo). */
const COMMAND_MODULES = {
  anunciar: 'announcements',
  'cargo-painel': 'roles',
  curiosidade: 'community',
  frase: 'community',
  '8ball': 'community',
  dado: 'community',
  jokenpo: 'community',
  moeda: 'community',
  enquete: 'polls',
  feedback: 'feedback',
  sugerir: 'suggestions',
};

/** Comandos de utilidade (/ajuda, /painel, /avatar...) continuam liberados. */

const BUTTON_MODULES = {
  sug: 'suggestions',
  poll: 'polls',
  feedback: 'feedback',
  role: 'roles',
};

const SELECT_MODULES = {
  pollsel: 'polls',
  rolepanel: 'roles',
};

async function safeErrorReply(interaction, content) {
  try {
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp({ content, ephemeral: true });
    } else {
      await interaction.reply({ content, ephemeral: true });
    }
  } catch {
    // Interação expirada ou já respondida.
  }
}

module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {
    try {
      if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;

        const moduleKey = COMMAND_MODULES[interaction.commandName];
        if (moduleKey && interaction.guildId) {
          const notice = await activation.checkModule(interaction.guildId, moduleKey);
          if (notice) {
            await safeErrorReply(interaction, notice);
            return;
          }
        }

        if (command.adminOnly && !interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
          await safeErrorReply(interaction, 'Você precisa da permissão **Gerenciar Servidor** para usar este comando.');
          return;
        }

        await command.execute(interaction, client);
        return;
      }

      if (interaction.isButton()) {
        const prefix = interaction.customId.split(':')[0];
        const moduleKey = BUTTON_MODULES[prefix];
        if (moduleKey && interaction.guildId) {
          const notice = await activation.checkModule(interaction.guildId, moduleKey);
          if (notice) {
            await safeErrorReply(interaction, notice);
            return;
          }
        }

        if (prefix === 'sug') return await suggestions.handleButton(interaction);
        if (prefix === 'poll') return await polls.handleButton(interaction);
        if (prefix === 'feedback') return await feedback.handleButton(interaction);
        if (prefix === 'role') return await rolePanels.handleButton(interaction);
        return;
      }

      if (interaction.isStringSelectMenu()) {
        const prefix = interaction.customId.split(':')[0];
        const moduleKey = SELECT_MODULES[prefix];
        if (moduleKey && interaction.guildId) {
          const notice = await activation.checkModule(interaction.guildId, moduleKey);
          if (notice) {
            await safeErrorReply(interaction, notice);
            return;
          }
        }

        if (prefix === 'pollsel') return await polls.handleSelect(interaction);
        if (prefix === 'rolepanel') return await rolePanels.handleSelect(interaction);
      }
    } catch (error) {
      if (error instanceof UserError) {
        await safeErrorReply(interaction, error.message);
        return;
      }

      logger.error(`Erro na interação ${interaction.commandName || interaction.customId}:`, error);
      await safeErrorReply(interaction, 'Ocorreu um erro ao processar esta ação. Tente novamente.');
    }
  },
};
