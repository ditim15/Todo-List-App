// Entry point: checks the configuration, then starts the API and the reminder scheduler.
// The routes and middleware live in app.js.
// Sentry first. `npm start` already loads it with --import (which also lets it time
// Express and database calls); this line covers a host that runs `node server.js`
// directly, so errors are still reported. It only runs once either way.
import "./instrument.js";
import app, { allowedOrigins } from "./app.js";
import { isAiConfigured } from "./services/ai.js";
import { startReminderScheduler } from "./notifications/reminders.js";
import { startCloudSyncScheduler } from "./services/cloud/sync.js";
import { anyProviderConfigured } from "./services/cloud/providers.js";

// The server can't issue or check logins without these, so it refuses to start rather
// than failing on the first request.
for (const name of ['DATABASE_URL', 'JWT_SECRET']) {
    if (!process.env[name]) {
        console.error(`${name} is not set. Add it to .env (see .env.example) or your host's environment settings.`);
        process.exit(1);
    }
}

// Production-only checks, for settings that are fine in development but unsafe live.
if (process.env.NODE_ENV === 'production') {
    // Any other transport delivers nothing, and console mode prints every verification
    // and password-reset link to the log, where anyone who can read the log could use
    // them to take over accounts.
    const transport = (process.env.EMAIL_TRANSPORT || 'console').toLowerCase();
    if (transport !== 'smtp' && transport !== 'resend') {
        console.error('NODE_ENV is production but EMAIL_TRANSPORT is not "smtp" or "resend". Set EMAIL_TRANSPORT=smtp with the SMTP_* settings, or EMAIL_TRANSPORT=resend with RESEND_API_KEY (see .env.example).');
        process.exit(1);
    }
    if (transport === 'resend' && !process.env.RESEND_API_KEY) {
        console.error('EMAIL_TRANSPORT is "resend" but RESEND_API_KEY is not set.');
        process.exit(1);
    }
    // A short secret can be brute-forced offline from any access token, letting
    // someone sign tokens for any account.
    if (process.env.JWT_SECRET.length < 32) {
        console.error('JWT_SECRET must be at least 32 characters in production. Generate one with the command in .env.example.');
        process.exit(1);
    }
    // Cloud tokens are encrypted with a key derived from this. Falling back to
    // JWT_SECRET would mean rotating it silently breaks every connected account.
    if (anyProviderConfigured() && (process.env.CLOUD_TOKEN_KEY || '').length < 32) {
        console.error('Cloud backup is configured but CLOUD_TOKEN_KEY is missing or shorter than 32 characters. Generate one with the command in .env.example.');
        process.exit(1);
    }
}

const port = process.env.PORT || 8000;

app.listen(port, (err) => {
    if (err) {
        console.error("Error starting server:", err);
        process.exit(1);
    }
    console.log(`Server is running on port ${port} (allowing requests from ${allowedOrigins.join(', ')})`);
    // Sends task reminders as they come due (see notifications/reminders.js).
    // REMINDER_SCHEDULER=off runs the API without it, for a second local server that
    // shares the database: otherwise both claim the same reminders, and one that
    // isn't set up to send email would swallow them.
    if ((process.env.REMINDER_SCHEDULER || 'on').toLowerCase() === 'off') {
        console.log('REMINDER_SCHEDULER is off: this server will not send task reminders.');
    } else {
        startReminderScheduler();
    }
    // Backs up changed notes folders to Google Drive (services/cloud/sync.js). Off with
    // CLOUD_SYNC_SCHEDULER=off, like the reminders, for a second local server.
    if (!anyProviderConfigured()) {
        console.log('GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are not set: cloud backup is off.');
    } else if ((process.env.CLOUD_SYNC_SCHEDULER || 'on').toLowerCase() === 'off') {
        console.log('CLOUD_SYNC_SCHEDULER is off: this server will not run cloud backups in the background.');
    } else {
        startCloudSyncScheduler();
    }
    if (!isAiConfigured()) {
        console.log("ANTHROPIC_API_KEY is not set: the assistant is off (POST /ai/chat returns 503).");
    }
});
