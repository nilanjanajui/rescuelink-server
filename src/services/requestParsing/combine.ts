import { analyze, matchPlace } from './index';
import { criticalByFacts, type AiResult } from './aiExtract';
import { tokenize } from './normalize';

type Rules = ReturnType<typeof analyze>;
const RANK = { low: 0, moderate: 1, critical: 2 } as const;
type Urgency = keyof typeof RANK;

// shortcut: a short question with no place ("is the hotline open?") also becomes moderate. Harmless over-triage; refine when admins complain.
const SHORT_PLEA = 50;

// The AI decides urgency. Keywords only decide when the AI failed, and are otherwise shown next to it
// (minimumUrgency) so the admin sees a disagreement. A message of 50 characters or less with no known
// place is a plea with no details, so "low" is raised to moderate. The place always comes from the
// gazetteer, never from the AI's own words.
export function buildAnalysis(rules: Rules, ai: AiResult | null, error?: string, model?: string) {
    let place = rules.place;
    // The AI's place text is used only if those exact words really are in the message.
    if (place.status === 'unknown' && ai?.placeText) {
        const message = ` ${tokenize(rules.masked).join(' ')} `;
        if (message.includes(` ${tokenize(ai.placeText).join(' ')} `)) place = matchPlace(ai.placeText);
    }
    const shortPlea = place.status !== 'matched' && [...rules.masked.trim()].length <= SHORT_PLEA;
    // v3: facts that meet the critical rule make it critical whatever urgency the model chose; otherwise as in v2.
    const urgency: Urgency | null = ai
        ? criticalByFacts(ai.facts) ? 'critical' : ai.urgency === 'low' && shortPlea ? 'moderate' : ai.urgency
        : rules.minimumUrgency;
    return {
        state: ai ? ('ok' as const) : ('failed' as const),
        error: ai ? undefined : error,
        model: ai ? model : undefined,
        script: rules.script,
        keywords: rules.keywords.map((k) => k.id),
        minimumUrgency: rules.minimumUrgency,
        urgency,
        language: ai?.language,
        needs: ai?.needs ?? [],
        placeText: ai?.placeText ?? undefined,
        peopleCount: ai?.peopleCount ?? undefined,
        summary: ai?.summary,
        place,
        analyzedAt: new Date(),
    };
}