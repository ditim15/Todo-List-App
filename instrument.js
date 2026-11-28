// Error and performance monitoring with Sentry (project: doneyet-server).
//
// Loaded before the app (`node --import ./instrument.js server.js`, see package.json),
// so Sentry can instrument Express, Postgres and outgoing requests as they're imported.
// Does nothing unless SENTRY_DSN is set, so tests and anyone running the API without a
// Sentry project are unaffected. Errors are sent from Express by the handler in app.js.
import 'dotenv/config';
import * as Sentry from '@sentry/node';

const isProduction = process.env.NODE_ENV === 'production';

if (process.env.SENTRY_DSN) {
    Sentry.init({
        dsn: process.env.SENTRY_DSN,
        environment: process.env.SENTRY_ENVIRONMENT || (isProduction ? 'production' : 'development'),
        // Railway sets the deployed commit; it names the release, so errors can be
        // matched to the deploy that caused them.
        release: process.env.SENTRY_RELEASE || process.env.RAILWAY_GIT_COMMIT_SHA || undefined,
        // Every request is timed locally; in production a sample keeps within quota.
        tracesSampleRate: isProduction ? 0.1 : 1.0,
        // Logs: console warnings and errors go to Sentry with the errors they explain.
        enableLogs: true,
        integrations: [Sentry.consoleLoggingIntegration({ levels: ['warn', 'error'] })],
        // No IP addresses, cookies or request bodies: notes and tasks are private.
        sendDefaultPii: false,
    });
}
