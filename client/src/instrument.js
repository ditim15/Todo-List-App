// Error and performance monitoring with Sentry (project: doneyet-frontend).
//
// Imported first in main.jsx, so it's running before the app loads. Does nothing unless
// VITE_SENTRY_DSN is set (client/.env locally, the host's settings in production).
import { useEffect } from 'react';
import { createRoutesFromChildren, matchRoutes, useLocation, useNavigationType } from 'react-router-dom';
import * as Sentry from '@sentry/react';

const dsn = import.meta.env.VITE_SENTRY_DSN;
const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000';

if (dsn) {
    Sentry.init({
        dsn,
        environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
        integrations: [
            // Page loads and navigations, named by route (e.g. /notes), not the full URL.
            Sentry.reactRouterV7BrowserTracingIntegration({
                useEffect, useLocation, useNavigationType, createRoutesFromChildren, matchRoutes,
            }),
            // Replays only of sessions that hit an error. Every piece of text, every input
            // and all media are masked: notes and tasks are private, so a replay shows
            // the layout and clicks, never what was written.
            Sentry.replayIntegration({ maskAllText: true, maskAllInputs: true, blockAllMedia: true }),
            Sentry.consoleLoggingIntegration({ levels: ['warn', 'error'] }),
        ],
        // Every page load is timed locally; in production a sample keeps within quota.
        tracesSampleRate: import.meta.env.PROD ? 0.1 : 1.0,
        // Links a page's timings to the API's, for requests to our own API only.
        tracePropagationTargets: [apiUrl],
        replaysSessionSampleRate: 0,
        replaysOnErrorSampleRate: 1.0,
        enableLogs: true,
        sendDefaultPii: false,
    });
}
