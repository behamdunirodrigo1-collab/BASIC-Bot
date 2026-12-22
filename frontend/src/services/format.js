// Canais em que o bot consegue publicar mensagens diretamente (texto e anúncios).
export const TEXT_CHANNEL_TYPES = [0, 5];

export const CHANNEL_TYPE_LABELS = {
  0: 'Texto',
  2: 'Voz',
  4: 'Categoria',
  5: 'Anúncios',
  13: 'Palco',
  15: 'Fórum',
  16: 'Mídia',
};

export function guildIconUrl(guild, size = 128) {
  if (!guild?.icon || !guild?.id) return null;
  const extension = String(guild.icon).startsWith('a_') ? 'gif' : 'png';
  return `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.${extension}?size=${size}`;
}

export function userAvatarUrl(user, size = 64) {
  if (!user) return null;

  if (user.avatar) {
    const extension = String(user.avatar).startsWith('a_') ? 'gif' : 'png';
    return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${extension}?size=${size}`;
  }

  let index = 0;
  try {
    index = Number((BigInt(String(user.id || '0')) >> 22n) % 6n);
  } catch {
    index = 0;
  }

  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}

export function formatNumber(value) {
  return new Intl.NumberFormat('pt-BR').format(Number(value || 0));
}

export function formatDate(value, withTime = true) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function timeAgo(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'agora mesmo';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `há ${days} dia(s)`;
  return formatDate(value, false);
}

export function formatUptime(totalSeconds) {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}min`);
  if (parts.length === 0) parts.push(`${seconds}s`);
  return parts.join(' ');
}

export function isValidHex(value) {
  return /^#[0-9a-fA-F]{6}$/.test(String(value || ''));
}

export function hexToRgb(hex) {
  if (!isValidHex(hex)) return { r: 88, g: 101, b: 242 };
  const clean = hex.slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function hexToRgba(hex, alpha = 1) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function truncate(text, max = 80) {
  const value = String(text || '');
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export function slugId(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Substitui as variáveis suportadas pelo bot por valores de exemplo,
 * apenas para pré-visualização no painel.
 */
export function renderPreviewVariables(template, { guild, sampleUser } = {}) {
  const text = String(template || '');
  if (!text) return '';

  const user = sampleUser || {
    id: '000000000000000000',
    username: 'NovoMembro',
    tag: 'novomembro',
    avatarUrl: 'https://cdn.discordapp.com/embed/avatars/2.png',
  };

  const now = new Date().toLocaleDateString('pt-BR');
  const map = {
    '{user}': `<@${user.id}>`,
    '{user.name}': user.username,
    '{user.tag}': user.tag || user.username,
    '{user.id}': user.id,
    '{user.avatar}': user.avatarUrl || '',
    '{server}': guild?.name || 'Seu servidor',
    '{server.id}': guild?.id || '000000000000000000',
    '{server.icon}': guildIconUrl(guild, 256) || '',
    '{memberCount}': formatNumber(guild?.memberCount ?? 128),
    '{createdAt}': now,
    '{joinedAt}': now,
  };

  return text.replace(/\{(?:user|server|memberCount|createdAt|joinedAt)(?:\.[a-zA-Z]+)?\}/g, (match) => {
    return Object.prototype.hasOwnProperty.call(map, match) ? map[match] : match;
  });
}

export const SUPPORTED_VARIABLES = [
  { token: '{user}', description: 'Menção ao membro' },
  { token: '{user.name}', description: 'Nome de usuário' },
  { token: '{user.tag}', description: 'Nome com tag' },
  { token: '{user.id}', description: 'ID do usuário' },
  { token: '{user.avatar}', description: 'URL do avatar' },
  { token: '{server}', description: 'Nome do servidor' },
  { token: '{server.id}', description: 'ID do servidor' },
  { token: '{server.icon}', description: 'URL do ícone do servidor' },
  { token: '{memberCount}', description: 'Total de membros' },
  { token: '{createdAt}', description: 'Data de criação da conta' },
  { token: '{joinedAt}', description: 'Data de entrada no servidor' },
];
