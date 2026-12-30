#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
file=routes/portal.yml
grep -q 'tls: {}' "$file" || exit 0
for host in rdumesh.org www.rdumesh.org; do
    ips=$(getent ahostsv4 "$host" | awk '{print $1}' | sort -u)
    [[ $ips == 167.71.184.249 ]] || exit 0
done
sed 's/tls: {}/tls: {certResolver: le}/' "$file" > portal.next
mv portal.next "$file"
echo "Enabled portal ACME"
