import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHelpRequest } from '../src/lib/helpRequestInput';

const ok = { message: 'পানি উঠছে', phone: '01712345678' };

test('normalises Bangla digits, +88 and spaces', () => {
    for (const phone of ['০১৭১২৩৪৫৬৭৮', '+880 1712-345678', '8801712345678']) {
        const r = parseHelpRequest({ ...ok, phone });
        assert.ok('data' in r);
        assert.equal(r.data.phone, '01712345678');
    }
});

test('rejects bad input', () => {
    const bad = [
        undefined,
        {},
        { ...ok, message: '  ' },
        { ...ok, message: 'x'.repeat(1001) },
        { ...ok, message: { $gt: '' } },
        { ...ok, phone: '12345' },
        { ...ok, location: { lat: 200, lng: 90 } },
        { ...ok, location: { lat: '23', lng: 90 } },
        { ...ok, location: {} },
    ];
    for (const body of bad) assert.ok('error' in parseHelpRequest(body), JSON.stringify(body));
});

test('keeps a valid location and drops unknown fields', () => {
    const r = parseHelpRequest({ ...ok, location: { lat: 22.3, lng: 91.8 }, status: 'confirmed' });
    assert.ok('data' in r);
    assert.deepEqual(r.data, { ...ok, location: { lat: 22.3, lng: 91.8 } });
});