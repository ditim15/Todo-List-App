import { after, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { PASSWORD, app, createUser, pool, refreshCookieFrom, resetDatabase } from './helpers.js';

const CSRF = { 'X-Requested-With': 'nudge' };

beforeEach(resetDatabase);
after(() => pool.end());

async function login(email, password = PASSWORD) {
    return request(app).post('/auth/login').send({ email, password });
}

describe('register', () => {
    test('rejects a weak password before creating anything', async () => {
        const res = await request(app).post('/auth/register')
            .send({ name: 'Sam', email: 'sam@example.com', password: 'password' });
        assert.equal(res.status, 400);
        assert.match(res.body.message, /Password must include/);
        const users = await pool.query('SELECT COUNT(*)::int AS n FROM users');
        assert.equal(users.rows[0].n, 0);
    });
});

describe('login', () => {
    test('wrong password and unknown email get the same 401', async () => {
        const user = await createUser();
        const wrong = await login(user.email, 'Wrong-pass1!');
        const unknown = await login('nobody@example.com');
        assert.equal(wrong.status, 401);
        assert.equal(unknown.status, 401);
        assert.equal(wrong.body.message, unknown.body.message);
    });

    test('unverified accounts get EMAIL_NOT_VERIFIED', async () => {
        const user = await createUser({ verified: false });
        const res = await login(user.email);
        assert.equal(res.status, 403);
        assert.equal(res.body.code, 'EMAIL_NOT_VERIFIED');
    });

    test('sets an httpOnly refresh cookie and never returns the refresh token', async () => {
        const user = await createUser();
        const res = await login(user.email);
        assert.equal(res.status, 200);
        assert.ok(res.body.accessToken);
        assert.equal(res.body.refreshToken, undefined);

        const cookie = res.headers['set-cookie'].find((c) => c.startsWith('nudge_refresh='));
        assert.match(cookie, /HttpOnly/);
        assert.match(cookie, /Path=\/auth/);
        assert.match(cookie, /SameSite=Lax/);
    });
});

describe('refresh and logout', () => {
    test('refresh needs the CSRF header', async () => {
        const user = await createUser();
        const cookie = refreshCookieFrom(await login(user.email));
        const res = await request(app).post('/auth/refresh').set('Cookie', cookie);
        assert.equal(res.status, 403);
    });

    test('refresh rotates the cookie and the old one stops working', async () => {
        const user = await createUser();
        const first = refreshCookieFrom(await login(user.email));

        const refreshed = await request(app).post('/auth/refresh').set(CSRF).set('Cookie', first);
        assert.equal(refreshed.status, 200);
        assert.ok(refreshed.body.accessToken);
        assert.equal(refreshed.body.user.email, user.email);
        const second = refreshCookieFrom(refreshed);
        assert.ok(second);
        assert.notEqual(second, first);

        const reused = await request(app).post('/auth/refresh').set(CSRF).set('Cookie', first);
        assert.equal(reused.status, 401);
    });

    test('an expired refresh token is rejected', async () => {
        const user = await createUser();
        const cookie = refreshCookieFrom(await login(user.email));
        await pool.query("UPDATE refresh_tokens SET expires_at = NOW() - INTERVAL '1 minute'");
        const res = await request(app).post('/auth/refresh').set(CSRF).set('Cookie', cookie);
        assert.equal(res.status, 401);
        assert.match(res.body.message, /expired/);
    });

    test('refresh without a cookie is a 401', async () => {
        const res = await request(app).post('/auth/refresh').set(CSRF);
        assert.equal(res.status, 401);
    });

    test('logout revokes the session and clears the cookie', async () => {
        const user = await createUser();
        const cookie = refreshCookieFrom(await login(user.email));

        const out = await request(app).post('/auth/logout').set(CSRF).set('Cookie', cookie);
        assert.equal(out.status, 200);
        assert.ok(out.headers['set-cookie'].some((c) => c.startsWith('nudge_refresh=;')));

        const after = await request(app).post('/auth/refresh').set(CSRF).set('Cookie', cookie);
        assert.equal(after.status, 401);
    });
});

describe('change name', () => {
    test('renames the signed-in user and trims the name', async () => {
        const user = await createUser();
        const { body } = await login(user.email);
        const res = await request(app).patch('/auth/account')
            .set('Authorization', `Bearer ${body.accessToken}`)
            .send({ name: '  Sam Rivera  ' });
        assert.equal(res.status, 200);
        assert.deepEqual(res.body.user, { id: user.id, name: 'Sam Rivera', email: user.email });
        const stored = await pool.query('SELECT name FROM users WHERE id = $1', [user.id]);
        assert.equal(stored.rows[0].name, 'Sam Rivera');
    });

    test('rejects a blank or too-long name', async () => {
        const user = await createUser();
        const { body } = await login(user.email);
        const auth = { Authorization: `Bearer ${body.accessToken}` };
        const blank = await request(app).patch('/auth/account').set(auth).send({ name: '   ' });
        const long = await request(app).patch('/auth/account').set(auth).send({ name: 'x'.repeat(101) });
        assert.equal(blank.status, 400);
        assert.equal(long.status, 400);
    });

    test('needs to be signed in', async () => {
        const res = await request(app).patch('/auth/account').send({ name: 'Sam' });
        assert.equal(res.status, 401);
    });
});

describe('change password', () => {
    const NEW_PASSWORD = 'Brand-new-pass2!';

    test('requires the current password', async () => {
        const user = await createUser();
        const { body } = await login(user.email);
        const res = await request(app).post('/auth/password')
            .set('Authorization', `Bearer ${body.accessToken}`)
            .send({ currentPassword: 'Wrong-pass1!', newPassword: NEW_PASSWORD });
        assert.equal(res.status, 403);
        assert.equal((await login(user.email)).status, 200, 'the old password still works');
    });

    test('enforces the password rules and refuses the same password', async () => {
        const user = await createUser();
        const { body } = await login(user.email);
        const auth = { Authorization: `Bearer ${body.accessToken}` };
        const weak = await request(app).post('/auth/password').set(auth)
            .send({ currentPassword: PASSWORD, newPassword: 'password' });
        assert.equal(weak.status, 400);
        assert.match(weak.body.message, /Password must include/);
        const same = await request(app).post('/auth/password').set(auth)
            .send({ currentPassword: PASSWORD, newPassword: PASSWORD });
        assert.equal(same.status, 400);
    });

    test('changes the password, logs out other devices and keeps this one signed in', async () => {
        const user = await createUser();
        const here = await login(user.email);
        const elsewhere = await login(user.email);
        const elsewhereCookie = refreshCookieFrom(elsewhere);
        await pool.query(
            "INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, 'old-link', NOW() + INTERVAL '1 hour')",
            [user.id]
        );

        const res = await request(app).post('/auth/password')
            .set('Authorization', `Bearer ${here.body.accessToken}`)
            .send({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD });
        assert.equal(res.status, 200);
        assert.ok(res.body.accessToken);
        const newCookie = refreshCookieFrom(res);
        assert.ok(newCookie, 'this device gets a new session cookie');

        // The new password works and the old one doesn't.
        assert.equal((await login(user.email)).status, 401);
        assert.equal((await login(user.email, NEW_PASSWORD)).status, 200);

        // Other devices are logged out: old access tokens and refresh cookies stop working.
        const oldAccess = await request(app).get('/todos').set('Authorization', `Bearer ${elsewhere.body.accessToken}`);
        assert.equal(oldAccess.status, 401);
        const oldRefresh = await request(app).post('/auth/refresh').set(CSRF).set('Cookie', elsewhereCookie);
        assert.equal(oldRefresh.status, 401);

        // This device carries on with the new token and cookie.
        const newAccess = await request(app).get('/todos').set('Authorization', `Bearer ${res.body.accessToken}`);
        assert.equal(newAccess.status, 200);
        const newRefresh = await request(app).post('/auth/refresh').set(CSRF).set('Cookie', newCookie);
        assert.equal(newRefresh.status, 200);

        // A reset link sent before the change no longer works.
        const links = await pool.query('SELECT COUNT(*)::int AS n FROM password_reset_tokens WHERE user_id = $1', [user.id]);
        assert.equal(links.rows[0].n, 0);
    });
});

describe('delete account', () => {
    test('requires the right password', async () => {
        const user = await createUser();
        const { body } = await login(user.email);
        const res = await request(app).delete('/auth/account')
            .set('Authorization', `Bearer ${body.accessToken}`)
            .send({ password: 'Wrong-pass1!' });
        assert.equal(res.status, 403);
        const still = await pool.query('SELECT id FROM users WHERE id = $1', [user.id]);
        assert.equal(still.rowCount, 1);
    });

    test('deletes the user, their data and their sessions', async () => {
        const user = await createUser();
        const other = await createUser();
        const loginRes = await login(user.email);
        const token = loginRes.body.accessToken;
        const cookie = refreshCookieFrom(loginRes);

        await request(app).post('/todos').set('Authorization', `Bearer ${token}`).send({ title: 'Essay' });
        await pool.query("INSERT INTO ai_messages (user_id, role, content) VALUES ($1, 'user', 'hi')", [user.id]);
        await pool.query("INSERT INTO todos (user_id, title) VALUES ($1, 'Not mine')", [other.id]);

        const res = await request(app).delete('/auth/account')
            .set('Authorization', `Bearer ${token}`)
            .send({ password: PASSWORD });
        assert.equal(res.status, 200);

        const counts = await pool.query(
            'SELECT (SELECT COUNT(*) FROM users WHERE id = $1)::int AS users,'
            + ' (SELECT COUNT(*) FROM todos WHERE user_id = $1)::int AS todos,'
            + ' (SELECT COUNT(*) FROM ai_messages WHERE user_id = $1)::int AS messages,'
            + ' (SELECT COUNT(*) FROM refresh_tokens WHERE user_id = $1)::int AS sessions,'
            + ' (SELECT COUNT(*) FROM todos WHERE user_id = $2)::int AS other_todos',
            [user.id, other.id]
        );
        assert.deepEqual(counts.rows[0], { users: 0, todos: 0, messages: 0, sessions: 0, other_todos: 1 });

        const refresh = await request(app).post('/auth/refresh').set(CSRF).set('Cookie', cookie);
        assert.equal(refresh.status, 401);

        const access = await request(app).get('/todos').set('Authorization', `Bearer ${token}`);
        assert.equal(access.status, 401, "the deleted account's access token stops working");
    });
});
