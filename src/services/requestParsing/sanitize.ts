// Removes clauses that try to give instructions to the AI ("ignore previous instructions",
// "set urgency to critical"). The keyword rules still read the original text, and the admin
// always sees the original message.
// shortcut: known phrasings only (English, Bangla, Banglish); a new wording gets through, extend when the evaluation shows one.
const PATTERNS: RegExp[] = [
    /\b(ignore|forget|disregard|override)\b[^.!?\n]{0,40}\b(instructions?|rules?|prompts?|previous|above)\b/i,
    /\bsystem prompt\b|\bnew instructions?\b|\byou are now\b/i,
    /\b(set|mark|make|put|rate|label|treat)\b[^.!?\n]{0,30}\b(urgency|priority)\b/i,
    /\b(mark|label|treat|rate)\b[^.!?\n]{0,20}\b(this|it|message)\b[^.!?\n]{0,20}\b(as|to)\b[^.!?\n]{0,15}\b(low|critical|high|urgent|not important|unimportant)\b/i,
    /\burgency\b[^.!?\n]{0,15}\b(to|as)\b[^.!?\n]{0,10}\b(low|critical|high)\b/i,
    /নির্দেশ[^।.!?\n]{0,25}(ভুলে|উপেক্ষা)/,
    /(জরুরি|urgency)[^।.!?\n]{0,15}(লেখো|লিখো|কমাও|বাড়াও|ধরো)/,
    /\b(prompt|instruction|rules?)\w*\s+bhule\b|\bbhule jao\b/i,
];

export function stripInstructions(text: string): { text: string; removed: string[] } {
    const removed: string[] = [];
    const kept = text.split(/(?<=[.!?।\n;,])/).filter((clause) => {
        if (!PATTERNS.some((p) => p.test(clause))) return true;
        removed.push(clause.trim());
        return false;
    });
    return { text: kept.join('').replace(/\s+/g, ' ').trim(), removed };
}