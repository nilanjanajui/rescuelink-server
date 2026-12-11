import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHelpRequest, parseReview } from '../src/lib/helpRequestInput';
import { missingForConfirm, missionFields } from '../src/lib/missionFromRequest';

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

test('review: valid save, dedupes needs, trims', () => {
    const r = parseReview({ action: 'save', urgency: 'critical', needs: ['food', 'food', 'rescue'], placeText: ' Pahartali ', peopleCount: '7', status: 'confirmed' });
    assert.ok('data' in r);
    assert.equal(r.data.urgency, 'critical');
    assert.deepEqual(r.data.needs, ['food', 'rescue']);
    assert.equal(r.data.placeText, 'Pahartali');
    assert.equal(r.data.peopleCount, 7);
    assert.ok(!('status' in r.data));
});

test('review: refuses bad input', () => {
    const bad = [
        {},
        { action: 'confirm', urgency: 'low' },
        { action: 'save' },
        { action: 'save', urgency: 'urgent' },
        { action: 'save', urgency: 'low', needs: ['guns'] },
        { action: 'save', urgency: 'low', peopleCount: 0 },
        { action: 'save', urgency: 'low', peopleCount: 2.5 },
    ];
    for (const b of bad) assert.ok('error' in parseReview(b), JSON.stringify(b));
});

test('review: reject needs no urgency', () => {
    assert.ok('data' in parseReview({ action: 'reject' }));
});

test('review: pin must be inside Bangladesh and not swapped', () => {
    const base = { action: 'save', urgency: 'low' };
    assert.ok('data' in parseReview({ ...base, pin: { lat: 22.3, lng: 91.8 } }));
    assert.ok('error' in parseReview({ ...base, pin: { lat: 91.8, lng: 22.3 } }));
    assert.ok('error' in parseReview({ ...base, pin: { lat: 51.5, lng: -0.1 } }));
    assert.ok('error' in parseReview({ ...base, pin: { lat: '22.3', lng: 91.8 } }));
    assert.ok('error' in parseReview({ ...base, volunteersNeeded: 0 }));
    assert.ok('error' in parseReview({ ...base, disasterType: 'alien' }));
});

test('confirm: lists what is missing', () => {
    assert.deepEqual(missingForConfirm({}), ['urgency', 'place', 'public summary', 'map pin']);
    assert.deepEqual(
        missingForConfirm({ urgency: 'low', placeText: 'x', publicSummary: 'y', pin: { lat: 22, lng: 91 } }),
        [],
    );
});

test('confirm: public mission never carries the phone or the original message', () => {
    const secret = { phone: '01712345678', message: 'Rahim Uddin 01712345678 chad e atke achi' };
    const m = missionFields(
        { ...secret, urgency: 'critical', needs: ['rescue'], placeText: 'Pahartali', publicSummary: '5 people on a roof', pin: { lat: 22.3, lng: 91.8 } } as never,
        'admin1',
    );
    const json = JSON.stringify(m);
    assert.ok(!json.includes('01712345678') && !json.includes('Rahim'));
    assert.equal(m.title, 'Needed: rescue — Pahartali');
    assert.equal(m.volunteersNeeded, 5);
});