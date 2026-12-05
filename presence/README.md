# Visitor presence

The Hub and Greenhouse remain static sites. When configured, they use
[Networked-Aframe](https://github.com/networked-aframe/networked-aframe)
with its Socket.IO adapter to share anonymous robot avatars.

## Run the relay

In this directory:

```sh
podman compose up -d --build
curl -fsS http://127.0.0.1:8089/health
```

The relay binds to loopback. On the relay host, use an HTTPS reverse proxy on
a dedicated origin (for example, `https://presence.example.com`) to forward
`/socket.io/` to `http://127.0.0.1:8089`. Enable WebSocket upgrades and keep
reverse-proxy timeouts above Socket.IO's 45-second heartbeat window. Both
WebSockets and HTTP polling use the same path. Run one instance; room state
is in memory, not shared across instances.

Set the `presence-server` meta tag in **both** sites' `index.html` files to the
relay's HTTPS origin. A blank value leaves the world in solo mode without
loading network dependencies. For local testing, use `http://localhost:8089`
and set the relay's `HUB_ORIGIN` and `GREENHOUSE_ORIGIN` environment variables
to the two distinct local static-server origins.

The rooms are separate. The relay forwards pose and one palette index per
visitor; no accounts, mic, camera, chat, or persistent visitor records.
It keeps anonymous daily counters: arrivals and unique visitors per site and
which Hub portal a visitor walked through (uniques hash the address with an
in-memory secret replaced at midnight; nothing identifying is saved), saved to `COUNTS_FILE` when set. Update the relay's
portal list when adding a portal.
Browser origins are allowlisted but are not an authentication mechanism.
A public proxy should rate-limit new connections and avoid logging visitor
addresses if logs are not needed.

`hub/js/visitors.js` is the canonical shared client. Keep Greenhouse's copy
byte-identical and bump the script URL version in both sites when changing
it. If the network schema changes, coordinate the relay and both clients.
