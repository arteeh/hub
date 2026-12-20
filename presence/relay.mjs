import { createServer as http, request as httpRequest } from 'node:http';
import { createServer as https, request as httpsRequest } from 'node:https';
import { readFileSync } from 'node:fs';
import { createHmac } from 'node:crypto';
import { createCounterStore } from './counters.mjs';
import { createStatisticsTracker } from './statistics.mjs';

function runHealthcheck() {
  const tls = process.env.ORIGIN_TLS === '1';
  const port = Number(process.env.PORT) || 8080;
  const req = (tls ? httpsRequest : httpRequest)(
    {
      host: '127.0.0.1',
      port,
      path: '/health',
      method: 'GET',
      timeout: 4000,
      ...(tls ? { rejectUnauthorized: false } : {})
    },
    (res) => {
      res.resume();
      process.exit(res.statusCode === 200 ? 0 : 1);
    }
  );
  req.on('timeout', () => {
    req.destroy();
    process.exit(1);
  });
  req.on('error', () => process.exit(1));
  req.end();
}

const allowed = new Map([[process.env.HUB_ORIGIN || 'https://arteeh.com', new Set(['hub'])]]);
const stunUrls = (process.env.STUN_URLS || 'stun:stun.cloudflare.com:3478')
  .split(',')
  .map((part) => part.trim())
  .filter((part) => /^stuns?:[^\s\p{Cc}]+$/iu.test(part));
const resolvedStunUrls = stunUrls.length > 0 ? stunUrls : ['stun:stun.cloudflare.com:3478'];
const capacity = 40;

const MAX_PORTALS_PER_ROOM = 24;
const MAX_PORTALS_PER_OWNER = 4;
const MAX_PORTAL_TTL_MS = 600_000;
const MIN_PORTAL_TTL_MS = 1000;
const MAX_PORTAL_ID_LENGTH = 64;
const MAX_PORTAL_OWNER_LENGTH = 32;
const MAX_PORTAL_TITLE_LENGTH = 80;
const MAX_PORTAL_URL_LENGTH = 2048;
const MAX_PORTAL_COORD = 10_000;
const PORTAL_CONTROL_RE = /[\p{Cc}]/u;

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

function sanitizeShortText(raw, maxLen) {
  if (typeof raw !== 'string') return '';
  let cleaned = raw
    .replace(/[\p{Cc}]+/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
  if (cleaned.length > maxLen) cleaned = cleaned.slice(0, maxLen).trim();
  return cleaned;
}

function validatePortalUrl(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_PORTAL_URL_LENGTH || PORTAL_CONTROL_RE.test(trimmed)) return null;
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  if (parsed.username !== '' || parsed.password !== '') return null;
  if (!parsed.hostname || parsed.origin === 'null') return null;
  if (parsed.href.length > MAX_PORTAL_URL_LENGTH) return null;
  return parsed.href;
}

function parsePortalPosition(raw) {
  let x;
  let y;
  let z;
  if (Array.isArray(raw) && raw.length === 3) {
    x = Number(raw[0]);
    y = Number(raw[1]);
    z = Number(raw[2]);
  } else if (raw && typeof raw === 'object') {
    x = Number(raw.x);
    y = Number(raw.y);
    z = Number(raw.z);
  } else {
    return null;
  }
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
  if (Math.abs(x) > MAX_PORTAL_COORD || Math.abs(y) > MAX_PORTAL_COORD || Math.abs(z) > MAX_PORTAL_COORD) return null;
  return [round4(x), round4(y), round4(z)];
}

function createRoomPortalStore() {
  const rooms = new Map();

  function pruneRoom(roomName, now) {
    const map = rooms.get(roomName);
    if (!map) return null;
    for (const [key, entry] of map.entries()) {
      if (entry.expiresAt <= now) map.delete(key);
    }
    if (map.size === 0) {
      rooms.delete(roomName);
      return null;
    }
    return map;
  }

  function toWire(entry, now) {
    const ttlMs = Math.max(MIN_PORTAL_TTL_MS, Math.floor(entry.expiresAt - now));
    return {
      portalKey: entry.portalKey,
      id: entry.id,
      ownerId: entry.ownerId,
      owner: entry.owner,
      audience: 'anyone-here',
      url: entry.url,
      title: entry.title,
      position: entry.position.slice(),
      rotationY: entry.rotationY,
      ttlMs,
      createdAt: entry.createdAt
    };
  }

  return {
    upsert(roomName, ownerId, rawPortal, now = Date.now()) {
      const cleanRoom = sanitizeShortText(roomName, MAX_PORTAL_ID_LENGTH);
      const cleanOwnerId = sanitizeShortText(ownerId, MAX_PORTAL_ID_LENGTH);
      if (!cleanRoom || !cleanOwnerId || !rawPortal || typeof rawPortal !== 'object') return null;
      if (rawPortal.audience !== 'anyone-here') return null;

      const id = sanitizeShortText(rawPortal.id, MAX_PORTAL_ID_LENGTH);
      if (!id) return null;
      const url = validatePortalUrl(rawPortal.url);
      if (!url) return null;
      const position = parsePortalPosition(rawPortal.position);
      if (!position) return null;
      const rotY = Number(rawPortal.rotationY);
      if (!Number.isFinite(rotY)) return null;
      const rawTtlMs = Number(rawPortal.ttlMs);
      if (!Number.isFinite(rawTtlMs) || rawTtlMs <= 0) return null;

      const ttlMs = Math.min(MAX_PORTAL_TTL_MS, Math.max(MIN_PORTAL_TTL_MS, Math.floor(rawTtlMs)));
      const owner = sanitizeShortText(rawPortal.owner, MAX_PORTAL_OWNER_LENGTH);
      const title = sanitizeShortText(rawPortal.title, MAX_PORTAL_TITLE_LENGTH) || new URL(url).hostname;
      const portalKey = `${cleanOwnerId}:${id}`;
      const createdAt = Number.isFinite(Number(rawPortal.createdAt)) ? Number(rawPortal.createdAt) : now;

      let map = pruneRoom(cleanRoom, now);
      if (!map) {
        map = new Map();
        rooms.set(cleanRoom, map);
      }

      if (!map.has(portalKey)) {
        let ownerCount = 0;
        for (const existing of map.values()) {
          if (existing.ownerId === cleanOwnerId) ownerCount += 1;
        }
        if (ownerCount >= MAX_PORTALS_PER_OWNER) return null;
        if (map.size >= MAX_PORTALS_PER_ROOM) return null;
      }

      const entry = {
        portalKey,
        id,
        ownerId: cleanOwnerId,
        owner,
        url,
        title,
        position,
        rotationY: round4(rotY),
        createdAt,
        expiresAt: now + ttlMs
      };
      map.set(portalKey, entry);
      return toWire(entry, now);
    },

    remove(roomName, ownerId, rawTarget, now = Date.now()) {
      const cleanRoom = sanitizeShortText(roomName, MAX_PORTAL_ID_LENGTH);
      const cleanOwnerId = sanitizeShortText(ownerId, MAX_PORTAL_ID_LENGTH);
      if (!cleanRoom || !cleanOwnerId) return null;

      let rawId = '';
      if (typeof rawTarget === 'string') {
        const prefix = `${cleanOwnerId}:`;
        rawId = rawTarget.startsWith(prefix) ? rawTarget.slice(prefix.length) : rawTarget;
      } else if (rawTarget && typeof rawTarget === 'object') {
        if (typeof rawTarget.id === 'string' && rawTarget.id.trim()) {
          rawId = rawTarget.id;
        } else if (typeof rawTarget.portalKey === 'string') {
          const prefix = `${cleanOwnerId}:`;
          if (rawTarget.portalKey.startsWith(prefix)) {
            rawId = rawTarget.portalKey.slice(prefix.length);
          }
        }
      }

      const id = sanitizeShortText(rawId, MAX_PORTAL_ID_LENGTH);
      if (!id) return null;
      const portalKey = `${cleanOwnerId}:${id}`;

      const map = pruneRoom(cleanRoom, now);
      let removed = false;
      if (map) {
        removed = map.delete(portalKey);
        if (map.size === 0) rooms.delete(cleanRoom);
      }
      return { removed, portalKey, ownerId: cleanOwnerId, id };
    },

    snapshot(roomName, now = Date.now()) {
      const cleanRoom = sanitizeShortText(roomName, MAX_PORTAL_ID_LENGTH);
      if (!cleanRoom) return [];
      const map = pruneRoom(cleanRoom, now);
      if (!map) return [];
      const list = [];
      for (const entry of map.values()) list.push(toWire(entry, now));
      return list;
    }
  };
}

const portalStore = createRoomPortalStore();
const portals = new Set([
  'greenhouse',
  'square',
  'lounge',
  'avatars',
  'github',
  'x',
  'linkedin',
  'ito',
  'ki',
  'hexwar'
]);
async function startServer() {
  const { default: generalUtil } = await import('open-easyrtc/lib/general_util.js');
  generalUtil.checkModules = () => {};
  const { default: rtc } = await import('open-easyrtc');
  const { Server } = await import('socket.io');

  const turnHost = process.env.TURN_HOST || 'turn.arteeh.com';
  const statsEnabled = process.env.STATISTICS_ENABLED !== '0';
  const counters = createCounterStore({
    file: process.env.COUNTS_FILE || '',
    timeZone: process.env.COUNTS_TIMEZONE || 'Europe/Amsterdam',
    onError(error) {
      console.error('Could not save counts:', error.message);
    }
  });
  const roomsConfig = [];
  for (const [origin, roomSet] of allowed.entries()) {
    for (const room of roomSet) roomsConfig.push({ origin, room });
  }
  let io = null;
  const statistics = createStatisticsTracker({
    service: 'Arteeh Presence',
    roomsConfig,
    roomCapacity: capacity,
    maxClients: capacity * 2,
    mode: 'public',
    originTls: process.env.ORIGIN_TLS === '1',
    trustProxyHeader: 'cf-connecting-ip',
    stunUrls: resolvedStunUrls,
    turnHost,
    turnPort: 3478,
    turnTls: false,
    turnTtlSeconds: 3600,
    counters,
    portalStore,
    getRoomOnlineCount(roomName) {
      return io?.sockets?.adapter?.rooms?.get(`aw-portals:${roomName}`)?.size ?? 0;
    },
    getEngineClientsCount() {
      return io?.engine?.clientsCount ?? 0;
    }
  });

  function handleRequest(req, res) {
    if (statsEnabled && statistics.handleHttp(req, res)) {
      return;
    }
    const ok = req.url === '/health' && (req.method === 'GET' || req.method === 'HEAD');
    res.writeHead(ok ? 200 : 404, {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff'
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    res.end(ok ? 'ok\n' : 'not found\n');
  }
  const server =
    process.env.ORIGIN_TLS === '1'
      ? https(
          {
            key: readFileSync(process.env.ORIGIN_KEY_FILE || '/run/origin.key'),
            cert: readFileSync(process.env.ORIGIN_CERT_FILE || '/run/origin.pem'),
            minVersion: 'TLSv1.2'
          },
          handleRequest
        )
      : http(handleRequest);
  io = new Server(server, {
    serveClient: false,
    maxHttpBufferSize: 32768,
    cors: { origin: [...allowed.keys()] },
    allowRequest(req, done) {
      if (!allowed.has(req.headers.origin)) {
        statistics.recordRejectedOrigin();
        done(null, false);
        return;
      }
      if (io.engine.clientsCount >= capacity * 2) {
        statistics.recordRejectedCapacity();
        done(null, false);
        return;
      }
      done(null, true);
    }
  });
  io.on('connection', () => {
    statistics.recordConnection();
  });

  const secret = readFileSync(process.env.TURN_SECRET_FILE || '/run/turn.secret', 'utf8').trim();
  if (secret.length < 32) throw Error('TURN shared secret too short');
  rtc.events.on('authenticate', (socket, _id, app, _user, _credential, _msg, next) => {
    const rooms = allowed.get(socket.handshake.headers.origin);
    if (!rooms || !rooms.has(app)) {
      statistics.recordRejectedApp();
      return next(Error('Wrong application'));
    }
    next(null);
  });
  rtc.events.on('roomLeave', (conn, room, next) => {
    const socket = conn && conn.socket;
    if (socket && room) {
      socket.leave(`aw-portals:${room}`);
      if (socket.data.awPortalsRoom === room) socket.data.awPortalsRoom = '';
    }
    statistics.recordRoomLeave();
    rtc.events.defaultListeners.roomLeave(conn, room, next);
  });
  rtc.events.on('roomJoin', (conn, room, params, next) => {
    const socket = conn.socket;
    const rooms = allowed.get(socket.handshake.headers.origin);
    if (!rooms || !rooms.has(room) || (typeof conn.getAppName === 'function' && conn.getAppName() !== room)) {
      statistics.recordRejectedRoom();
      return next(Error('Wrong room'));
    }
    rtc.events.defaultListeners.roomJoin(conn, room, params, (err, result) => {
      if (!err) {
        if (!socket.data.counted) {
          socket.data.counted = true;
          const rawIp = socket.handshake.headers['cf-connecting-ip'];
          const addr =
            typeof rawIp === 'string' && rawIp.trim() ? rawIp.split(',')[0].trim() : socket.handshake.address;
          counters.recordVisit(room, addr);
          socket.on('portal', (id) => {
            if (room === 'hub' && !socket.data.left && portals.has(id)) {
              socket.data.left = true;
              counters.recordEvent(room, 'portal:' + id);
            }
          });
        }

        const peerId = typeof conn.getEasyrtcid === 'function' ? String(conn.getEasyrtcid() || '') : '';
        socket.data.awPortalsRoom = room;
        socket.data.awPortalsPeerId = peerId;
        socket.join(`aw-portals:${room}`);
        statistics.recordRoomJoin();

        if (!socket.data.awPortalsBound) {
          socket.data.awPortalsBound = true;
          socket.on('aw-portal-sync', () => {
            const activeRoom = socket.data.awPortalsRoom;
            if (!activeRoom) return;
            socket.emit('aw-portal-snapshot', {
              room: activeRoom,
              portals: portalStore.snapshot(activeRoom)
            });
          });
          socket.on('aw-portal-upsert', (rawPortal) => {
            const activeRoom = socket.data.awPortalsRoom;
            const activePeer = socket.data.awPortalsPeerId;
            if (!activeRoom || !activePeer) return;
            const stored = portalStore.upsert(activeRoom, activePeer, rawPortal);
            if (stored) {
              statistics.recordPortalUpsert();
              socket.to(`aw-portals:${activeRoom}`).emit('aw-portal-upsert', stored);
            }
          });
          socket.on('aw-portal-remove', (rawTarget) => {
            const activeRoom = socket.data.awPortalsRoom;
            const activePeer = socket.data.awPortalsPeerId;
            if (!activeRoom || !activePeer) return;
            const removed = portalStore.remove(activeRoom, activePeer, rawTarget);
            if (removed) {
              statistics.recordPortalRemove();
              socket.to(`aw-portals:${activeRoom}`).emit('aw-portal-remove', {
                portalKey: removed.portalKey,
                ownerId: removed.ownerId,
                id: removed.id
              });
            }
          });
        }

        socket.emit('aw-portal-snapshot', {
          room,
          portals: portalStore.snapshot(room)
        });
      } else {
        statistics.recordAuthError();
      }
      next(err, result);
    });
  });
  rtc.events.on('getIceConfig', (conn, next) => {
    statistics.recordIceRequest();
    const username = Math.floor(Date.now() / 1000 + 3600) + ':' + conn.getEasyrtcid();
    const host = turnHost;
    next(null, [
      { urls: resolvedStunUrls },
      {
        urls: ['turn:' + host + ':3478?transport=udp', 'turn:' + host + ':3478?transport=tcp'],
        username,
        credential: createHmac('sha1', secret).update(username).digest('base64')
      }
    ]);
  });
  rtc.listen(
    null,
    io,
    {
      apiEnable: false,
      demosEnable: false,
      roomDefaultEnable: false,
      sessionEnable: false,
      sessionCookieEnable: false,
      roomMaxConnection: capacity,
      logLevel: 'error'
    },
    (err) => {
      if (err) throw err;
      server.listen(Number(process.env.PORT) || 8080, process.env.BIND || '0.0.0.0');
    }
  );

  function shutdown() {
    counters.flush();
    io.close(() => process.exit(0));
  }
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

if (process.argv.includes('--healthcheck')) {
  runHealthcheck();
} else {
  await startServer();
}
