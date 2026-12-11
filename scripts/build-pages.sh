#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
output="$PWD/pages-dist"
rm -rf -- "$output"

if [[ -f app/package.json ]]; then
  cd app
elif [[ ! -f package.json ]]; then
  # Publish only a 404 until the site exists.
  mkdir "$output"
  printf '%s\n' 'Not found' > "$output/404.html"
  printf '/*\n  Cache-Control: no-store\n  X-Robots-Tag: noindex\n' > "$output/_headers"
  echo "No site yet. Serving a 404 until package.json is added."
  exit 0
fi

if [[ ! -f pnpm-lock.yaml ]]; then
  echo "Commit pnpm-lock.yaml alongside package.json." >&2
  exit 1
fi

pnpm install --frozen-lockfile
pnpm run --if-present lint
pnpm run --if-present typecheck
pnpm run --if-present test
pnpm run build

if [[ ! -s dist/index.html ]]; then
  echo "Expected the build to produce $PWD/dist/index.html" >&2
  exit 1
fi
cp -R dist "$output"
