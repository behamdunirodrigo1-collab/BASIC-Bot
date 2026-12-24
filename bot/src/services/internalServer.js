'use strict';

const crypto = require('crypto');
const http = require('http');
const { logger } = require('../utils/logger');
const config = require('./config');

let server = null;

function matchesSecret(provided, expected) {
  if (typeof provided !== 'string') return false;
  const providedHash = crypto.createHash('sha256').update(provided).digest();
  const expectedHash = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(providedHash, expectedHash);
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readBody(req, limit = 1024 * 64) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('Corpo da requisição muito grande'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function startInternalServer(client) {
  if (server) return server;

  const port = Number(process.env.BOT_INTERNAL_PORT || 3001);
  const secret = process.env.INTERNAL_SECRET;

  if (!secret) {
    logger.warn('INTERNAL_SECRET não definido: a API interna do bot não será iniciada.');
    return null;
  }

  server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://127.0.0.1:${port}`);
      const provided = req.headers['x-internal-secret'];

      if (!matchesSecret(provided, secret)) {
        sendJson(res, 401, { error: 'unauthorized' });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/health') {
        sendJson(res, 200, {
          ok: true,
          bot: client.user ? client.user.tag : null,
          guilds: client.guilds.cache.size,
          uptime: Math.floor((client.uptime || 0) / 1000),
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/reload') {
        let guildId = null;
        try {
          const raw = await readBody(req);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
              sendJson(res, 400, { error: 'invalid_body' });
              return;
            }
            if (parsed.guildId != null) {
              if (typeof parsed.guildId !== 'string' || !/^\d{5,32}$/.test(parsed.guildId)) {
                sendJson(res, 400, { error: 'invalid_guild' });
                return;
              }
              guildId = parsed.guildId;
            }
          }
        } catch {
          sendJson(res, 400, { error: 'invalid_body' });
          return;
        }

        config.reload(guildId || undefined);
        logger.info(`Cache de configurações recarregado${guildId ? ` (${guildId})` : ' (global)'}.`);
        sendJson(res, 200, { ok: true, guildId });
        return;
      }

      sendJson(res, 404, { error: 'not_found' });
    } catch (error) {
      logger.error('Erro na API interna:', error.message);
      if (!res.headersSent) sendJson(res, 500, { error: 'internal_error' });
    }
  });

  server.listen(port, '127.0.0.1', () => {
    logger.success(`API interna do bot ouvindo em http://127.0.0.1:${port}`);
  });

  server.on('error', (error) => {
    logger.error('Falha ao iniciar a API interna:', error.message);
  });

  return server;
}

module.exports = { startInternalServer };
