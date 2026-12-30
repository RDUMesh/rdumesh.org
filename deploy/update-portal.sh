#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
exec 9>.portal.lock
flock -n 9 || exit 0
image=ghcr.io/rdumesh/portal:latest
running() { docker inspect "$(docker compose ps -q portal)" --format '{{.Image}}'; }
old=$(running)
docker pull -q "$image" >/dev/null
new=$(docker image inspect "$image" --format '{{.Id}}')
if [[ "$old" == "$new" && ${1:-} != --verify ]]; then exit 0; fi

probe() {
    local base=$1 path
    shift
    for path in / /blog/ /faq/ /repeaters/ /sitemap.xml /rdumesh-companion.json; do
        curl -fsS --max-time 10 "$@" "$base$path" || return 1
    done | sha256sum
}
deploy() { docker compose up -d --no-deps --pull never portal; }
finish() {
    rc=$?
    trap - EXIT
    docker stop -t 3 "$candidate" >/dev/null || true
    if ((rc)); then
        docker tag "$old" "$image"
        if [[ $(running) != "$old" ]]; then deploy; fi
        echo "Rejected $new and restored $old" >&2
    fi
    exit "$rc"
}
candidate=$(docker run --rm -d -p 127.0.0.1::80 "$new")
trap finish EXIT
sleep 2
base=http://$(docker port "$candidate" 80/tcp)
page=$(curl -fsS --max-time 10 "$base/")
[[ $page == *'https://rdumesh.org/'* && $page != *noindex* ]]
expected=$(probe "$base")
if [[ "$old" != "$new" ]]; then deploy; fi
for delay in 1 2 4 8; do
    sleep "$delay"
    if actual=$(probe https://rdumesh.org -k --resolve rdumesh.org:443:127.0.0.1) &&
       [[ $actual == "$expected" && $(running) == "$new" ]]; then
        echo "Verified $new"
        if [[ "$old" != "$new" ]]; then docker image rm "$old" >/dev/null || true; fi
        exit 0
    fi
done
exit 1
