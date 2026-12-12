import { analyze, matchPlace } from './index';
import type { AiResult } from './aiExtract';
import { tokenize } from './normalize';

type Rules = ReturnType<typeof analyze>;
const RANK = { low: 0, moderate: 1, critical: 2 } as const;
type Urgency = keyof typeof RANK;

const higher = (a: Urgency | null, b: Urgency | null): Urgency | null =>
    a && b ? (RANK[a] >= RANK[b] ? a : b) : (a ?? b);

// The AI may add information but can never push urgency below what the keyword rules found,
// and the place always comes from the gazetteer, never from the AI's own words.
export function buildAnalysis(rules: Rules, ai: AiResult | null, error?: string, model?: string) {
    let place = rules.place;
    // The AI's place text is used only if those exact words really are in the message.
    if (place.status === 'unknown' && ai?.placeText) {
        const message = ` ${tokenize(rules.masked).join(' ')} `;
        if (message.includes(` ${tokenize(ai.placeText).join(' ')} `)) place = matchPlace(ai.placeText);
    }
    return {
        state: ai ? ('ok' as const) : ('failed' as const),
        error: ai ? undefined : error,
        model: ai ? model : undefined,
        script: rules.script,
        keywords: rules.keywords.map((k) => k.id),
        minimumUrgency: rules.minimumUrgency,
        urgency: higher(ai?.urgency ?? null, rules.minimumUrgency),
        language: ai?.language,
        needs: ai?.needs ?? [],
        placeText: ai?.placeText ?? undefined,
        peopleCount: ai?.peopleCount ?? undefined,
        summary: ai?.summary,
        place,
        analyzedAt: new Date(),
    };
}