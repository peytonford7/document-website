import { test, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import './helpers.js';
import app from '../app.js';
import { User } from '../models/index.js';

afterEach(() => mock.restoreAll());

const form = (path, body) => request(app).post(path).type('form').send(body);

test('register rejects missing fields', async () => {
    const res = await form('/register', { username: 'testuser1' });
    assert.equal(res.status, 400);
    assert.match(res.text, /Fields Required/);
});

test('register rejects usernames and passwords under 8 characters', async () => {
    for (const body of [
        { username: 'short', password: 'long-enough' },
        { username: 'long-enough', password: 'short' },
    ]) {
        const res = await form('/register', body);
        assert.equal(res.status, 400);
        assert.match(res.text, /at least 8 characters/);
    }
});

test('register rejects an existing username', async () => {
    mock.method(User, 'findOne', async () => ({ username: 'testuser1' }));
    const save = mock.method(User.prototype, 'save', async () => {});
    const res = await form('/register', { username: 'testuser1', password: 'password1' });
    assert.equal(res.status, 400);
    assert.match(res.text, /already exists/);
    assert.equal(save.mock.callCount(), 0);
});

test('register saves a new user and redirects to /login', async () => {
    mock.method(User, 'findOne', async () => null);
    const save = mock.method(User.prototype, 'save', async function () {
        return this;
    });
    const res = await form('/register', { username: 'testuser1', password: 'password1' });
    assert.equal(res.status, 302);
    assert.equal(res.headers.location, '/login');
    assert.equal(save.mock.callCount(), 1);
    assert.equal(save.mock.calls[0].this.username, 'testuser1');
});

test('register returns 500 when the database fails', async () => {
    mock.method(User, 'findOne', async () => {
        throw new Error('db down');
    });
    const res = await form('/register', { username: 'testuser1', password: 'password1' });
    assert.equal(res.status, 500);
});

const withUser = async () => {
    const password = await bcrypt.hash('password1', 4);
    mock.method(User, 'findOne', async ({ username }) =>
        username === 'testuser1' ? { username, password } : null
    );
};

test('login with a wrong password and an unknown user give the same answer', async () => {
    await withUser();
    const wrong = await form('/login', { username: 'testuser1', password: 'nope-nope' });
    const unknown = await form('/login', { username: 'nobody123', password: 'password1' });
    assert.match(wrong.text, /Invalid username or password/);
    assert.equal(wrong.text, unknown.text);
    assert.equal(wrong.headers['set-cookie'], undefined);
});

test('login sets a secure httpOnly token cookie and redirects home', async () => {
    await withUser();
    const res = await form('/login', { username: 'testuser1', password: 'password1' });
    assert.equal(res.status, 302);
    assert.equal(res.headers.location, '/');
    const cookie = res.headers['set-cookie'].find((c) => c.startsWith('token='));
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /Secure/);
    assert.match(cookie, /SameSite=Strict/);
    const token = cookie.split(';')[0].slice('token='.length);
    assert.equal(jwt.verify(token, process.env.ACCESS_TOKEN_SECRET).username, 'testuser1');
});

test('login does not log the password', async () => {
    await withUser();
    const log = mock.method(console, 'log', () => {});
    await form('/login', { username: 'testuser1', password: 'password1' });
    for (const call of log.mock.calls) {
        assert.ok(!call.arguments.join(' ').includes('password1'));
    }
});

test('logout clears the token cookie', async () => {
    const res = await request(app).get('/logout');
    assert.equal(res.status, 302);
    assert.match(res.headers['set-cookie'][0], /^token=;/);
});
