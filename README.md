# Smart Money Tracker
MERN personal finance app: accounts (cash/bank), income, expenses, internal transfers, UPI as a payment method, search/filter/pagination, budgets, recurring transactions, reports, CSV import/export, receipt uploads.

## Run
```
cd server && cp .env.example .env   # set MONGODB_URI and JWT_SECRET
npm install && npm run dev          # http://localhost:5000/api/health
cd client && cp .env.example .env && npm install && npm run dev   # http://localhost:5173
cd server && npm test               # unit tests
```
MongoDB: local `mongodb://127.0.0.1:27017/smart-money-tracker`, or a MongoDB Atlas URI. Atlas (replica set) enables multi-document transactions; on standalone MongoDB the service falls back to non-transactional updates.

## Accounting rules
Income adds to its account; expense subtracts; transfer moves money between two accounts and is never income/expense. UPI is only a payment method (no Google Pay/PhonePe balance). All balance changes go through `server/src/services/financeService.js`: edit = reverse old effect then apply new; delete = reverse.

## Recurring processing
`jobs/recurringJob.js` runs at startup and hourly. Each due occurrence is created with key `<recurringId>:<YYYY-MM-DD>` in a unique sparse index, so restarts or repeated runs cannot create duplicates.

## Receipts
JPG/PNG/WebP, max 5 MB, stored on disk in `UPLOAD_DIR/<userId>/` (random filenames); only the filename is saved in MongoDB. Files are served only to their owner. Note: Render's disk is ephemeral; use a persistent disk or object storage in production.

## API (all under /api, JWT Bearer except auth/health)
POST /auth/register, /auth/login · GET /health · GET/POST /accounts, DELETE /accounts/:id · GET/POST /transactions, PUT/DELETE /transactions/:id (query: search,type,method,category,account,from,to,sort,page,limit) · POST/GET /transactions/:id/receipt · GET /dashboard · GET/POST/PUT/DELETE /budgets · GET/POST/PUT/DELETE /recurring, POST /recurring/process · GET /reports · GET /export/csv · POST /import/preview, /import/confirm (CSV columns: date,description,amount,type[,category,method,reference])

## Tests
`cd server && npm test`. `tests/csv.test.js` (unit) passed in the build environment. `tests/api.test.js` (Supertest: auth, balances, transfers, edit/delete, isolation, search, budget warning, CSV, PDF, recurring idempotency) uses `MONGODB_URI_TEST` if set, otherwise mongodb-memory-server (needs internet to download a MongoDB binary). **It was written but NOT executed** here (download blocked); run it on your machine and fix any failures. No frontend tests yet.

## Docs
`docs/openapi.yaml` (OpenAPI/Swagger), `docs/CODE0_USAGE.md` (template for you to fill honestly).

## Deploy notes
Client: Vercel (set VITE_API_URL). Server: Render (set MONGODB_URI, JWT_SECRET, CLIENT_URL). Not deployed by me.

## Known limitations
- Integration tests unexecuted (see above); client never exercised against a live server; no React Testing Library tests.
- Receipts on local disk (ephemeral on Render). No screenshots/demo link included. Code0 log must be written by you.
