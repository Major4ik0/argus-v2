#!/usr/bin/env bash
# Package the release from an explicit allowlist. Never include local settings or game data.
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(cat VERSION)
[[ $version =~ ^[0-9]+(\.[0-9]+){3,4}$ ]]
name="argus-offline-v$version"
image="argus_v$version.tar.gz"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/$name/docs/deploy"
cp -- "$image" argus-pg-backup.tar.gz SHA256SUMS install.sh compose.cs.yaml compose.snoki.yaml "$tmp/$name/"
cp -- docs/deploy/{installer,cs,snoki}.md "$tmp/$name/docs/deploy/"
chmod 755 "$tmp/$name/install.sh"
(cd "$tmp/$name" && sha256sum --strict -c SHA256SUMS)
tar --owner=0 --group=0 --numeric-owner -C "$tmp" -cf - "$name" | gzip -1 > "$name.tar.gz"
mkdir "$tmp/check"
tar -xzf "$name.tar.gz" -C "$tmp/check"
(cd "$tmp/check/$name" && bash -n install.sh && sha256sum --strict -c SHA256SUMS)
sha256sum "$name.tar.gz" > "$name.tar.gz.sha256"
