# arteeh.com Hub multiplayer

Personal presence server for `https://arteeh.com` (`hub` room). Uses
Networked-Aframe’s easyrtc adapter over Socket.IO for signaling and direct WebRTC
data channels for avatar poses. STUN defaults to Cloudflare’s free anycast STUN
(`stun:stun.cloudflare.com:3478`, configurable via `STUN_URLS`); TURN uses
short-lived one-hour HMAC-SHA1 credentials for `TURN_HOST`.

Application and room admission are bound to `https://arteeh.com` (`hub`).
Incoming poses are sanitized on each client, and the service tracks anonymous
daily visitor and portfolio portal counts.

Run behind nginx and Cloudflare Tunnel (`ORIGIN_TLS=0` on internal network) or
with `ORIGIN_TLS=1` for direct TLS termination. Never publish `credentials/`.

A built-in minimal statistics and diagnostics page is served at `/`
(also `/statistics` and `/statistics.json`; set `STATISTICS_ENABLED=0` to disable).
