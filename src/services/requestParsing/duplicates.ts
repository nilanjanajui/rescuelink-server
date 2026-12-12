import { normalizeText, maskPhones, tokenize } from './normalize';

export type Recent = { id: string; phone?: string; message: string; districtId?: string | null; createdAt: Date | string };
export type Candidate = { phone?: string; message: string; districtId?: string | null; now?: Date };
export type Duplicate = { id: string; reason: 'same-phone' | 'similar-text' };

const DAY = 24 * 60 * 60 * 1000;

const words = (message: string) => new Set(tokenize(maskPhones(normalizeText(message))).filter((w) => w.length > 1));

function similarity(a: Set<string>, b: Set<string>): number {
    if (a.size < 3 || b.size < 3) return 0;
    let shared = 0;
    for (const w of a) if (b.has(w)) shared++;
    return shared / (a.size + b.size - shared);
}

// Same phone, or very similar words in the same district, within 24 hours.
// A flag for the admin to look at, never an automatic rejection.
export function findDuplicates(candidate: Candidate, recent: Recent[], threshold = 0.6): Duplicate[] {
    const now = (candidate.now ?? new Date()).getTime();
    const mine = words(candidate.message);
    const found: Duplicate[] = [];
    for (const r of recent) {
        const age = now - new Date(r.createdAt).getTime();
        if (age < 0 || age > DAY) continue;
        if (candidate.phone && r.phone && candidate.phone === r.phone) {
            found.push({ id: r.id, reason: 'same-phone' });
        } else if (
            candidate.districtId &&
            candidate.districtId === r.districtId &&
            similarity(mine, words(r.message)) >= threshold
        ) {
            found.push({ id: r.id, reason: 'similar-text' });
        }
    }
    return found;
}