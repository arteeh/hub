# Hub and Greenhouse multiplayer

Both static sites use Networked-Aframe’s easyrtc adapter only. Socket.IO remains
the EasyRTC signaling transport; direct WebRTC data channels carry avatar poses.
Peers may see each other’s public IP. Microphone and camera are disabled.
Applications and room admission are bound to each world’s browser origin.
Origins are not identity credentials. Incoming poses are sanitized on each client.
The signaling service keeps the existing anonymous daily counters and portal counts.

On a Linux host behind NAT, run in this directory:

    ./configure-turn.sh <LAN-IPv4> <public-IPv4>
    podman compose up -d --build

Expose signaling via your HTTPS proxy at multiplayer.arteeh.com. TURN runs on the
host network, bound to the specified LAN address. Create a DNS-only A record for
turn.arteeh.com and forward TCP+UDP 3478 and UDP 49160–49259, preserving port
numbers. Allow those ports in the host firewall. No public AAAA unless configured
for IPv6. TURN/TCP is supported, not TURN/TLS on 443. Rerun configure-turn and
recreate turn if the public IP changes. Never publish credentials/. Browsers get
one-hour TURN credentials, not the shared secret. The relay limits allocations
and bandwidth and blocks loopback/private peers. A blank presence-server meta
tag leaves a site in solo mode. Keep the two visitors.js copies identical.
