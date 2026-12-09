#!/bin/sh
# Run in the Compose directory. Both arguments must be literal IPv4 addresses.
set -eu
[ "$#" = 2 ] || { echo "usage: $0 LAN_IP WAN_IP" >&2; exit 1; }
for ip in "$@"; do case "$ip" in ''|*[!0-9.]*) exit 1;; esac; done
umask 077
mkdir -p credentials
chmod 700 credentials
[ -s credentials/turn.secret ] || openssl rand -hex 32 > credentials/turn.secret
sed "s/LAN_IP/$1/g;s/WAN_IP/$2/g" turnserver.conf.in > credentials/turnserver.conf.new
printf 'static-auth-secret=' >> credentials/turnserver.conf.new
cat credentials/turn.secret >> credentials/turnserver.conf.new
chmod 444 credentials/turn.secret credentials/turnserver.conf.new
mv -f credentials/turnserver.conf.new credentials/turnserver.conf
