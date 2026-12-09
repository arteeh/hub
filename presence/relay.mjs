import {createServer as http} from 'node:http';
import {createServer as https} from 'node:https';
import {readFileSync, writeFileSync, renameSync} from 'node:fs';
import {createHmac, randomBytes} from 'node:crypto';
import rtc from 'open-easyrtc';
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
  maxHttpBufferSize: 32768,
  cors: {origin: [...allowed.keys()]},
  allowRequest(req, done) {
    done(null, allowed.has(req.headers.origin) && io.engine.clientsCount < capacity * 2);
  }
});

// Each origin has its own EasyRTC application, not just a differently named room.
const secret = readFileSync(process.env.TURN_SECRET_FILE || '/run/turn.secret','utf8').trim();
if (secret.length < 32) throw Error('TURN shared secret too short');
rtc.events.on('authenticate', (socket, id, app, user, credential, msg, next) =>
  next(allowed.get(socket.handshake.headers.origin) === app ? null : Error('Wrong application')));
rtc.events.on('roomJoin', (conn, room, params, next) => {
  const socket = conn.socket;
  if (room !== allowed.get(socket.handshake.headers.origin)) return next(Error('Wrong room'));
  rtc.events.defaultListeners.roomJoin(conn, room, params, (err, result) => {
    if (!err && !socket.data.counted) {
      socket.data.counted = true;
      count(room,'visits');
      if (firstToday(room,socket.handshake.headers['cf-connecting-ip'] || socket.handshake.address)) count(room,'unique');
      socket.on('portal', id => {
        if (room === 'hub' && !socket.data.left && portals.has(id)) {
          socket.data.left = true;
          count(room,'portal:'+id);
        }
      });
    }
    next(err,result);
  });
});
rtc.events.on('getIceConfig', (conn, next) => {
  const username = Math.floor(Date.now()/1000 + 3600) + ':' + conn.getEasyrtcid();
  const host = process.env.TURN_HOST || 'turn.arteeh.com';
  next(null,[{urls:['stun:'+host+':3478']},
    {urls:['turn:'+host+':3478?transport=udp','turn:'+host+':3478?transport=tcp'],
     username, credential:createHmac('sha1',secret).update(username).digest('base64')}]);
});
rtc.listen(null,io,{apiEnable:false,demosEnable:false,roomDefaultEnable:false,
  sessionEnable:false, sessionCookieEnable:false,roomMaxConnection:capacity,logLevel:'error'}, err => {
  if (err) throw err;
  server.listen(8080,'0.0.0.0');
});

function shutdown() {
  save();
  io.close(() => process.exit(0));
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
