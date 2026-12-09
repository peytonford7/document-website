import test from 'node:test';
import assert from 'node:assert/strict';

test('hello world', () => {
    assert.equal('Hello, ' + 'World!', 'Hello, World!');
});
