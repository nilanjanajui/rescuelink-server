import test from 'node:test';
import assert from 'node:assert/strict';
import { phonePurgeFilter } from '../src/lib/purgePhones';

const DAY = 24 * 60 * 60 * 1000;

test('purge: closed requests after 30 days from closing, unclosed ones after 90 days from sending', () => {
    const now = Date.UTC(2027, 0, 1);
    const [closed, open] = phonePurgeFilter(now).$or;
    assert.deepEqual(closed.status.$in, ['resolved', 'rejected', 'duplicate']);
    assert.equal(closed.closedAt.$lt.getTime(), now - 30 * DAY);
    assert.deepEqual(open.status.$nin, ['resolved', 'rejected', 'duplicate']);
    assert.equal(open.createdAt.$lt.getTime(), now - 90 * DAY);
});
