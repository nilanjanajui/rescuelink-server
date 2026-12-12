import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, normalizeText, maskPhones, detectScript, matchKeywords, matchPlace, findDuplicates } from '../src/services/requestParsing';

test('normalize: NFC, Bangla digits, lower-case Latin', () => {
    assert.equal(normalizeText('  আমরা ৭ জন,  DUBE   Gechi '), 'আমরা 7 জন, dube gechi');
    // য় typed as one character or as য + nukta must become the same text
    assert.equal(normalizeText('\u09DF'), normalizeText('\u09AF\u09BC'));
});

test('mask phones in every common writing', () => {
    for (const p of ['01712345678', '+880 1712-345678', '8801712345678', '017 1234 5678', normalizeText('০১৭১২৩৪৫৬৭৮')]) {
        assert.equal(maskPhones(`call ${p} now`), 'call [phone] now', p);
    }
    const keep = '7 jon, 2 din, 100 taka, 2024 sal, 12345678901234';
    assert.equal(maskPhones(keep), keep);
});

test('script detection', () => {
    assert.equal(detectScript('আমরা ৭ জন'), 'bn');
    assert.equal(detectScript('amra 7 jon'), 'latin');
    assert.equal(detectScript('আমরা stuck'), 'mixed');
    assert.equal(detectScript('123 !!'), 'none');
});

test('keywords: all three forms, word starts only', () => {
    for (const t of ['আমরা ছাদে আটকা পড়েছি', 'chad e atke achi', 'we are trapped on the roof']) {
        assert.equal(matchKeywords(t).some((m) => m.id === 'trapped'), true, t);
    }
    assert.equal(matchKeywords('ছেলেটি আগুনে পুড়েছে').some((m) => m.id === 'fire'), true); // suffix on Bangla word
    assert.equal(matchKeywords('the firewall is down').some((m) => m.id === 'fire'), false); // 4-letter Latin words match exactly
    assert.equal(matchKeywords('stucco and fireworks').some((m) => m.id === 'trapped'), false);
    assert.deepEqual(matchKeywords('amra bhalo achi'), []);
});

test('keywords: floor is critical > moderate > none', () => {
    assert.equal(analyze('abbu r insulin shesh').minimumUrgency, 'moderate');
    assert.equal(analyze('chad e atke achi, khabar nei').minimumUrgency, 'critical');
    assert.equal(analyze('sahajjo lagbe').minimumUrgency, null);
});

test('places: word-start match with Bangla and Banglish suffixes', () => {
    for (const t of ['সুনামগঞ্জে পানি উঠছে', 'sunamganje pani uthche', 'Sunamganj Sadar']) {
        const m = matchPlace(t);
        assert.equal(m.status, 'matched', t);
        if (m.status === 'matched') assert.equal(m.district.en, 'Sunamganj');
    }
});

test('places: spelling aliases and city areas stay at district level', () => {
    for (const [t, d] of [['chittagong e', 'Chattogram'], ['Comilla', 'Cumilla'], ['cox bazar', "Cox's Bazar"], ['mirpur e atke achi', 'Dhaka'], ['পাহাড়তলী', 'Chattogram']]) {
        const m = matchPlace(t);
        assert.equal(m.status === 'matched' && m.district.en, d, t);
    }
});

test('places: unknown, never a guess', () => {
    assert.equal(matchPlace('help lagbe taratari').status, 'unknown');
    assert.equal(matchPlace('').status, 'unknown');
    assert.equal(matchPlace('sylhet or khulna, not sure').status, 'unknown'); // two districts
    assert.equal(matchPlace('please send berate help').status, 'unknown'); // "bera" must not match "berate"
});

test('places: a named district decides between same-named upazilas', () => {
    const m = matchPlace('Kaliganj, Satkhira');
    assert.ok(m.status === 'matched');
    assert.equal(m.district.en, 'Satkhira');
    assert.equal(m.precision, 'upazila');
    assert.equal(matchPlace('Kaliganj').status, 'unknown'); // several districts have a Kaliganj
});

test('analyze: masks the phone and combines the rules', () => {
    const r = analyze('Sylhet e pani gola porjonto, 01712345678');
    assert.ok(!r.masked.includes('0171'));
    assert.equal(r.script, 'latin');
    assert.equal(r.minimumUrgency, 'critical');
    assert.ok(r.place.status === 'matched' && r.place.district.en === 'Sylhet');
});

test('duplicates: same phone or similar words in one district within 24 hours', () => {
    const now = new Date('2026-12-12T12:00:00Z');
    const h = (n: number) => new Date(now.getTime() - n * 3600_000);
    const recent = [
        { id: 'a', phone: '01711111111', message: 'amra 7 jon chad e atke achi khabar nei', districtId: 'D1', createdAt: h(2) },
        { id: 'b', phone: '01722222222', message: 'bari te pani uthche shishu ache', districtId: 'D2', createdAt: h(1) },
        { id: 'c', phone: '01711111111', message: 'old request', districtId: 'D1', createdAt: h(30) },
    ];
    assert.deepEqual(findDuplicates({ phone: '01711111111', message: 'help', districtId: null, now }, recent), [{ id: 'a', reason: 'same-phone' }]);
    assert.deepEqual(
        findDuplicates({ phone: '01733333333', message: 'amra 7 jon chad e atke achi khabar nei please', districtId: 'D1', now }, recent),
        [{ id: 'a', reason: 'similar-text' }],
    );
    assert.deepEqual(findDuplicates({ phone: '01733333333', message: 'amra 7 jon chad e atke achi khabar nei', districtId: 'D2', now }, recent), []);
});