# DoneYet? API
The backend for **DoneYet?**, a gentle-reminder task app for students. A RESTful todo API with JWT-based authentication, built as a learning project to understand backend fundamentals.

## Tech Stack
- **Runtime**: Node.js v24
- **Framework**: Express.js (ES modules)
- **Database**: PostgreSQL
- **Auth**: JWT (access token) + refresh token rotation, bcrypt password hashing
- **Security**: `helmet`, `express-rate-limit`

## Features
- User registration and login
- Passwords hashed with bcrypt before storage
- Short-lived JWT access tokens (1 hour)
- Refresh tokens with rotation, each use invalidates the old token and issues a new one, kept in an httpOnly cookie that page scripts can't read
- Logout endpoint that revokes a refresh token
- Password reset by email, and account deletion that removes all of a user's data
- Privacy policy page (`/privacy`)
- Automated API tests and a GitHub Actions CI workflow
- Full CRUD for todos, scoped to the user
- Ownership enforcement - users only have access to their own todos to update/delete
- Pagination for todos (shows total todos and total pages)
- Rate Limiting
- Security-related HTTP headers through `helmet`

## Setup
1. Clone the repo and install dependencies:
```
npm install 
```
2. Copy `.env.example` to `.env` and fill it in. `DATABASE_URL` and `JWT_SECRET` are required (the server won't start without them); everything else has a default or is optional. Each setting is explained in the file.

Generate a secret with:
```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
3. Create the database in pgAdmin or through createdb, then run `db/init.sql` using pgAdmin's **Query Tool** or psql.
4. Start the server:
```
node server.js
```
Server runs on `http://localhost:4000` by default

## API Endpoints

### Auth

| Method | Route              | Description                                  | Auth required |
|--------|---------------------|-----------------------------------------------|----------------|
| POST   | `/auth/register`    | Create an unverified user and email a verification link (does not log in) | No |
| POST   | `/auth/login`        | Log in. Returns the user and an access token, and sets the refresh-token cookie. Unverified accounts get `403` with `code: "EMAIL_NOT_VERIFIED"` | No |
| POST   | `/auth/verify-email` | Confirm an email with the link's `token` and the account's `password`; marks the account verified and logs in (same response as login). A wrong password gets `401` with `code: "VERIFY_PASSWORD_MISMATCH"` and leaves the link usable | No |
| POST   | `/auth/resend-verification` | Email a new verification link to `email` (same response whether or not it's registered; 60s cooldown per account) | No |
| POST   | `/auth/refresh`      | Swap the refresh-token cookie for a new access token (rotates the cookie). Needs `X-Requested-With: nudge` | Cookie |
| POST   | `/auth/logout`       | Revoke this browser's refresh token and clear the cookie. Needs `X-Requested-With: nudge` | Cookie |
| POST   | `/auth/forgot-password` | Email a password reset link to `email` (same response whether or not it's registered; 60s cooldown per account) | No |
| POST   | `/auth/reset-password` | Set a new `password` using the emailed link's `token`. Logs out every session | No |
| PATCH  | `/auth/account`      | Rename the signed-in user. Body: `{ name }`. Returns the updated `user` | Yes |
| POST   | `/auth/password`     | Change the password. Body: `{ currentPassword, newPassword }`. Logs out every other session and returns this device's new `accessToken` (and refresh cookie) | Yes |
| DELETE | `/auth/account`      | Permanently delete the signed-in account and all of its data. Body: `{ password }` | Yes |

### Todos

All todos routes require an `Authorization: Bearer <accessToken>` header.
 
| Method | Route          | Description                          |
|--------|----------------|---------------------------------------|
| GET    | `/todos`       | List the authenticated user's todos (open first, soonest due first). Supports `?page=`, `?limit=`, `?category=` (one list), `?priority=` (comma-separated, e.g. `high,medium`), `?search=` (title contains, case-insensitive), and `?dueFrom=` / `?dueTo=` (`YYYY-MM-DD`, inclusive). |
| GET    | `/todos/stats` | Dashboard summary: totals, `dueToday` / `overdue`, open-task priority counts, per-list progress, next due tasks. Pass `?today=YYYY-MM-DD` (client's local date). |
| POST   | `/todos`       | Create a new todo. Optional: `due_date` (`YYYY-MM-DD`), `priority` (`low` / `medium` / `high`, default `medium`), `category` (list name, default `General`), and a reminder (see below) |
| PUT    | `/todos/:id`   | Update a todo (must be owned by the requesting user) |
| PUT    | `/todos/lists/:name` | Rename a list: moves all of the user's todos in `:name` to the `name` given in the body (renaming to an existing list merges them) |
| DELETE | `/todos/:id`   | Delete a todo (must be owned by the requesting user) |

### AI

Requires an `Authorization: Bearer <accessToken>` header. Sending messages is limited to 20 per 10 minutes per user.

| Method | Route | Description |
|--------|-------|-------------|
| GET    | `/ai/chat` | The saved conversation (`messages`, oldest first) and `available` (false when no API key is set) |
| POST   | `/ai/chat` | Send `{ message, today, timezone }`. Returns the stored user and assistant messages; the assistant's may carry task cards in `drafts`. Nothing is saved to todos. See [AI Assistant](#ai-assistant). |
| DELETE | `/ai/chat` | Clear the conversation |
| PATCH  | `/ai/chat/messages/:id/drafts/:index` | Mark a card `added` or `dismissed` (optionally with the fields as saved). Adding the task itself is `POST /todos`. |

### Notes

Require an `Authorization: Bearer <accessToken>` header, except the signed file link. See [Notes](#notes-1).

| Method | Route | Description |
|--------|-------|-------------|
| GET    | `/notes/tree` | All of the user's folders (with their linked task, if any) and notes (titles and previews, no bodies) |
| GET    | `/notes/recent` | The latest edited notes (`?limit=`, default 5) and the total count, for the dashboard panel |
| POST   | `/notes/folders` | Create a folder: `{ name, parent_id? }`. Nesting is capped at 5 levels. |
| PUT    | `/notes/folders/:id` | Rename and/or move: `{ name?, parent_id? }` (`null` = top level; can't move inside itself) |
| DELETE | `/notes/folders/:id` | Delete a folder with its subfolders, notes and attachments |
| POST   | `/notes/task-folders` | "Import" a task: `{ todo_id }`. Returns its notes folder, creating it the first time. `GET /todos` reports it as `notes_folder_id`. |
| POST   | `/notes` | Create a note: `{ folder_id?, title? }` |
| GET    | `/notes/:id` | A note with its document (`content`, Tiptap JSON) and attachments, with fresh signed links |
| PUT    | `/notes/:id` | Save any of `{ title, content, folder_id }`. Documents are capped at 1 MB. |
| DELETE | `/notes/:id` | Delete a note and its attachments |
| POST   | `/notes/:id/attachments` | Upload one file as the raw body: `Content-Type` is the file's type, `X-Filename` its URL-encoded name. PNG, JPEG, GIF, WebP and PDF only, checked against the file's bytes; 10 MB each, 200 MB per user. |
| DELETE | `/notes/attachments/:id` | Delete an attachment |
| GET    | `/notes/attachments/:id/file?exp=&sig=` | Serve a file from a signed link (no token; links last up to 6 hours) |

## Notes

- **What it is:** folders and subfolders (up to 5 levels), rich-text notes (headings, lists, checklists, quotes, code, links), images shown inline and PDFs as attachment chips. Paste or drop files straight into a note. Notes save automatically as you type.
- **Task folders:** adding a task to Notes (the notes button on a task, or "Add task" on the Notes page) gives it a folder that shows the task's due date, priority and status, with "Plan the timeline" and "Topics to cover" starter notes. Deleting the task keeps the folder as an ordinary one.
- **Files:** stored in Postgres (`note_attachments`). The app shows them through short-lived signed links because `<img>` tags can't send the access token. Files a note no longer uses are deleted when it's saved, once they're a day old (so undo can still bring them back).
- **Front end:** `client/src/pages/Notes.jsx` (loaded only when opened, since it carries the editor), `client/src/components/notes/` (editor, extensions, dashboard panel).
- After pulling this change, re-run `db/init.sql` to add the `note_folders`, `notes` and `note_attachments` tables. The task list (`GET /todos`) returns 500 until they exist.

## Cloud Backup

A notes folder can be backed up to the user's Google Drive (Folder settings → Sync). It's **one-way**: the folder, its subfolders and their notes are copied to a `DoneYet` folder in Drive. Each note is a Word file (`.docx`, opens in Google Docs and Word) with its PNG, JPEG and GIF images embedded. Attachments Word can't embed (PDFs, WebP images) are saved next to their note as `<Note> - <file>`. Only attachments a note still contains are backed up: an image that was pasted and then removed or undone isn't. Nothing is read back from Drive.

- **Access:** the `drive.file` scope only, so DoneYet can see the files it created and nothing else in the user's Drive. Sign-in is OAuth 2 with PKCE and a single-use `state`. Tokens are stored encrypted (AES-256-GCM, key from `CLOUD_TOKEN_KEY`).
- **When it runs:** any change to notes, folders or attachments flags the user's backups. A background worker (every minute, in `server.js`) syncs a flagged folder once the user has stopped editing for a minute. **Back up now** runs one straight away. Unchanged files are skipped (content hash); renamed or moved notes and folders are renamed or moved in Drive rather than copied; anything deleted in the app goes to Drive's bin. Failures retry with back-off (1, 2, 4… minutes, up to 6 hours).
- **If Google stops accepting the token** (revoked, password change), the connection is marked as needing to reconnect, backups pause, and the folder settings show **Reconnect**. Reconnecting resumes them.
- **Code:** `services/cloud/` (`google.js` is the Drive client, `sync.js` the engine and worker, `docx.js` the note → Word converter (uses the `docx` package), `crypto.js` token encryption), `controllers/cloud.controller.js`, `routes/cloud.js`, `client/src/components/notes/CloudBackupSection.jsx`. Another provider (OneDrive, Dropbox) would be one more module shaped like `google.js`, registered in `services/cloud/providers.js`.
- **Tables:** `cloud_connections`, `cloud_oauth_states`, `cloud_folder_syncs`, `cloud_sync_items`. Re-run `db/init.sql` after pulling.

### Setting up Google Drive

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project (or pick one) and enable the **Google Drive API** (APIs & Services → Library).
2. **OAuth consent screen:** User type *External*. Add the app name, support email and the `.../auth/drive.file` scope (plus `openid`, `email`, `profile`). While it's in *Testing*, only the test users you list can connect; publish it to let anyone connect. `drive.file` is a non-sensitive scope, so publishing doesn't need Google's security review.
3. **Credentials → Create credentials → OAuth client ID**, type *Web application*. Under *Authorized redirect URIs* add `http://localhost:4000/cloud/google-drive/callback` for development and `https://<your API domain>/cloud/google-drive/callback` for production.
4. Put the client ID and secret in `.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, set `API_URL` to the API's address if it isn't `http://localhost:PORT`, and in production set `CLOUD_TOKEN_KEY`. Restart the API: the log no longer says cloud backup is off.

| Method | Route | Description |
|--------|-------|-------------|
| GET    | `/cloud` | Providers, whether each is set up on the server, and the user's connection |
| POST   | `/cloud/:provider/connect` | `{ folder_id? }` → `{ url }`: the provider's sign-in page (`folder_id` is where to return) |
| GET    | `/cloud/:provider/callback` | Where the provider sends the browser back (no token; identified by `state`). Redirects to `/notes?cloud_result=connected\|cancelled\|expired\|error` |
| DELETE | `/cloud/:provider` | Disconnect: revokes the token and stops every backup (files in Drive stay) |
| GET    | `/cloud/folders/:folderId` | The folder's backup status per provider, or the parent folder whose backup covers it |
| PUT    | `/cloud/folders/:folderId/:provider` | Back the folder up. `409` if a parent or a subfolder is already backed up. |
| DELETE | `/cloud/folders/:folderId/:provider` | Stop backing it up (files in Drive stay) |
| POST   | `/cloud/folders/:folderId/:provider/sync` | Back up now and wait. `409` if one is running, or `code: "CLOUD_REAUTH"` if the user must reconnect. |

## Task Reminders

A task with a due date can have an email reminder: "N days before the due date at a time of day", in the user's timezone. Send these fields on `POST /todos` and `PUT /todos/:id`:

| Field | Description |
|-------|-------------|
| `reminder_days_before` | `0` (on the due date) to `7`. `null` or omitted = no reminder. Requires `due_date`. |
| `reminder_time` | `HH:MM`, the user's local time. Default `09:00`. |
| `reminder_timezone` | IANA timezone, e.g. `America/New_York`. Default `UTC`. |

The API stores the resulting moment as `remind_at` and rejects a new or changed reminder whose time has already passed. While the server runs, it checks every minute for due reminders on open tasks and sends each one once (`reminder_sent_at` is set). Changing the reminder or due date re-arms it. Reminders missed by more than 6 hours (for example, while the server was down) are skipped.

Delivery lives in `notifications/`. `reminders.js` builds the message and sends it to each channel in its `CHANNELS` list; email (`channels/email.js`) is the only one for now.

### Email settings (`.env`)

```
EMAIL_TRANSPORT=console            # console (default) | ethereal | smtp | resend
EMAIL_FROM="DoneYet? <reminders@example.com>"
APP_URL=http://localhost:5173      # used for the "Open DoneYet?" link

# Only for EMAIL_TRANSPORT=smtp
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false                  # true for port 465
SMTP_USER=...
SMTP_PASS=...

# Only for EMAIL_TRANSPORT=resend
RESEND_API_KEY=re_...
```

- `console`: prints each email to the server log; nothing is sent.
- `ethereal`: sends to a throwaway [Ethereal](https://ethereal.email) inbox and logs a link to view the email. Nothing reaches real inboxes.
- `smtp`: real delivery to verified addresses.
- `resend`: real delivery through [Resend](https://resend.com)'s HTTPS API instead of SMTP. Use it where the host blocks SMTP ports (Railway's Hobby plan does). `EMAIL_FROM` must be on a domain verified in Resend.

Schema changes: `npm run db:init` applies `db/init.sql` to `DATABASE_URL` (safe to re-run; on Railway it runs as the pre-deploy command).

After pulling this change, re-run `db/init.sql` to add the reminder columns (it's safe to re-run).

## Sign-up Rules and Email Verification

- **Passwords** need at least 8 characters, an uppercase letter, a number and a symbol (max 72, bcrypt's limit). Rules live in `utils/validation.js`, mirrored for the live checklist in `client/src/auth/passwordRules.js`.
- **Email addresses** must be well-formed, and their domain must publish mail servers (MX records), which catches typos like `gmial.con`.
- **Verification:** registering emails a one-time link (`APP_URL/verify-email?token=...`, valid 24 hours). Users can't log in until they open it and enter their password, which also logs them in. The password is required because anyone can sign up with an address before it's verified. Without it, someone could register a student's email with their own password and get the student to verify an account they can log into. A student who doesn't know the password uses "forgot password", which also verifies the address.
- **Signing up with an unverified address:** the existing account isn't changed (its name and password stay), so a stranger can't lock the owner out. The inbox instead gets a "finish setting up" email with a link to choose a password, which also confirms the address. The response is the same as a fresh sign-up, and these emails respect the 60s cooldown. Only a hash of the token is stored. Reminders are only sent to verified addresses.
- Accounts that existed before verification was added are treated as verified.
- In `EMAIL_TRANSPORT=console` mode, the verification link is printed in the server log, so you can test sign-ups without a mail provider.
- With verification in place, `EMAIL_TRANSPORT=smtp` is now safe to turn on for real delivery.

After pulling this change, re-run `db/init.sql`.

## Auth Flow Notes
 
- Access tokens expire after 1 hour and live only in the client's memory. When a protected route returns `401`, the client calls `/auth/refresh` to get a new one instead of making the user log in again.
- The refresh token is an `httpOnly` cookie (`nudge_refresh`, path `/auth`, `SameSite=Lax`, `Secure` in production), so scripts on the page can never read it. Requests that use it must be made with `credentials: 'include'` and the `X-Requested-With: nudge` header, which blocks other sites from triggering them (CSRF).
- If the frontend and API are on unrelated domains (not `doneyet.app` + `api.doneyet.app`), set `COOKIE_SAMESITE=none`. Prefer one shared domain: some browsers block cross-site cookies.
- Refresh tokens are rotated on every use. Using one invalidates it and issues a new one, and the old token can't be reused.
- Refresh tokens expire after 7 days. Resetting the password or deleting the account ends every session at once: refresh tokens are deleted, and each access token carries the user's `token_version` (checked on every request), which a reset increments.
- **Login lockout:** besides the per-IP limit, failed logins are counted per email address. After 10 failures in 15 minutes, logins for that address get `429` with `code: "ACCOUNT_LOCKED"` (even with the right password) until the 15 minutes pass. Unknown addresses lock the same way, so a lock doesn't reveal whether an account exists. A password reset lifts it.
- After pulling this change, re-run `db/init.sql` to add the `users.token_version` column and the `login_failures`, `ai_usage` and `ai_spend_daily` tables. Logging in and the assistant return 500 until they exist.
- Only the hash of a refresh token, reset token or verification token is stored in the database; the raw token is never persisted.

## Password Reset and Account Deletion

- **Forgot password** (`/forgot-password`) emails a one-time link to `/reset-password?token=...`, valid for 1 hour. The response is the same whether or not the email has an account.
- Setting a new password logs out every session and confirms the email address (opening the link proves the user owns it).
- **Account settings** (`/account`, from the account menu) can delete the account after re-entering the password. Todos, reminders, chat history and tokens are deleted with the user (`ON DELETE CASCADE`).
- After pulling this change, re-run `db/init.sql` to add the `password_reset_tokens` table.

## Tests

```
npm test
```

Runs the API tests in `tests/` with Node's built-in test runner and `supertest`. They cover auth and cookies, password reset, account deletion, todos (CRUD, ownership, validation), and the assistant's routes. They never call the AI model; that's what `npm run eval:ai` is for.

The tests use a separate database: `TEST_DATABASE_URL`, or your `DATABASE_URL` with `_test` added to the name (`todo_api` → `todo_api_test`), created automatically if it's missing. The test database is wiped between tests, so the tests refuse to run unless its name ends in `_test`. Your development data is never touched.

On GitHub, `.github/workflows/ci.yml` runs the tests against a fresh Postgres, plus the frontend's lint and build, on every push and pull request.
## AI Assistant

On the dashboard, the button in the bottom-right corner opens a chat with the assistant. It can:

- **Add tasks.** "chem quiz friday and math 201 problem set monday, remind me the day before at 8pm" gets you one card per task, with title, due date, list, priority and reminder filled in. Cards are editable, and a task is only saved when the student presses **Add task** (through the normal `POST /todos`). The assistant never writes tasks itself.
- **Talk through a task.** "How should I approach my history essay?" looks up that task and replies with a short plan (steps, timing before the due date). It offers to turn the steps into tasks, and proposes them only if the student says yes.

How it works:

- **Model:** Claude Haiku 5.5 (`claude-haiku-5-5`) through `@anthropic-ai/sdk`, with a small tool loop (at most 4 calls per message). The model has two tools: `propose_task` (validated with the same `parseTodoFields` as `POST /todos`, then shown as a card) and `list_open_tasks` (read-only). The prompt includes today's date, a calendar of the next three weeks (so "friday" or "next mon" resolve correctly), and the student's list names. Code: `services/ai.js`, `controllers/ai.controller.js`, `client/src/components/assistant/`.
- **History:** one ongoing conversation per user in the `ai_messages` table, kept to each user's latest 200 messages. "Clear chat" deletes it. The model sees the last 20 messages. After pulling this change, re-run `db/init.sql`.
- **Spending caps:** each user can send `AI_USER_DAILY_MESSAGES` messages a day (default 50), on top of 20 per 10 minutes. Every API call's token usage is metered into `ai_spend_daily`, and once the day's estimated spend reaches `AI_DAILY_BUDGET_USD` (default $5), the assistant pauses for everyone until the next UTC day. That bounds the cost however many accounts someone creates. A failed turn doesn't count against the user. The prices used for the estimate are in `services/aiBudget.js`; update them if the model or pricing changes. Still set a spend limit on the API key in the Anthropic Console as a backstop.
- **Errors:** `400` bad input, `429` rate limit or daily message limit (`code: "AI_USER_DAILY_LIMIT"`), `503` assistant unavailable (no key, timeout, network or API outage) or daily budget reached (`code: "AI_DAILY_BUDGET"`). A failed message isn't saved; its text goes back into the input. The task form works whether or not the assistant does.
- **Setup:** set `ANTHROPIC_API_KEY` in `.env`. It is only read on the server. Without it the server still starts (it logs that the assistant is off), the panel says it's off, and everything else works.
- **Privacy:** chat messages, the student's list names, today's date and timezone are sent to Anthropic's API. When the assistant looks up tasks, the title, due date, list and priority of open tasks are sent too. Completed tasks, task notes, and the student's name and email are never sent.
- **Eval:** `npm run eval:ai` runs 30 one-message chats from `scripts/ai-parse-cases.json` (fixed date and timezone, stubbed open tasks) and prints pass/fail per field: dates, lists, priorities, reminders, junk input, multiple tasks, and "discuss, don't add" cases. It makes real API calls, so it needs the key. `npm run eval:ai -- <id>` runs only matching cases.

## Deployment Notes

- Set every variable from `.env.example` in your host's environment settings. Use a new long random `JWT_SECRET` (not your development one) and a separate `ANTHROPIC_API_KEY` with a spend limit set in the Anthropic Console.
- `APP_URL` (or `CLIENT_ORIGIN`) must be your frontend's real address, or the browser will block its requests to the API (CORS).
- Behind a hosting proxy, set `TRUST_PROXY=1` so rate limits apply per visitor.
- Hosted Postgres usually requires SSL: end `DATABASE_URL` with `?sslmode=require`.
- Run `db/init.sql` against the production database before the first start, and again after pulling changes that add tables or columns.
- `GET /health` returns `200` when the server can reach the database. Point your host's health check at it.
- The reminder scheduler runs inside the API server, so the server must stay running (a host that puts idle apps to sleep will skip reminders). It's safe to run more than one instance: reminders are locked before sending.
- Set `NODE_ENV=production` so the login cookie is `Secure` (HTTPS only). In production the server also refuses to start unless `EMAIL_TRANSPORT=smtp` (console mode would print reset and verification links to the log) and `JWT_SECRET` is at least 32 characters.
- Before launch, replace the placeholder contact email in `client/src/pages/Privacy.jsx` and check that the policy still matches what the app does.
