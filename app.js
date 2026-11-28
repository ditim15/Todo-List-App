// The Express app: middleware and routes. server.js starts it; tests import it directly
// (without opening a port or starting the reminder scheduler).
import * as Sentry from "@sentry/node";
import express from "express";
import dotenv from "dotenv";
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import errorHandler from "./middleware/errorhandler.js";
import pool from "./db/pool.js";
import authRouter from "./routes/auth.js";
import todosRouter from "./routes/todos.js";
import aiRouter from "./routes/ai.js";
import contactRouter from "./routes/contact.js";
import notesRouter from "./routes/notes.js";
import cloudRouter from "./routes/cloud.js";
import { authenticate } from "./middleware/authenticate.js";

dotenv.config({
    path: './.env',
    quiet: true
});

const app = express();

// Behind a hosting proxy (Render, Railway, Fly, ...), every request arrives from the
// proxy. TRUST_PROXY=1 makes Express read the visitor's real IP from X-Forwarded-For,
// so the per-IP rate limits apply per visitor instead of to everyone at once. Leave it
// unset when nothing sits in front of the server (like local development).
if (process.env.TRUST_PROXY) {
    app.set('trust proxy', Number(process.env.TRUST_PROXY));
}

// Where the frontend is served from. CLIENT_ORIGIN can list several, comma-separated
// (e.g. "https://doneyet.app,https://www.doneyet.app").
export const allowedOrigins = (process.env.CLIENT_ORIGIN || process.env.APP_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

app.use(helmet());
// JSON bodies are capped at 100 KB, except notes: a note's document (the editor's
// JSON) can be bigger, so /notes allows up to 1.5 MB (the controller caps it at 1 MB).
const jsonBody = express.json();
const notesJsonBody = express.json({ limit: '1500kb' });
app.use((req, res, next) => (req.path.startsWith('/notes') ? notesJsonBody : jsonBody)(req, res, next));
app.use(cookieParser());
app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));

// For the host's uptime checks: 200 when the server can reach the database.
app.get("/health", async (req, res) => {
    try {
        await pool.query('SELECT 1');
        res.status(200).json({ status: "ok" });
    } catch {
        res.status(503).json({ status: "database unavailable" });
    }
});

app.use("/auth", authRouter);
app.use("/todos", todosRouter);
// AI assistant chat. It only proposes tasks; they are still saved through POST /todos.
app.use("/ai", authenticate, aiRouter);
// Notes: folders, rich-text notes, task folders and attachments (routes/notes.js).
app.use("/notes", notesRouter);
// Cloud backup of notes folders to Google Drive (routes/cloud.js, services/cloud/).
app.use("/cloud", cloudRouter);
// Contact form; emails the support inbox (SUPPORT_EMAIL). Open to signed-out visitors.
app.use("/contact", contactRouter);

// Reports server errors (5xx) to Sentry before the handler below answers the request.
// A no-op unless Sentry was started (instrument.js, with SENTRY_DSN set).
Sentry.setupExpressErrorHandler(app);
app.use(errorHandler);

export default app;
