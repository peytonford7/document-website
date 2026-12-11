import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { tokenFor } from './helpers.js';
import authMiddleware from '../middleware/authMiddleware.js';

const run = (token) => {
    const req = { cookies: token === undefined ? {} : { token } };
    const res = { clearCookie: mock.fn(), redirect: mock.fn() };
    const next = mock.fn();
    authMiddleware(req, res, next);
    return { req, res, next };
};

const assertRejected = ({ res, next }) => {
    assert.equal(next.mock.callCount(), 0);
    assert.deepEqual(res.clearCookie.mock.calls[0].arguments, ['token']);
    assert.deepEqual(res.redirect.mock.calls[0].arguments, ['/login']);
};

test('valid token sets req.user and calls next', () => {
    const { req, res, next } = run(tokenFor('testuser1'));
    assert.equal(next.mock.callCount(), 1);
    assert.equal(req.user.username, 'testuser1');
    assert.equal(res.redirect.mock.callCount(), 0);
});

test('missing token redirects to /login', () => {
    assertRejected(run(undefined));
});

test('malformed token redirects to /login', () => {
    assertRejected(run('not-a-jwt'));
});

test('token signed with another secret redirects to /login', () => {
    assertRejected(run(jwt.sign({ username: 'testuser1' }, 'wrong-secret')));
});

test('expired token redirects to /login', () => {
    const exp = Math.floor(Date.now() / 1000) - 60;
    assertRejected(run(jwt.sign({ username: 'testuser1', exp }, process.env.ACCESS_TOKEN_SECRET)));
});
