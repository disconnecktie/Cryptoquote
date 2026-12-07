# Cryptoquote

A modern daily quotation puzzle, developed independently from Telaryn's core services.

**Status:** foundation / development preview; not yet playable.

## Development

Requires Node.js 22.12+ and npm.

```sh
npm install
npm run dev
````

Open http://127.0.0.1:5173/cryptoquote/.

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The build output is dist/. The planned public URL is https://telaryn.app/cryptoquote/. This repository does not deploy automatically. See [architecture](docs/architecture.md).

Software license: see LICENSE. Quotation data will have documented reuse terms separately.
