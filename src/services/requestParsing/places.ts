import gazetteer from './data/gazetteer.json';
import aliases from './data/placeAliases.json';
import { tokenize, matchesAtWordStart } from './normalize';

type Place = (typeof gazetteer)[number];

export type PlaceMatch =
    | {
        status: 'matched';
        precision: 'district' | 'upazila';
        name: { en: string; bn: string };
        district: { id: string; en: string; bn: string };
        lat: number;
        lng: number;
        matchedTerm: string;
    }
    | { status: 'unknown' };

type Entry = { place: Place; term: string; words: string[] };

const districts = gazetteer.filter((p) => p.type === 'district');

const entries: Entry[] = [
    ...gazetteer.flatMap((p) => [p.en, p.bn].map((term) => ({ place: p, term, words: tokenize(term) }))),
    ...aliases.flatMap((a) => {
        const place = districts.find((d) => d.en === a.district);
        if (!place) throw new Error(`placeAliases.json: unknown district "${a.district}"`);
        return [{ place, term: a.alias, words: tokenize(a.alias) }];
    }),
];

// Finds the place a message talks about. Never guesses: no match, or matches in two
// different districts, give 'unknown', and the admin sets the pin by hand.
export function matchPlace(text: string): PlaceMatch {
    const words = tokenize(text);
    const hits = entries.filter((e) => matchesAtWordStart(words, e.words));
    if (hits.length === 0) return { status: 'unknown' };

    // If the text names a district, that district decides which Kaliganj or Sadar is meant.
    const named = new Set(hits.filter((h) => h.place.type === 'district').map((h) => h.place.districtId));
    if (named.size > 1) return { status: 'unknown' };
    const pool = named.size === 1 ? hits.filter((h) => h.place.districtId === [...named][0]) : hits;

    if (new Set(pool.map((h) => h.place.districtId)).size > 1) return { status: 'unknown' };

    const upazilas = new Map(pool.filter((h) => h.place.type === 'upazila').map((h) => [h.place.id, h]));
    const chosen =
        upazilas.size === 1
            ? [...upazilas.values()][0]
            : pool.find((h) => h.place.type === 'district'); // several upazilas of one district: stay at district level
    if (!chosen) {
        const d = districts.find((x) => x.districtId === pool[0].place.districtId)!;
        return toMatch(d, d.en);
    }
    return toMatch(chosen.place, chosen.term);
}

function toMatch(p: Place, matchedTerm: string): PlaceMatch {
    return {
        status: 'matched',
        precision: p.type === 'upazila' ? 'upazila' : 'district',
        name: { en: p.en, bn: p.bn },
        district: { id: p.districtId, en: p.district, bn: p.districtBn },
        lat: p.lat,
        lng: p.lng,
        matchedTerm,
    };
}