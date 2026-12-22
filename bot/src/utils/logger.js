'use strict';

const COLORS = {
  reset: '\x1b[0m',
  gray: '\x1b[90m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

function timestamp() {
  return new Date().toLocaleString('pt-BR', { hour12: false });
}

function format(level, color, args) {
  return [`${COLORS.gray}[${timestamp()}]${COLORS.reset}`, `${color}${level}${COLORS.reset}`, ...args];
}

const logger = {
  info(...args) {
    console.log(...format('INFO', COLORS.cyan, args));
  },
  success(...args) {
    console.log(...format('OK', COLORS.green, args));
  },
  warn(...args) {
    console.warn(...format('AVISO', COLORS.yellow, args));
  },
  error(...args) {
    console.error(...format('ERRO', COLORS.red, args));
  },
  debug(...args) {
    if (process.env.APP_DEBUG === 'true') {
      console.log(...format('DEBUG', COLORS.magenta, args));
    }
  },
};

module.exports = { logger };
