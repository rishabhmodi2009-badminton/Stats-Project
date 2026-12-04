# Music vs. Math

A site where anyone can try my AP Statistics experiment (does listening to music change how fast and how accurately you solve 10 simple math problems?), see the anonymous results other visitors have shared, and read my report.

- `public/` — the pages (experiment, results, report PDF)
- `api/results.js` — Vercel function that saves and lists results in Vercel Blob

Hosted on Vercel. The project needs a Blob store connected (Storage tab), which provides `BLOB_READ_WRITE_TOKEN`.
