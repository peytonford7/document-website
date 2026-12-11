import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getNextId } from '../utils/database.js';

const fakeModel = (lastEntry) => {
    const calls = [];
    return {
        calls,
        findOne: () => ({
            sort: async (order) => {
                calls.push(order);
                return lastEntry;
            },
        }),
    };
};

test('getNextId returns 1 for an empty collection', async () => {
    assert.equal(await getNextId(fakeModel(null)), 1);
});

test('getNextId returns the highest id plus one', async () => {
    const Model = fakeModel({ id: 41 });
    assert.equal(await getNextId(Model), 42);
    assert.deepEqual(Model.calls, [{ id: -1 }]);
});
