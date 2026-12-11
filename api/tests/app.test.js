import { test, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { authCookie } from './helpers.js';
import app from '../app.js';
import { User } from '../models/index.js';

afterEach(() => mock.restoreAll());

test('unknown routes return the 404 page', async () => {
    const res = await request(app).get('/no-such-page').set('Cookie', authCookie('testuser1'));
    assert.equal(res.status, 404);
    assert.match(res.text, /Page not found/);
});

test('home page renders for a logged-out visitor', async () => {
    const res = await request(app).get('/');
    assert.equal(res.status, 200);
    assert.match(res.text, /href="\/login"/);
});

test('home page shows the logged-in user', async () => {
    mock.method(User, 'findOne', async ({ username }) => ({ username }));
    const res = await request(app).get('/').set('Cookie', authCookie('testuser1'));
    assert.equal(res.status, 200);
    assert.match(res.text, /href="\/user\/testuser1"/);
});

for (const path of ['/about', '/contact', '/login', '/register']) {
    test(`${path} renders`, async () => {
        const res = await request(app).get(path);
        assert.equal(res.status, 200);
    });
}

for (const path of [
    '/user/testuser1',
    '/user/testuser1/board/list',
    '/user/testuser1/panel/list',
    '/upload',
]) {
    test(`${path} redirects to /login when logged out`, async () => {
        const res = await request(app).get(path);
        assert.equal(res.status, 302);
        assert.equal(res.headers.location, '/login');
    });
}

test('a user profile renders for an existing user', async () => {
    mock.method(User, 'findOne', async ({ username }) =>
        username === 'testuser1' ? { username } : null
    );
    const res = await request(app).get('/user/testuser1').set('Cookie', authCookie('testuser1'));
    assert.equal(res.status, 200);
    assert.match(res.text, /User Panel/);
});

test('a user profile returns 404 for an unknown user', async () => {
    mock.method(User, 'findOne', async () => null);
    const res = await request(app).get('/user/nobody123').set('Cookie', authCookie('testuser1'));
    assert.equal(res.status, 404);
});
