const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const SESSION_TTL_MS = 30000;
const TYPING_TTL_MS = 4000;
const MAX_MESSAGES = 100;
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '*')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp'
};

const sessions = new Map();
const typingUsers = new Map();
const messages = [];

function getCorsOrigin(req) {
  const requestOrigin = req.headers.origin;

  if (ALLOWED_ORIGINS.includes('*')) {
    return requestOrigin || '*';
  }

  if (requestOrigin && ALLOWED_ORIGINS.includes(requestOrigin)) {
    return requestOrigin;
  }

  return ALLOWED_ORIGINS[0] || '*';
}

function setCorsHeaders(req, res) {
  res.setHeader('Access-Control-Allow-Origin', getCorsOrigin(req));
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function sendJson(req, res, statusCode, payload) {
  setCorsHeaders(req, res);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function sendText(req, res, statusCode, text) {
  setCorsHeaders(req, res);
  res.writeHead(statusCode, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(text);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';

    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });

    req.on('end', () => {
      if (!raw) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(error);
      }
    });

    req.on('error', reject);
  });
}

function cleanupState() {
  const now = Date.now();

  for (const [sessionId, session] of sessions) {
    if (now - session.lastSeen > SESSION_TTL_MS) {
      sessions.delete(sessionId);
    }
  }

  for (const [username, expiresAt] of typingUsers) {
    if (expiresAt <= now || !Array.from(sessions.values()).some((session) => session.user.username === username)) {
      typingUsers.delete(username);
    }
  }
}

function buildState(forSessionId) {
  cleanupState();

  const onlineUsers = Array.from(sessions.values()).map((session) => session.user);
  const typing = Array.from(typingUsers.keys()).filter((username) => {
    const session = sessions.get(forSessionId);
    return username !== session?.user.username;
  });

  return {
    onlineUsers,
    messages,
    typing
  };
}

function touchSession(sessionId) {
  const session = sessions.get(sessionId);
  if (session) {
    session.lastSeen = Date.now();
  }
  return session;
}

function serveStatic(req, res, pathname) {
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const resolvedPath = path.normalize(path.join(ROOT, safePath));

  if (!resolvedPath.startsWith(ROOT)) {
    sendText(req, res, 403, 'Forbidden');
    return;
  }

  fs.readFile(resolvedPath, (error, data) => {
    if (error) {
      if (error.code === 'ENOENT') {
        sendText(req, res, 404, 'Not found');
        return;
      }

      sendText(req, res, 500, 'Server error');
      return;
    }

    setCorsHeaders(req, res);
    const ext = path.extname(resolvedPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': contentTypes[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    res.end(data);
  });
}

async function handleApi(req, res, url) {
  try {
    if (req.method === 'OPTIONS') {
      setCorsHeaders(req, res);
      res.writeHead(204);
      res.end();
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/health') {
      sendJson(req, res, 200, { ok: true, users: sessions.size, messages: messages.length });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/state') {
      const sessionId = url.searchParams.get('sessionId');
      if (!sessionId || !sessions.has(sessionId)) {
        sendJson(req, res, 401, { error: 'Invalid session' });
        return;
      }

      touchSession(sessionId);
      sendJson(req, res, 200, buildState(sessionId));
      return;
    }

    const body = await parseBody(req);

    if (req.method === 'POST' && url.pathname === '/api/join') {
      if (!body.user || !body.user.username) {
        sendJson(req, res, 400, { error: 'Missing user' });
        return;
      }

      const sessionId = crypto.randomUUID();
      sessions.set(sessionId, {
        user: {
          username: String(body.user.username),
          avatar: body.user.avatar || '🙂'
        },
        lastSeen: Date.now()
      });

      sendJson(req, res, 200, { sessionId, ...buildState(sessionId) });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/heartbeat') {
      if (!body.sessionId || !sessions.has(body.sessionId)) {
        sendJson(req, res, 401, { error: 'Invalid session' });
        return;
      }

      touchSession(body.sessionId);
      sendJson(req, res, 200, { ok: true });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/leave') {
      if (body.sessionId) {
        const session = sessions.get(body.sessionId);
        if (session) {
          typingUsers.delete(session.user.username);
          sessions.delete(body.sessionId);
        }
      }

      sendJson(req, res, 200, { ok: true });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/message') {
      const session = touchSession(body.sessionId);
      if (!session) {
        sendJson(req, res, 401, { error: 'Invalid session' });
        return;
      }

      if (!body.message || !body.message.id) {
        sendJson(req, res, 400, { error: 'Missing message' });
        return;
      }

      typingUsers.delete(session.user.username);

      if (!messages.some((message) => message.id === body.message.id)) {
        messages.push(body.message);
        if (messages.length > MAX_MESSAGES) {
          messages.splice(0, messages.length - MAX_MESSAGES);
        }
      }

      sendJson(req, res, 200, { ok: true });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/typing') {
      const session = touchSession(body.sessionId);
      if (!session) {
        sendJson(req, res, 401, { error: 'Invalid session' });
        return;
      }

      if (body.isTyping) {
        typingUsers.set(session.user.username, Date.now() + TYPING_TTL_MS);
      } else {
        typingUsers.delete(session.user.username);
      }

      sendJson(req, res, 200, { ok: true });
      return;
    }

    sendJson(req, res, 404, { error: 'Not found' });
  } catch (error) {
    sendJson(req, res, 500, { error: error.message || 'Server error' });
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname.startsWith('/api/')) {
    handleApi(req, res, url);
    return;
  }

  serveStatic(req, res, url.pathname);
});

setInterval(cleanupState, 5000);

server.listen(PORT, () => {
  console.log(`Chatroom server running at http://localhost:${PORT}`);
});
