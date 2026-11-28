# SheetAPI

Turn a Google Sheet into a REST API. Users sign up, connect Google, pick a spreadsheet and tab, and get an endpoint at `/api/v1/{slug}` protected by an API key. It supports `GET` (with filters, search, and pagination), `POST`, `PUT`, `PATCH`, and `DELETE`. `PUT`, `PATCH`, and `DELETE` work on one row (`?rowNumber=N`) or on every row matching a filter (`?status=pending`, at most 1,000 rows). `/api/v1/{slug}/tabs/{TabName}` reaches other tabs of the same spreadsheet once the owner turns on **Allow other tabs** for that API. The full reference is the `/docs` page. Plans on `/pricing` come from `lib/plans.ts`; they are placeholders, and nothing is billed or enforced yet. The sheet stays the source of truth; MySQL only stores accounts, connections, API settings, and key hashes.

## Quick start (local)

You need Node.js `^20.19`, `^22.12`, or `24`+, and MySQL or MariaDB (XAMPP works).

1. Create a database and user, for example in the MySQL shell:

   ```sql
   CREATE DATABASE sheetapi;
   CREATE USER 'sheetapi'@'localhost' IDENTIFIED BY 'sheetapi';
   GRANT ALL ON sheetapi.* TO 'sheetapi'@'localhost';
   ```

2. Copy the settings template and fill it in:

   ```bash
   cp .env.example .env
   ```

   At minimum set `DATABASE_URL`, `JWT_SECRET`, and `TOKEN_ENCRYPTION_KEY`. The template shows commands that generate the secrets. Without `JWT_SECRET`, sign-up and login return HTTP 500.

3. Install, create the tables, and start:

   ```bash
   npm ci
   npm run db:migrate:deploy
   npm run dev
   ```

4. Open <http://localhost:3000> (use `localhost`, not `127.0.0.1`: the dev server only serves its scripts to `localhost`, so pages will not respond to clicks on `127.0.0.1`).

You can register and log in with only those settings. To connect spreadsheets you also need the Google settings below.

## Google setup

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project and enable **Google Drive API**, **Google Sheets API**, and **Google Picker API**.
2. Configure the **OAuth consent screen**. Add only the `https://www.googleapis.com/auth/drive.file` scope (plus the default sign-in scopes). `drive.file` is a non-sensitive scope: the app can only open files the user picks in the Google Picker, so no security assessment is required.
3. Create an **OAuth client ID** of type *Web application*. Add `http://localhost:3000/api/auth/google/callback` (and your production URL's `/api/auth/google/callback`) as an authorized redirect URI. Put the values in `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI`.
4. Create an **API key**, restrict it to the Picker API and your domains, and put it in `GOOGLE_PICKER_API_KEY`. Set `GOOGLE_APP_ID` to the project number if the client ID does not start with it.
5. While the consent screen is in **Testing**, only listed test users (max 100) can connect, and Google expires their refresh tokens after 7 days. Before launch: verify your domain in Google Search Console, publish `/privacy` and `/terms` on it, and switch the app to **In production**.

## Install and deployment

Prisma ORM 7.10 reads `prisma7.config.ts`. The datasource URL is `DATABASE_URL` from the environment. The schema provider is MySQL. Generated Prisma Client is written to `app/generated/prisma` and is not committed.

A `DATABASE_URL` that passes the production startup check is only a parsed `mysql://` or `mariadb://` URL. It does not mean the database can be reached or that the tables exist.

### Local development

```bash
npm ci
npm run dev
```

`npm ci` installs the lockfile and generates Prisma Client. `npm run dev` does not apply migrations.

Create or apply local migrations only against a disposable local database:

```bash
npx prisma migrate dev --config prisma7.config.ts
```

Do not point that command at a production database.

### Production

Use Node.js `^20.19`, `^22.12`, or `24` or newer. Create an empty MySQL or MariaDB database first. `prisma migrate deploy` creates tables in that database. It does not create the database itself.

Set `DATABASE_URL` and the other production variables listed below. Then, from a clean checkout:

```bash
npm ci
npm run db:migrate:deploy
npm run build
npm start
```

- Set `APP_URL` before `npm run build`, not only at runtime. The homepage, `sitemap.xml`, and `robots.txt` are prerendered, and their example URLs use `APP_URL` from the build. Without it they show `https://your-domain.com`.
- `npm ci` installs exact lockfile versions and runs `prisma generate --config prisma7.config.ts`.
- `npm run db:generate` runs that generate command again.
- `npm run build` generates the client again, then runs `next build`.
- `npm run db:migrate:deploy` runs `prisma migrate deploy --config prisma7.config.ts`. It applies the migrations already in `prisma/migrations` and does not create a new migration.
- `npm start` serves the built app. Apply migrations before starting it.

Do not run `prisma migrate dev`, `prisma migrate reset`, or `prisma db push` against production.

## Tests

`npm test` runs the isolated Node.js test files. Those tests do not use the database or Google.

`npm run test:all` runs every `lib/*.test.ts` file. That suite may read and write database rows and call a live Google account or local server. Run it only in an isolated test environment, never against production data.

To run the full suite locally: point `.env` at a disposable database, run `npm run db:migrate:deploy`, start `npm run dev`, then run `npm run test:all` in a second terminal. The route tests mock Google, but they still need `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_PICKER_API_KEY` (an `AIza…` key), and `GOOGLE_APP_ID` set, both in the server's environment and in the test's. Two tests call Google's real token endpoint and only pass with a real OAuth client.

## Public worksheet limits

A public worksheet has one header row and at most 10,000 data rows, 200 columns, and 50,000 characters in a cell. Data rows are sheet rows 2 through 10001. Reads request `A1:GS10002`. Column GS and row 10002 are probes: if Google returns either, the response is HTTP 413 `WORKSHEET_TOO_LARGE` and no rows are returned. The same error is returned for a cell longer than 50,000 characters.

POST checks that limit before it appends. A sheet that already has 10,000 data rows is not written. A successful POST reports the row number from Google's `updatedRange`, not from the earlier row count. PUT, PATCH, and DELETE also refuse a cell, column, or row outside those limits before they change the sheet. An existing row inside the limit can still be replaced, patched, or deleted.

Google omits empty trailing rows and columns. A blank row between data rows still counts. Content that begins only after an empty probe, past row 10002 or column GS, is outside the read. Two appends at the same moment can still both pass the pre-check; if Google then places a row on the probe, that response is 413 even though the row was already appended.

## Rate limiting

Sign-in, registration, and password reset are limited per client IP. A public API call that sends a bearer key is limited by a hash of that key. The thresholds are unchanged.

This app is not behind a chosen hosting proxy, and a route `Request` does not include the TCP address of the caller. `X-Forwarded-For` and `X-Real-IP` are ignored until `RATE_LIMIT_TRUSTED_PROXY_HOPS` is set, so every caller without an API key shares one bucket named `unknown`.

Before production, terminate client connections at a reverse proxy you control. That proxy must append the address it actually accepted, or replace the header with that address. Then set `RATE_LIMIT_TRUSTED_PROXY_HOPS` to the number of those proxies, from 1 to 5. One proxy is `1`. The limiter reads that many entries from the right of `X-Forwarded-For`, never the first address. Leave the variable unset when clients can connect straight to the Node process. Setting it higher than the real proxy chain lets a caller pick a new identity again.

## Production startup checks

`instrumentation.ts` runs `assertProductionConfig` in the Node.js server runtime, before that server accepts requests. The check is skipped outside production, during `next build`, and in the Edge bundle. This app serves its routes from the Node.js runtime. Local development keeps its current defaults.

Production startup requires these settings. Errors name the variable and do not print the value:

- `JWT_SECRET`: at least 32 characters, with enough distinct characters
- `TOKEN_ENCRYPTION_KEY`: 64 hex characters, or 32 bytes of base64 or base64url
- `APP_URL`: `https` origin, with no user, password, path, query, or hash
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI`: `https://<APP_URL host>/api/auth/google/callback`
- `GOOGLE_PICKER_API_KEY`, plus `GOOGLE_APP_ID` when the client id does not start with the Cloud project number
- `DATABASE_URL`: a `mysql://` or `mariadb://` URL with user, password, host, and database name. Startup does not open a connection.
- `SMTP_HOST`, `SMTP_PORT`, and `EMAIL_FROM`. Set `SMTP_USER` and `SMTP_PASSWORD` together, or omit both.
- `ALLOW_INSECURE_COOKIES` and `RATE_LIMIT_DISABLED` must not be turned on

`RATE_LIMIT_TRUSTED_PROXY_HOPS` is not required yet. Leave it unset until the hosting proxy is chosen. A value other than `0` through `5` stops startup. Unset means every caller without an API key shares the `unknown` bucket.
