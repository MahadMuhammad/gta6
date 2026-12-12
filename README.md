# gta6.mmahad.com

I'm keeping this separate from [my website](https://www.mmahad.com), just like [the map](https://maps.mmahad.com).

## How I deploy it

Every time I push to `main`, Cloudflare Pages updates [gta6.mmahad.com](https://gta6.mmahad.com). The game and its [controls and development notes](app/README.md) live in `app/`.

GitHub Actions checks the workflow and runs the same build on pull requests and pushes to `main`. You can also run it from the Actions tab.

## Build locally

With Node.js 24 and pnpm 11.25.0, run `bash scripts/build-pages.sh` from the repo root.

The script looks for `app/package.json` first, then `package.json` at the root. Commit `pnpm-lock.yaml` next to it. The script runs `lint`, `typecheck` and `test` if they're defined, then runs `build`.

The build needs to produce `dist/index.html`. The script copies `dist/` into `pages-dist/`, which is the only folder Pages publishes.
