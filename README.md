# Music vs. Math

A site where anyone can try my AP Statistics experiment (does listening to music change how fast and how accurately you solve 10 simple math problems?), see the anonymous results other visitors have shared, and read my report.

- `public/` — the pages (experiment, results, report PDF)
- `src/worker.js` — Cloudflare Worker that saves and lists results in a KV namespace (`RESULTS`)

## Deploy

Cloudflare dashboard → Workers & Pages → Create → Import a repository → pick this repo. Wrangler creates the `RESULTS` KV namespace on the first deploy.

Run locally with `npx wrangler dev`.
