import http from 'http';
import fs from 'fs';
import path from 'path';
import { WebSocketServer } from 'ws';

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.resolve('./public');

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host}`);
  const pathname = reqUrl.pathname;
  const urlPath =
    pathname === '/' ? '/controller.html' :
    pathname === '/display' ? '/index.html' :
    pathname;
  const safePath = path.normalize(urlPath).replace(/^\.\.(\/|\\)/, '');
  const filePath = path.join(PUBLIC_DIR, safePath);

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = (
      ext === '.html' ? 'text/html' :
      ext === '.js' ? 'application/javascript' :
      ext === '.css' ? 'text/css' :
      'application/octet-stream'
    );

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });

const rooms = new Map();

function now() {
  return Date.now();
}

function normalizeRoom(room) {
  if (typeof room !== 'string') return 'default';
  const clean = room.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
  return clean.slice(0, 32) || 'default';
}

function getRoomState(room) {
  if (!rooms.has(room)) {
    rooms.set(room, {
      state: { running: false, startTime: 0, elapsed: 0 },
      clients: new Set()
    });
  }
  return rooms.get(room);
}

function getElapsed(state) {
  if (!state.running) return state.elapsed;
  return state.elapsed + (now() - state.startTime);
}

function broadcast(room, payload) {
  const entry = rooms.get(room);
  if (!entry) return;
  const message = JSON.stringify(payload);
  for (const client of entry.clients) {
    if (client.readyState === client.OPEN) client.send(message);
  }
}

function emitState(room, state) {
  broadcast(room, {
    type: 'state',
    running: state.running,
    elapsed: getElapsed(state)
  });
}

wss.on('connection', (ws, req) => {
  const url = new URL(req.url || '/', `http://${req.headers.host}`);
  const room = normalizeRoom(url.searchParams.get('room'));
  const entry = getRoomState(room);
  entry.clients.add(ws);

  ws.send(JSON.stringify({
    type: 'state',
    running: entry.state.running,
    elapsed: getElapsed(entry.state)
  }));

  ws.on('message', (data) => {
    let msg;
    try {
      msg = JSON.parse(String(data));
    } catch {
      return;
    }

    if (msg.type === 'start') {
      if (!entry.state.running) {
        entry.state.running = true;
        entry.state.startTime = now();
        emitState(room, entry.state);
      }
      return;
    }

    if (msg.type === 'pause') {
      if (entry.state.running) {
        entry.state.elapsed = getElapsed(entry.state);
        entry.state.running = false;
        emitState(room, entry.state);
      }
      return;
    }

    if (msg.type === 'reset') {
      entry.state.running = false;
      entry.state.elapsed = 0;
      entry.state.startTime = 0;
      emitState(room, entry.state);
      return;
    }
  });

  ws.on('close', () => {
    entry.clients.delete(ws);
    if (entry.clients.size === 0) rooms.delete(room);
  });
});

server.listen(PORT, () => {
  console.log(`Servidor listo en http://localhost:${PORT}`);
});
