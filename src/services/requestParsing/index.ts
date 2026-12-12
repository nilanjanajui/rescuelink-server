import { normalizeText, maskPhones, detectScript } from './normalize';
import { matchKeywords, minimumUrgency } from './keywords';
import { matchPlace } from './places';

export { findDuplicates } from './duplicates';
export { normalizeText, maskPhones, detectScript } from './normalize';
export { matchKeywords, minimumUrgency } from './keywords';
export { matchPlace } from './places';

// Everything the rules can say about a message, with no AI involved.
// `masked` is the only version of the text that may be sent to an AI service.
export function analyze(message: string) {
    const normalized = normalizeText(message);
    const masked = maskPhones(normalized);
    const keywords = matchKeywords(masked);
    return {
        masked,
        script: detectScript(masked),
        keywords,
        minimumUrgency: minimumUrgency(keywords),
        place: matchPlace(masked),
    };
}