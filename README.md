# gta6.mmahad.com

I'm keeping this separate from [my website](https://www.mmahad.com), just like [the map](https://maps.mmahad.com).

## CI

GitHub Actions checks the workflow on pull requests and pushes to `main`. You can also run it from the Actions tab.

Once the site is in `app/` or the repo root, CI uses Node.js 24 and pnpm. Commit `pnpm-lock.yaml` alongside `package.json`. CI runs the `lint`, `typecheck` and `test` scripts when they're available, then runs `build`.
