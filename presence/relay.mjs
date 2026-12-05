import {createServer as http} from 'node:http';
import {createServer as https} from 'node:https';
import {readFileSync, writeFileSync, renameSync} from 'node:fs';
import {createHmac, randomBytes} from 'node:crypto';
import {Server} from 'socket.io';

const allowed = new Map([
  [process.env.HUB_ORIGIN || 'https://arteeh.com', 'hub'],
  [process.env.GREENHOUSE_ORIGIN || 'https://greenhouse.arteeh.com', 'greenhouse']
]);
const capacity = 40;

// Anonymous counters: arrivals per site and portal walk-throughs, per day.
// No addresses, IDs or timestamps are kept. COUNTS_FILE persists them.
// Unique visitors: the address is hashed with a random secret that lives
// only in memory and is replaced, with the day's hashes, at midnight.
const portals = new Set(['greenhouse', 'github', 'x', 'linkedin', 'ito', 'ki', 'hexwar']);
const countsFile = process.env.COUNTS_FILE;
let counts = {total: {}, days: {}};
try {
  if (countsFile) counts = JSON.parse(readFileSync(countsFile, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  if (!countsFile) return;
  try {
    writeFileSync(countsFile + '.tmp', JSON.stringify(counts, null, 1) + '\n');
    renameSync(countsFile + '.tmp', countsFile);
  } catch (error) {
    console.error('Could not save counts:', error.message);
  }
}
const today = () => new Date().toLocaleDateString('sv-SE', {timeZone: 'Europe/Amsterdam'});
let seen = {day: '', secret: null, codes: new Set()};
function firstToday(room, address) {
  const day = today();
  if (seen.day !== day) seen = {day, secret: randomBytes(32), codes: new Set()};
  if (!address || seen.codes.size >= 100000) return false;
  const code = createHmac('sha256', seen.secret).update(room + '\n' + address).digest('base64url').slice(0, 16);
  if (seen.codes.has(code)) return false;
  seen.codes.add(code);
  return true;
}
function count(room, key) {
  const day = today();
  // A sum of daily uniques is not a unique count, so those stay per day.
  for (const scope of key === 'unique' ? [counts.days[day] ??= {}] : [counts.total, counts.days[day] ??= {}]) {
    const site = scope[room] ??= {};
    site[key] = (site[key] ?? 0) + 1;
  }
  saveTimer ??= setTimeout(save, 10000);
}
function handleRequest(req, res) {
  const ok = req.url === '/health' && req.method === 'GET';
  res.writeHead(ok ? 200 : 404, {'content-type': 'text/plain'});
  res.end(ok ? 'ok\n' : 'not found\n');
}
const server = process.env.ORIGIN_TLS === '1' ? https({
  key: readFileSync('/run/origin.key'),
  cert: readFileSync('/run/origin.pem'),
  minVersion: 'TLSv1.2'
}, handleRequest) : http(handleRequest);
const io = new Server(server, {
  serveClient: false,
  maxHttpBufferSize: 4096,
  cors: {origin: [...allowed.keys()]},
  allowRequest(req, done) {
    done(null, allowed.has(req.headers.origin) && io.engine.clientsCount < capacity * 2);
  }
});

const vector = (v, limit) => v && [v.x, v.y, v.z].every(n => Number.isFinite(n) && Math.abs(n) <= limit)
  ? {x: v.x, y: v.y, z: v.z} : undefined;

io.on('connection', socket => {
  const room = allowed.get(socket.handshake.headers.origin);
  const networkId = `visitor-${socket.id}`;
  const joinedTime = Date.now();
  let joined = false;
  let paint;
  const joinDeadline = setTimeout(() => socket.disconnect(), 8000);

  const occupantsChanged = () => {
    const occupants = {};
    for (const id of io.sockets.adapter.rooms.get(room) ?? []) {
      occupants[id] = io.sockets.sockets.get(id).data.joinedTime;
    }
    io.to(room).emit('occupantsChanged', {occupants});
  };

  socket.on('joinRoom', data => {
    if (joined || data?.room !== room || !room ||
        (io.sockets.adapter.rooms.get(room)?.size ?? 0) >= capacity) return socket.disconnect();
    clearTimeout(joinDeadline);
    joined = true;
    socket.data.joinedTime = joinedTime;
    socket.join(room);
    socket.emit('connectSuccess', {joinedTime});
    occupantsChanged();
    count(room, 'visits');
    // Only Cloudflare can reach the relay, so its header is the visitor.
    const address = socket.handshake.headers['cf-connecting-ip'] || socket.handshake.address;
    if (firstToday(room, address)) count(room, 'unique');
  });

  let leftBy;
  socket.on('portal', id => {
    if (!joined || leftBy || room !== 'hub' || !portals.has(id)) return;
    leftBy = id;
    count(room, 'portal:' + id);
  });

  // One non-persistent robot per socket. Rebuild outgoing packets so clients
  // cannot choose another owner, template, room, network ID, or entity type.
  function update(data) {
    if (data?.template !== '#visitor-robot-v1') return;
    const c = data.components;
    const position = vector(c?.[0], 32);
    const rotation = vector(c?.[1], 361);
    const validPaint = Number.isInteger(c?.[2]) && c[2] >= 0 && c[2] < 8;
    const full = data.isFirstSync === true;
    if (full && (!position || !rotation || !validPaint)) return;
    if (full) paint ??= c[2];
    if (paint === undefined || (!full && !position && !rotation)) return;
    return {
      networkId, owner: socket.id, creator: socket.id, lastOwnerTime: joinedTime,
      template: '#visitor-robot-v1', persistent: false, parent: null, isFirstSync: full,
      // NAF uses named fields to place a brand-new entity before lerping
      // numbered schema fields during subsequent updates.
      components: full ? {0: position, 1: rotation, 2: paint, position, rotation}
        : {0: position, 1: rotation}
    };
  }

  let tokens = 60;
  let last = Date.now();
  for (const event of ['send', 'broadcast']) {
    socket.on(event, packet => {
      if (!joined || !packet) return;
      const now = Date.now();
      tokens = Math.min(60, tokens + (now - last) * .035);
      last = now;
      if (tokens < 1) return;
      tokens--;
      const target = event === 'broadcast' ? room :
        typeof packet.to === 'string' && packet.to !== socket.id &&
        io.sockets.adapter.rooms.get(room)?.has(packet.to) ? packet.to : null;
      if (!target) return;

      const input = packet.type === 'u' ? packet.data :
        packet.type === 'um' && packet.data?.d?.length === 1 ? packet.data.d[0] : null;
      const data = update(input);
      if (data) socket.to(target).emit(event, {from: socket.id, type: 'u', data});
    });
  }

  socket.on('disconnect', () => {
    clearTimeout(joinDeadline);
    if (joined) occupantsChanged();
  });
});

server.listen(8080, '0.0.0.0');

function shutdown() {
  save();
  io.close(() => process.exit(0));
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
