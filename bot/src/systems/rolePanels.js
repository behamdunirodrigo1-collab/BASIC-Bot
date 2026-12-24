'use strict';

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  StringSelectMenuBuilder,
} = require('discord.js');
const config = require('../services/config');
const { query, withTransaction } = require('../services/database');
const { normalizeColor } = require('../utils/embeds');
const { resolveTextChannel } = require('../utils/channels');
const { UserError } = require('../utils/errors');
const { logger } = require('../utils/logger');

const STYLE_MAP = {
  primary: ButtonStyle.Primary,
  secondary: ButtonStyle.Secondary,
  success: ButtonStyle.Success,
  danger: ButtonStyle.Danger,
};

const MODES = ['buttons', 'select', 'reaction'];
const NUMBER_EMOJIS = [
  '1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟',
  '🔵', '🟢', '🟡', '🔴', '🟣', '🟠', '⚫', '⚪', '🔶', '🔷',
];

async function getPanel(panelId, guildId) {
  const rows = await query(
    'SELECT * FROM role_panels WHERE id = ? AND guild_id = ? LIMIT 1',
    [panelId, guildId],
  );
  if (rows.length === 0) return null;

  const options = await query(
    'SELECT * FROM role_panel_options WHERE panel_id = ? ORDER BY sort_order ASC, id ASC',
    [panelId],
  );

  return { ...rows[0], options };
}

function buildPanelPayload(panel, accentColor) {
  let description = panel.description || 'Selecione um cargo abaixo para recebê-lo.';

  if (panel.mode === 'reaction') {
    const lines = panel.options.map((option, index) => {
      const emoji = option.emoji || NUMBER_EMOJIS[index] || '•';
      return `${emoji} — <@&${option.role_id}>`;
    });
    description = `${panel.description ? `${panel.description}\n\n` : ''}${lines.join('\n')}`;
  }

  const embed = new EmbedBuilder()
    .setColor(normalizeColor(accentColor))
    .setTitle(String(panel.title || 'Cargos').slice(0, 256))
    .setDescription(description.slice(0, 4096))
    .setFooter({ text: 'BASIC • Cargos' });

  if (panel.mode === 'reaction') {
    return { embeds: [embed], allowedMentions: { parse: [] } };
  }

  if (panel.mode === 'select') {
    const select = new StringSelectMenuBuilder()
      .setCustomId(`rolepanel:${panel.id}`)
      .setPlaceholder(String(panel.placeholder || 'Selecione um cargo').slice(0, 150))
      .setMinValues(1)
      .setMaxValues(1);

    for (const option of panel.options.slice(0, 25)) {
      select.addOptions({
        label: String(option.label).slice(0, 100),
        value: String(option.role_id),
        description: option.description ? String(option.description).slice(0, 100) : undefined,
      });
    }

    return {
      embeds: [embed],
      components: [new ActionRowBuilder().addComponents(select)],
      allowedMentions: { parse: [] },
    };
  }

  const rows = [];
  const chunks = [];
  for (let i = 0; i < panel.options.length; i += 5) {
    chunks.push(panel.options.slice(i, i + 5));
  }

  for (const chunk of chunks.slice(0, 5)) {
    const row = new ActionRowBuilder();
    for (const option of chunk) {
      const button = new ButtonBuilder()
        .setCustomId(`role:${panel.id}:${option.role_id}`)
        .setLabel(String(option.label).slice(0, 80))
        .setStyle(STYLE_MAP[option.style] || ButtonStyle.Secondary);
      if (option.emoji) {
        try {
          button.setEmoji(option.emoji);
        } catch {
          // Emoji inválido é ignorado.
        }
      }
      row.addComponents(button);
    }
    rows.push(row);
  }

  return {
    embeds: [embed],
    components: rows,
    allowedMentions: { parse: [] },
  };
}

async function addReactions(message, panel) {
  for (let index = 0; index < panel.options.length && index < 20; index += 1) {
    const option = panel.options[index];
    const emoji = option.emoji || NUMBER_EMOJIS[index] || null;
    if (!emoji) continue;
    try {
      await message.react(emoji);
    } catch (error) {
      logger.warn(`Falha ao reagir com ${emoji}:`, error.message);
    }
  }
}

async function createPanel(interaction, { channelId, mode, title, description, roles, placeholder }) {
  if (!MODES.includes(mode)) {
    throw new UserError('Formato de painel inválido.');
  }

  const guild = interaction.guild;
  const channel = await resolveTextChannel(guild, channelId);
  if (!channel) throw new UserError('Canal inválido para publicar o painel de cargos.');

  const uniqueRoles = [...new Set(roles)];
  if (uniqueRoles.length === 0) throw new UserError('Informe pelo menos um cargo válido.');

  const validRoles = uniqueRoles
    .map((roleId) => guild.roles.cache.get(roleId))
    .filter((role) => role && !role.managed && role.id !== guild.id);

  if (validRoles.length === 0) {
    throw new UserError('Nenhum dos cargos informados pode ser atribuído pelo bot.');
  }

  const limit = mode === 'reaction' ? 20 : 25;
  if (validRoles.length > limit) {
    throw new UserError(`Este formato aceita no máximo ${limit} cargos.`);
  }

  const panelId = await withTransaction(async (tx) => {
    const result = await tx.query(
      `INSERT INTO role_panels (guild_id, channel_id, title, description, mode, placeholder)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        guild.id,
        channel.id,
        String(title || 'Cargos').slice(0, 256),
        String(description || '').slice(0, 4000),
        mode,
        placeholder ? String(placeholder).slice(0, 150) : null,
      ],
    );
    const id = result.insertId;

    for (let index = 0; index < validRoles.length; index += 1) {
      const role = validRoles[index];
      await tx.query(
        `INSERT INTO role_panel_options (panel_id, role_id, label, emoji, description, style, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          role.id,
          role.name.slice(0, 80),
          mode === 'reaction' ? NUMBER_EMOJIS[index] || null : null,
          null,
          'secondary',
          index,
        ],
      );
    }

    return id;
  });

  const panel = await getPanel(panelId, guild.id);
  const settings = await config.getSettings(guild.id);
  const payload = buildPanelPayload(panel, settings.accentColor);

  let message;
  try {
    message = await channel.send(payload);
  } catch (error) {
    await query('DELETE FROM role_panels WHERE id = ? AND guild_id = ?', [panelId, guild.id]).catch((cleanupError) => {
      logger.error('Falha ao remover painel sem mensagem publicada:', cleanupError.message);
    });
    throw error;
  }

  await query(
    'UPDATE role_panels SET message_id = ? WHERE id = ? AND guild_id = ?',
    [message.id, panelId, guild.id],
  );

  if (mode === 'reaction') {
    await addReactions(message, panel);
  }

  return { panel, message, channel };
}

async function verifyOption(panelId, roleId, guildId) {
  const rows = await query(
    `SELECT o.* FROM role_panel_options o
     INNER JOIN role_panels p ON p.id = o.panel_id
     WHERE o.panel_id = ? AND o.role_id = ? AND p.guild_id = ?
     LIMIT 1`,
    [panelId, roleId, guildId],
  );
  return rows[0] || null;
}

async function toggleRole(interaction, panelId, roleId) {
  try {
    const module = await config.get(interaction.guildId, 'roles');
    if (!module.enabled) {
      await interaction.reply({ content: 'O sistema de cargos por botões está desativado.', ephemeral: true });
      return;
    }

    const option = panelId && roleId
      ? await verifyOption(panelId, roleId, interaction.guildId)
      : null;
    if (!option) {
      await interaction.reply({ content: 'Este cargo não faz parte do painel.', ephemeral: true });
      return;
    }

    const role = interaction.guild.roles.cache.get(roleId);
    if (!role) {
      await interaction.reply({ content: 'Este cargo não existe mais.', ephemeral: true });
      return;
    }

    if (role.managed || role.id === interaction.guild.id) {
      await interaction.reply({ content: 'Este cargo não pode ser atribuído pelo bot.', ephemeral: true });
      return;
    }

    const me = interaction.guild.members.me;
    if (!me || me.roles.highest.position <= role.position) {
      await interaction.reply({
        content: 'Não consigo gerenciar este cargo: ele está acima do meu cargo na hierarquia.',
        ephemeral: true,
      });
      return;
    }

    const member = await interaction.guild.members.fetch(interaction.user.id);
    const hasRole = member.roles.cache.has(roleId);

    if (hasRole) {
      await member.roles.remove(roleId, 'Painel de cargos');
      await interaction.reply({ content: `Cargo **${role.name}** removido.`, ephemeral: true });
    } else {
      await member.roles.add(roleId, 'Painel de cargos');
      await interaction.reply({ content: `Cargo **${role.name}** adicionado.`, ephemeral: true });
    }
  } catch (error) {
    logger.error('Erro ao alternar cargo:', error);
    if (!interaction.replied) {
      await interaction.reply({ content: 'Não foi possível alterar seu cargo agora.', ephemeral: true }).catch(() => {});
    }
  }
}

async function handleButton(interaction) {
  const [, panelId, roleId] = interaction.customId.split(':');
  await toggleRole(interaction, panelId, roleId);
}

async function handleSelect(interaction) {
  const [, panelId] = interaction.customId.split(':');
  const roleId = interaction.values?.[0];
  if (!roleId) return;
  await toggleRole(interaction, panelId, roleId);
}

async function handleReaction(reaction, user, add) {
  if (user.bot) return;

  try {
    if (reaction.partial) await reaction.fetch();
    if (reaction.message.partial) await reaction.message.fetch();
  } catch {
    return;
  }

  const message = reaction.message;
  if (!message.guild) return;

  try {
    const rows = await query(
      'SELECT * FROM role_panels WHERE message_id = ? AND guild_id = ? LIMIT 1',
      [message.id, message.guild.id],
    );
    if (rows.length === 0 || rows[0].mode !== 'reaction') return;

    const panel = rows[0];
    const module = await config.get(message.guild.id, 'roles');
    if (!module.enabled) return;

    const options = await query(
      'SELECT * FROM role_panel_options WHERE panel_id = ? ORDER BY sort_order ASC, id ASC',
      [panel.id],
    );
    const emojiName = reaction.emoji.name;
    const emojiKey = reaction.emoji.id ? `${emojiName}:${reaction.emoji.id}` : emojiName;

    const option = options.find((item, index) => {
      const stored = String(item.emoji || '').trim() || NUMBER_EMOJIS[index] || '';
      return stored === emojiKey || stored === emojiName;
    });
    if (!option) return;

    const member = await message.guild.members.fetch(user.id);
    const role = message.guild.roles.cache.get(option.role_id);
    if (!role || role.managed || role.id === message.guild.id) return;

    const me = message.guild.members.me;
    if (!me || me.roles.highest.position <= role.position) return;

    if (add) {
      if (!member.roles.cache.has(role.id)) {
        await member.roles.add(role.id, 'Cargos por reação');
      }
    } else if (member.roles.cache.has(role.id)) {
      await member.roles.remove(role.id, 'Cargos por reação');
    }
  } catch (error) {
    logger.error('Erro nos cargos por reação:', error.message);
  }
}

module.exports = {
  getPanel,
  buildPanelPayload,
  createPanel,
  handleButton,
  handleSelect,
  handleReaction,
  addReactions,
};
