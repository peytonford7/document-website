import { test, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { User } from '../models/index.js';

afterEach(() => mock.restoreAll());

test('saving a user stores a bcrypt hash, not the password', async () => {
    let stored;
    mock.method(User.collection, 'insertOne', async (doc) => {
        stored = doc;
        return { acknowledged: true, insertedId: doc._id };
    });

    await new User({ username: 'testuser1', password: 'correct-horse' }).save();

    assert.notEqual(stored.password, 'correct-horse');
    assert.ok(await bcrypt.compare('correct-horse', stored.password));
});
