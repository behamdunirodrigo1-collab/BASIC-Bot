'use strict';

const { EmbedBuilder } = require('discord.js');

const BRAND_COLOR = '#5865F2';
const FOOTER_TEXT = 'BASIC';

function normalizeColor(color, fallback = BRAND_COLOR) {
  if (typeof color !== 'string') return fallback;
  const clean = color.trim();
  return /^#[0-9a-fA-F]{6}$/.test(clean) ? clean : fallback;
}

function baseEmbed({ color, footer } = {}) {
  const embed = new EmbedBuilder()
    .setColor(normalizeColor(color))
    .setFooter({ text: footer || FOOTER_TEXT })
    .setTimestamp();
  return embed;
}

function hexToInt(color, fallback = 0x5865f2) {
  if (typeof color !== 'string') return fallback;
  const clean = color.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  return parseInt(clean, 16);
}

function truncate(value, max) {
  if (typeof value !== 'string') return '';
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

module.exports = {
  BRAND_COLOR,
  FOOTER_TEXT,
  normalizeColor,
  baseEmbed,
  hexToInt,
  truncate,
};
