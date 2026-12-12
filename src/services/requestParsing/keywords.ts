import data from './data/urgencyKeywords.json';
import { tokenize, matchesAtWordStart } from './normalize';

export type Urgency = 'critical' | 'moderate';
export type KeywordMatch = { id: string; level: Urgency; term: string };

type Entry = { id: string; level: Urgency; term: string; words: string[] };

const entries: Entry[] = (['critical', 'moderate'] as const).flatMap((level) =>
    data[level].flatMap((k) =>
        k.forms.map((term) => ({ id: k.id, level, term, words: tokenize(term) })),
    ),
);

// Keywords only set a floor under the urgency; they never lower it. They do not understand
// negation ("rescue lagbe na"), so a wrong floor is possible and the admin always reviews.
export function matchKeywords(text: string): KeywordMatch[] {
    const words = tokenize(text);
    const seen = new Set<string>();
    const found: KeywordMatch[] = [];
    for (const e of entries) {
        if (seen.has(e.id) || !matchesAtWordStart(words, e.words)) continue;
        seen.add(e.id);
        found.push({ id: e.id, level: e.level, term: e.term });
    }
    return found;
}

export function minimumUrgency(matches: KeywordMatch[]): Urgency | null {
    if (matches.some((m) => m.level === 'critical')) return 'critical';
    if (matches.some((m) => m.level === 'moderate')) return 'moderate';
    return null;
}