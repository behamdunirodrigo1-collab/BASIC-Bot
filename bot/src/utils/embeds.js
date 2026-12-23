'use strict';

const { EmbedBuilder } = require('discord.js');

const BRAND_COLOR = '#5865F2';

function normalizeColor(color, fallback = BRAND_COLOR) {
  if (typeof color !== 'string') return fallback;
  const clean = color.trim();
  return /^#[0-9a-fA-F]{6}$/.test(clean) ? clean : fallback;
}

function truncate(value, max) {
  if (typeof value !== 'string') return '';
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

module.exports = {
  normalizeColor,
  truncate,
};
