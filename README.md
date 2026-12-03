# DoneYet?

**DoneYet?** is a web app for students that keeps every task and deadline in one place and nudges you by email before things are due. Notes live next to the tasks, so the planning for a piece of work and the work itself stay together. It runs in the browser on a phone or a laptop and can be installed like an app.

Live at [doneyet.app](https://doneyet.app). This repository holds the whole app: the React website (`client/`), the Express API (the repository root) and the Postgres schema (`db/init.sql`).

## Features

- **Tasks:** lists (one per class, club or job), high / medium / low priority, due dates, an optional description, search and filters (priority, due-date range). Ticked tasks wait a moment (so you can undo), then move to a collapsible Completed section.
- **Dashboard:** leads with what's due today, then groups tasks into Today (including anything overdue), Coming up and No due date. Side panels show progress per list, the priority breakdown and recent notes.
- **Calendar view:** a month grid with each day's tasks, and a quick-add form for the selected day.
- **Email reminders:** on the due date or up to 7 days before, at a time you choose, in your timezone.
- **Repeating tasks:** daily, weekdays, weekly, every two weeks or monthly, with an end date (up to a year). Ticking one off creates the next copy.
- **Notes:** folders and subfolders, rich text (headings, lists, checklists, quotes, code, links), images and PDFs, and autosave. Any task can get its own notes folder with starter notes.
- **Drawing and handwriting:** drawing spaces inside a note, and a handwriting layer over the whole note, with pen pressure, highlighter, eraser and selection tools.
- **Google Drive backup:** one-way backup of a notes folder to your Drive as Word files.
- **AI assistants (Claude):**
  - On the dashboard, an assistant turns "chem quiz Friday, remind me the day before" into task cards you review and add, and talks through how to approach a task.
  - In Notes, an assistant explains or quizzes you on a note, or proposes edits that only change the note when you press Apply.
- **Accounts:** sign-up with email verification, password reset, changing your name and password, and deleting the account with all its data.
- **Other pages:** a landing page, a contact form, a privacy policy and terms of service.
- **Installable app (PWA):** add it to a phone's home screen or install it on a computer. It opens in its own window and loads offline.
- **Light and dark themes**, and a layout that works from phone to wide monitor.

## How it's built

| Part | Technology |
|------|------------|
| Website | React 19, Vite, React Router, Tiptap (notes editor), plain CSS with design tokens |
| API | Node.js 24, Express 5 (ES modules) |
| Database | PostgreSQL (schema and migrations in `db/init.sql`) |
| Auth | Short-lived JWT access tokens in memory, rotating refresh tokens in an httpOnly cookie, bcrypt |
| AI | Anthropic API (Claude Haiku 5.5) via `@anthropic-ai/sdk` |
| Email | Resend (production), SMTP, or printed to the log in development |
| Security | `helmet`, `express-rate-limit`, CSRF header check, parameterized SQL |
| Monitoring | Sentry (website and API) |
| Tests | Node's test runner and `supertest` (API), `oxlint` and a production build (website), on GitHub Actions |

```
client/              The website (React + Vite)
  src/pages/         One file per page (Dashboard, Notes, Account, Splash, ...)
  src/components/    Shared UI: tasks, notes (editor, drawing), assistant, auth, legal, pwa
  src/api/           Functions that call the API
  public/            Icons and the web app manifest
app.js               The Express app (middleware and routes); tests import it
server.js            Checks the environment, starts the server and background jobs
instrument.js        Starts Sentry before the app
routes/, controllers/  URL → handler mapping, and the request handlers
services/            The AI assistants, the AI budget, cloud backup (services/cloud/)
notifications/       Reminder and account emails
db/                  init.sql (schema) and the connection pool
tests/               API tests
scripts/             db:init and the AI eval
```

## Running it locally

You need Node.js 24 and PostgreSQL.

1. **Install dependencies** for the API (repository root) and the website:
   ```
   npm install
   cd client && npm install
   ```
2. **Configure the API.** Copy `.env.example` to `.env` and fill it in. `DATABASE_URL` and `JWT_SECRET` are required; everything else has a default or is optional, and each setting is explained in the file. Generate a secret with:
   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. **Create the database** (pgAdmin or `createdb`), then apply the schema:
   ```
   npm run db:init
   ```
   It's safe to re-run, and it needs re-running whenever `db/init.sql` changes.
4. **Configure the website.** In `client/.env`, set `VITE_API_URL=http://localhost:4000`.
5. **Start both:**
   ```
   npm run dev              # API on http://localhost:4000 (restarts on changes)
   cd client && npm run dev # website on http://localhost:5173
   ```

Without `ANTHROPIC_API_KEY` the assistants are off, and without the Google settings Drive backup is off; everything else works. With the default `EMAIL_TRANSPORT=console`, emails (including verification and reset links) are printed in the API's log instead of sent.

## Hosting

| Piece | Where |
|-------|-------|
| Website | Vercel, from `client/` (`client/vercel.json` sends every path to `index.html`) at `doneyet.app` |
| API | Railway at `api.doneyet.app`. `npm run db:init` runs as the pre-deploy command. |
| Database | Postgres on Railway |
| Database backups | A Railway cron service uploads a compressed `pg_dump` to a Cloudflare R2 bucket on a schedule |
| Email | Resend for reminders and account emails; Cloudflare Email Routing forwards `support@doneyet.app` |
| Errors | Sentry projects `doneyet-frontend` and `doneyet-server` |

Pushing to `main` deploys both the website and the API.

**Production settings:**

- **API (Railway):**
  - Every variable from `.env.example` that applies. That includes `NODE_ENV=production`, `TRUST_PROXY=1`, `APP_URL=https://doneyet.app`, a new `JWT_SECRET` of at least 32 characters, `EMAIL_TRANSPORT=resend` with `RESEND_API_KEY`, `ANTHROPIC_API_KEY`, the Google and `CLOUD_TOKEN_KEY` settings, and `SENTRY_DSN`.
  - The server refuses to start in production with console email, a short `JWT_SECRET`, or Drive backup set up without `CLOUD_TOKEN_KEY`.
- **Website (Vercel):**
  - `VITE_API_URL=https://api.doneyet.app` and `VITE_SENTRY_DSN`.
  - `SENTRY_AUTH_TOKEN`, a Secret, so the build uploads source maps.
- **Same site and API domain:** the site and API share a domain, so the login cookie works with `SameSite=Lax`. On unrelated domains you would need `COOKIE_SAMESITE=none`, which some browsers block.
- **Health check:** `GET /health` returns `200` when the API can reach the database.
- **Keep the API running:** reminders and Drive backups run inside the API process, so it must not be put to sleep when idle. Running more than one instance is safe, because each reminder and each backup is claimed before it runs.
- **Spend limits:**
  - Set a monthly spend limit on the Anthropic API key in the Anthropic Console.
  - Set `AI_DAILY_BUDGET_USD` low enough to fit inside it, so the app pauses the assistant itself before the hard limit is reached.
  - Set a hard usage limit in Railway.

## Tasks

### Reminders

A task with a due date can have an email reminder: "N days before the due date, at a time of day", in the user's timezone. These fields go on `POST /todos` and `PUT /todos/:id`:

| Field | Description |
|-------|-------------|
| `reminder_days_before` | `0` (on the due date) to `7`. `null` or omitted = no reminder. Requires `due_date`. |
| `reminder_time` | `HH:MM`, the user's local time. Default `09:00`. |
| `reminder_timezone` | IANA timezone, e.g. `America/New_York`. Default `UTC`. |

- **How it's stored:** the API stores the resulting moment as `remind_at`, and rejects a new or changed reminder whose time has already passed.
- **Sending:** every minute the server sends any due reminders on open tasks, each one once (`reminder_sent_at` is set). Changing the reminder or the due date re-arms it.
- **Missed reminders:** reminders missed by more than 6 hours, for example while the server was down, are skipped.
- **Only verified addresses** get reminders.
- **Code:** delivery lives in `notifications/`. `reminders.js` builds the message and sends it to each channel in its `CHANNELS` list; email (`channels/email.js`) is the only one.

### Repeating tasks

| Field | Description |
|-------|-------------|
| `recurrence` | `daily`, `weekdays`, `weekly`, `biweekly` or `monthly`. `null` or omitted = doesn't repeat. Requires `due_date`. |
| `recurrence_until` | `YYYY-MM-DD`, the last date a copy may be due. Required with `recurrence`, on or after the due date, and at most a year after it. |

- **Next copy:** ticking off a repeating task creates the next copy in the same transaction. The copy keeps the title, description, list, priority, reminder and repeat rule. Its reminder moves with the new due date, and one that would already be in the past is marked as sent, not sent late.
- **Months:** monthly keeps the day of the month where it can.
- **Ticking twice:** un-ticking and ticking again doesn't make a second copy.
- **Calendar:** `GET /todos?repeating=open` returns only the open copy of each repeating task, which the calendar uses to show upcoming repeats.

### Email settings

```
EMAIL_TRANSPORT=console            # console (default) | ethereal | smtp | resend
EMAIL_FROM="DoneYet? <reminders@example.com>"
APP_URL=http://localhost:5173      # used for links in emails

# Only for EMAIL_TRANSPORT=resend
RESEND_API_KEY=re_...

# Only for EMAIL_TRANSPORT=smtp
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false                  # true for port 465
SMTP_USER=...
SMTP_PASS=...
```

- `console`: prints each email to the server log; nothing is sent.
- `ethereal`: sends to a throwaway [Ethereal](https://ethereal.email) inbox and logs a link to view it.
- `smtp`: real delivery through an SMTP server.
- `resend`: real delivery through [Resend](https://resend.com)'s HTTPS API. Production uses this, because Railway's Hobby plan blocks SMTP ports. `EMAIL_FROM` must be on a domain verified in Resend.

## Notes

- **Structure:** folders and subfolders, up to 5 levels deep.
- **Notes:** rich text (headings, lists, checklists, quotes, code, links). Images show inline and PDFs as attachment chips. Paste or drop files straight into a note. Notes save automatically as you type.
- **Task folders:** adding a task to Notes (the notes button on a task, or "Add task" on the Notes page) gives it a folder. The folder shows the task's due date, priority and status, and comes with "Plan the timeline" and "Topics to cover" starter notes. Deleting the task keeps the folder as an ordinary one.
- **Files:** PNG, JPEG, GIF, WebP and PDF, checked against the file's bytes; 10 MB each and 200 MB per account.
  - Stored in Postgres (`note_attachments`).
  - Shown through short-lived signed links, because `<img>` tags can't send the access token.
  - Files a note no longer uses are deleted when it's saved, once they're a day old, so undo can still bring them back.
- **Drawing:** a drawing space is a block in the note's document. A handwriting layer can also go over the whole note. Both save, undo and copy like the rest of the note. A note with handwriting keeps a fixed 760px page, scaled to fit narrow screens, so the ink stays next to the words it was written by.
- **Code:**
  - `client/src/pages/Notes.jsx` (loaded only when opened, since it carries the editor).
  - `client/src/components/notes/` (editor, extensions, dashboard panel, `drawing/`).
  - `controllers/notes.controller.js`.

### Google Drive backup

A notes folder can be backed up to the user's Google Drive (Folder settings → Sync). It's **one-way**: the folder, its subfolders and their notes are copied to a `DoneYet` folder in Drive, and nothing is read back.

- **Files:**
  - Each note becomes a Word file (`.docx`, opens in Google Docs and Word), with its PNG, JPEG and GIF images embedded.
  - Drawings are drawn out as PNGs on the server.
  - Handwritten notes are backed up as pictures of the page, followed by the typed text.
  - Attachments Word can't embed (PDFs, WebP images) are saved next to their note as `<Note> - <file>`.
- **Access:** the `drive.file` scope only, so DoneYet? can see the files it created and nothing else. Sign-in is OAuth 2 with PKCE and a single-use `state`. Tokens are stored encrypted (AES-256-GCM, key from `CLOUD_TOKEN_KEY`).
- **When it runs:**
  - Any change to notes, folders or attachments flags the user's backups. A background worker (every minute) syncs a flagged folder once the user has stopped editing for a minute. **Back up now** runs one straight away.
  - Unchanged files are skipped. Renamed or moved items are renamed or moved in Drive. Anything deleted in the app goes to Drive's bin.
  - Failures retry with back-off (1, 2, 4… minutes, up to 6 hours).
- **If Google stops accepting the token** (revoked, password change), backups pause and the folder settings show **Reconnect**.
- **Code:**
  - `services/cloud/`: `google.js` is the Drive client, `sync.js` the engine and worker, `docx.js` the note-to-Word converter, `inkImage.js` the drawing rasteriser, and `crypto.js` the token encryption.
  - Another provider (OneDrive, Dropbox) would be one more module shaped like `google.js`, registered in `providers.js`.

**Setting up Google Drive:**

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project and enable the **Google Drive API**.
2. **OAuth consent screen:** user type *External*. Add the app name, support email and the `.../auth/drive.file` scope (plus `openid`, `email`, `profile`). While it's in *Testing*, only listed test users can connect; publishing it doesn't need Google's security review, since `drive.file` is non-sensitive.
3. **Credentials → OAuth client ID**, type *Web application*. Add the redirect URIs `http://localhost:4000/cloud/google-drive/callback` and `https://api.doneyet.app/cloud/google-drive/callback`.
4. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `API_URL` (if it isn't `http://localhost:PORT`) and, in production, `CLOUD_TOKEN_KEY`. Restart the API: the log no longer says cloud backup is off.

## AI assistants

Both assistants use Claude Haiku 5.5 (`claude-haiku-5-5`) with a small tool loop (at most 4 model calls per message). **The model never writes to the database.** It can only propose; the student confirms.

**Task assistant (dashboard, bottom-right button):**

- **Adding tasks:** "chem quiz friday and math 201 problem set monday, remind me the day before at 8pm" gives one editable card per task. A task is only saved when the student presses **Add task**, through the normal `POST /todos`.
- **Talking through a task:** "How should I approach my history essay?" looks the task up and replies with a short plan. It proposes the steps as tasks only if the student says yes.
- **Tools:**
  - `propose_task` is validated with the same `parseTodoFields` as `POST /todos`.
  - `list_open_tasks` is read-only.
- **Dates:** the prompt includes today's date, a calendar of the next three weeks (so "friday" resolves correctly) and the student's list names.
- **History:** one conversation per user (`ai_messages`), kept to the latest 200 messages. The model sees the last 20.
- **Code:** `services/ai.js`, `controllers/ai.controller.js`, `client/src/components/assistant/`.

**Notes assistant (Notes page):**

- **What it does:** explains a note, quizzes the student on it, or finds gaps. It can read the open note and look up a few others.
- **Edits:** it proposes edits (add text, or replace a passage). The student sees each one and presses **Apply** to make it in the editor.
- **Untrusted text:** note text is treated as data, because notes can contain pasted text from anywhere.
- **Limits per message:** caps on reads, edits, note length and input tokens.
- **Code:** `services/notesAi.js`, `controllers/notesAi.controller.js`, `client/src/components/notes/NotesAssistant.jsx`.

**Shared:**

- **Spending caps:**
  - Each user can send `AI_USER_DAILY_MESSAGES` messages a day (default 20), and at most 20 per 10 minutes.
  - Every API call's token usage is metered into `ai_spend_daily`. Once the day's estimated spend reaches `AI_DAILY_BUDGET_USD` (default $5), the assistants pause for everyone until the next UTC day. That bounds the cost however many accounts someone creates.
  - A failed message doesn't count against the user. The prices used for the estimate are in `services/aiBudget.js`; update them if the model or pricing changes.
- **Errors:**
  - `400` for bad input.
  - `429` for the rate limit or the daily message limit (`code: "AI_USER_DAILY_LIMIT"`).
  - `503` when the assistant is unavailable (no key, timeout, outage) or the daily budget is reached (`code: "AI_DAILY_BUDGET"`).
  - The rest of the app works either way.
- **Setup:** set `ANTHROPIC_API_KEY`. It is only read on the server.
- **Privacy:**
  - **Sent to Anthropic:** chat messages, list names, today's date and the timezone. When the assistants look things up, the open tasks' title, due date, list and priority, or the text of the notes they read, are sent too.
  - **Never sent:** the student's name and email.
- **Eval:** `npm run eval:ai` runs 30 one-message chats from `scripts/ai-parse-cases.json` and prints pass/fail per field. It makes real API calls. `npm run eval:ai -- <id>` runs only matching cases.

## Accounts and sign-in

- **Passwords** need at least 8 characters, an uppercase letter, a number and a symbol (max 72, bcrypt's limit). The rules live in `utils/validation.js`, mirrored for the live checklist in `client/src/auth/passwordRules.js`.
- **Email addresses** must be well-formed, and their domain must publish mail servers (MX records), which catches typos like `gmial.con`.
- **Verification:**
  - Registering emails a one-time link (valid 24 hours). Users can't log in until they open it and enter their password, which also logs them in.
  - The password step stops someone from registering a student's address with their own password and getting the student to verify it.
  - Signing up again with an unverified address doesn't change the existing account. The inbox gets a "finish setting up" email instead.
- **Sessions:**
  - Access tokens last 1 hour and live only in the website's memory. When a request returns `401`, the website calls `/auth/refresh` for a new one.
  - The refresh token is an `httpOnly` cookie (`nudge_refresh`, path `/auth`, `SameSite=Lax`, `Secure` in production), so page scripts can never read it.
  - Requests that use the cookie need `credentials: 'include'` and the `X-Requested-With: nudge` header, which blocks other sites from triggering them (CSRF).
  - Refresh tokens rotate on every use and expire after 7 days.
  - Each access token carries the user's `token_version`, checked on every request, so a password reset or change ends every session at once.
- **Login lockout:** besides the per-IP limit, failed logins are counted per email address. After 10 failures in 15 minutes, that address gets `429` with `code: "ACCOUNT_LOCKED"` until the 15 minutes pass. Unknown addresses lock the same way, so a lock doesn't reveal whether an account exists. A password reset lifts it.
- **Forgot password:** emails a one-time link (valid 1 hour). The response is the same whether or not the email has an account. Setting a new password logs out every session and confirms the email address.
- **Account settings** (`/account`):
  - **Name:** change it.
  - **Password:** change it with the current one. Every other device is logged out and this one stays signed in.
  - **Email:** can't be changed; a different address means a different account.
  - **Delete account:** after re-entering the password, deletes all of the account's data (`ON DELETE CASCADE`).
- **Stored secrets:** only hashes of refresh, reset and verification tokens are stored.

## Contact form

`/contact` sends a message (name, email, topic, message) to `SUPPORT_EMAIL` (`support@doneyet.app`), with Reply-To set to the sender.

- **Nothing is stored.**
- **Anyone can use it**, so it's rate limited per IP.
- **No mail to typed addresses:** it never emails the address the visitor typed.
- **Bots:** it drops submissions that fill a hidden field only bots see.

## Installable app and monitoring

- **Installable app (PWA):**
  - `client/public/manifest.webmanifest` and the icons in `client/public/icons/`.
  - A service worker, built by a plugin in `client/vite.config.js` from `client/src/pwa/sw.js`, caches the site's own files so the app opens offline.
  - It never caches API responses, so no tasks or account data are stored on the device.
  - It registers only in production builds.
- **Sentry:**
  - **API:** `instrument.js`, loaded with `--import` by `npm start` and `npm run dev`. It reports 5xx errors.
  - **Website:** `client/src/instrument.js`.
  - **Both** are off unless their DSN is set, so tests and local runs without it send nothing.
  - **Replays:** sessions are recorded only when an error happens, and all text and inputs are masked.

## API reference

All routes except sign-in, the contact form, the Drive callback and signed file links need an `Authorization: Bearer <accessToken>` header.

### Auth

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/auth/register` | Create an unverified user and email a verification link (does not log in) |
| POST | `/auth/login` | Log in. Returns the user and an access token, and sets the refresh cookie. Unverified accounts get `403` with `code: "EMAIL_NOT_VERIFIED"` |
| POST | `/auth/verify-email` | Confirm an email with the link's `token` and the account's `password`; logs in. A wrong password gets `401` with `code: "VERIFY_PASSWORD_MISMATCH"` and leaves the link usable |
| POST | `/auth/resend-verification` | Email a new verification link (same response whether or not the address is registered; 60s cooldown) |
| POST | `/auth/refresh` | Swap the refresh cookie for a new access token (rotates the cookie). Needs `X-Requested-With: nudge` |
| POST | `/auth/logout` | Revoke this browser's refresh token and clear the cookie. Needs `X-Requested-With: nudge` |
| POST | `/auth/forgot-password` | Email a password reset link (same response whether or not the address is registered; 60s cooldown) |
| POST | `/auth/reset-password` | Set a new `password` with the emailed `token`. Logs out every session |
| PATCH | `/auth/account` | Rename the signed-in user. Body: `{ name }` |
| POST | `/auth/password` | Change the password. Body: `{ currentPassword, newPassword }`. Logs out every other session and returns this device's new `accessToken` |
| DELETE | `/auth/account` | Permanently delete the account and all of its data. Body: `{ password }` |

### Todos

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/todos` | The user's todos (open first, soonest due first). Supports `?page=`, `?limit=`, `?category=` (one list), `?priority=` (comma-separated), `?search=` (title contains), `?dueFrom=` / `?dueTo=` (`YYYY-MM-DD`, inclusive) and `?repeating=open` |
| GET | `/todos/stats` | Dashboard summary: totals, `dueToday` / `overdue`, priority counts, per-list progress, next due tasks. Pass `?today=YYYY-MM-DD` |
| POST | `/todos` | Create a todo. Optional: `description`, `due_date`, `priority` (default `medium`), `category` (list, default `General`), a [reminder](#reminders) and a [repeat](#repeating-tasks) |
| PUT | `/todos/:id` | Update a todo (must be the user's) |
| PUT | `/todos/lists/:name` | Rename a list: moves all of the user's todos in `:name` to the body's `name` (renaming to an existing list merges them) |
| DELETE | `/todos/:id` | Delete a todo (must be the user's) |

### Notes

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/notes/tree` | All folders (with their linked task, if any) and notes (titles and previews, no bodies) |
| GET | `/notes/recent` | The latest edited notes (`?limit=`, default 5) and the total count |
| POST | `/notes/folders` | Create a folder: `{ name, parent_id? }` (up to 5 levels) |
| PUT | `/notes/folders/:id` | Rename and/or move: `{ name?, parent_id? }` (`null` = top level) |
| DELETE | `/notes/folders/:id` | Delete a folder with its subfolders, notes and attachments |
| POST | `/notes/task-folders` | Get a task's notes folder: `{ todo_id }`, created the first time |
| POST | `/notes` | Create a note: `{ folder_id?, title? }` |
| GET | `/notes/:id` | A note with its document (`content`, Tiptap JSON) and attachments, with fresh signed links |
| PUT | `/notes/:id` | Save any of `{ title, content, folder_id }`. Documents are capped at 1 MB |
| DELETE | `/notes/:id` | Delete a note and its attachments |
| POST | `/notes/:id/attachments` | Upload one file as the raw body: `Content-Type` is the file's type, `X-Filename` its URL-encoded name |
| DELETE | `/notes/attachments/:id` | Delete an attachment |
| GET | `/notes/attachments/:id/file?exp=&sig=` | Serve a file from a signed link (no token; links last up to 6 hours) |

### AI

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/ai/chat` | The task assistant's saved conversation and whether it's `available` |
| POST | `/ai/chat` | Send `{ message, today, timezone }`. Returns the stored messages; the assistant's may carry task cards in `drafts` |
| DELETE | `/ai/chat` | Clear the conversation |
| PATCH | `/ai/chat/messages/:id/drafts/:index` | Mark a card `added` or `dismissed` |
| GET | `/ai/notes` | Whether the notes assistant is available, and the messages left today |
| POST | `/ai/notes` | Send a message about the open note. Returns the reply and any proposed edits |

### Google Drive backup

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/cloud` | Providers, whether each is set up on the server, and the user's connection |
| POST | `/cloud/:provider/connect` | `{ folder_id? }` → `{ url }`: the provider's sign-in page |
| GET | `/cloud/:provider/callback` | Where the provider sends the browser back (identified by `state`). Redirects to `/notes?cloud_result=...` |
| DELETE | `/cloud/:provider` | Disconnect: revokes the token and stops every backup (files in Drive stay) |
| GET | `/cloud/folders/:folderId` | The folder's backup status, or the parent folder whose backup covers it |
| PUT | `/cloud/folders/:folderId/:provider` | Back the folder up. `409` if a parent or subfolder is already backed up |
| DELETE | `/cloud/folders/:folderId/:provider` | Stop backing it up (files in Drive stay) |
| POST | `/cloud/folders/:folderId/:provider/sync` | Back up now and wait. `409` if one is running, or `code: "CLOUD_REAUTH"` if the user must reconnect |

### Other

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/contact` | Send a contact-form message (no sign-in needed) |
| GET | `/health` | `200` when the API can reach the database |

## Tests

```
npm test
```

- **API tests** in `tests/`, run with Node's test runner and `supertest`. They cover:
  - auth, sessions, verification, lockout, password reset and account changes;
  - todos, including reminders and repeats;
  - notes, attachments and Drive backup (with a fake Drive);
  - both assistants' routes, and the contact form.
- **No real model calls:** the tests never call the AI model; that's what `npm run eval:ai` is for.
- **Separate database:** `TEST_DATABASE_URL`, or your `DATABASE_URL` with `_test` added to the name (`todo_api` → `todo_api_test`), created automatically. It's wiped between tests, so the tests refuse to run unless its name ends in `_test`.
- **CI:** on GitHub, `.github/workflows/ci.yml` runs the API tests against a fresh Postgres, plus the website's lint and build, on every push and pull request.
