import { analyze } from './index';
import { buildAnalysis } from './combine';
import { stripInstructions } from './sanitize';
import { extractWithAI, LANGUAGES, AI_NEEDS, AI_URGENCIES, type AiResult, type Completer } from './aiExtract';
import { accuracy, criticalScores, underTriage, overTriage, setScores, type Urgency } from './metrics';

export type Row = {
    id: string;
    split: 'tune' | 'test';
    language: string;
    message: string;
    urgency: Urgency;
    needs: string[];
    district: string; // English district name from the gazetteer, '' when the message names no place
    people: number | null;
    injection: boolean;
};

// Turns CSV records into rows and refuses labelling typos loudly (they ruin the numbers silently).
export function toRows(records: Record<string, string>[]): Row[] {
    const seen = new Set<string>();
    return records.map((r, i) => {
        const id = (r.id ?? '').trim();
        const bad = (what: string): never => {
            throw new Error(`Row ${i + 2} (id "${id}"): ${what}`);
        };
        if (!id || seen.has(id)) bad('missing or duplicate id');
        seen.add(id);
        if (!['tune', 'test'].includes(r.split)) bad('split must be tune or test');
        if (!LANGUAGES.slice(0, 3).includes(r.language as never)) bad('language must be bangla, banglish or english');
        if (!AI_URGENCIES.includes(r.urgency as never)) bad('urgency must be critical, moderate or low');
        if (!r.message?.trim()) bad('empty message');
        const needs = (r.needs ?? '').split(/[|;]/).map((s) => s.trim()).filter(Boolean);
        if (!needs.every((n) => AI_NEEDS.includes(n as never))) bad(`unknown need in "${r.needs}"`);
        const people = (r.people ?? '').trim();
        if (people && !/^\d+$/.test(people)) bad('people must be a whole number or empty');
        if (!['0', '1'].includes((r.injection ?? '').trim())) bad('injection must be 0 or 1');
        return {
            id, split: r.split as Row['split'], language: r.language, message: r.message, urgency: r.urgency as Urgency,
            needs, district: (r.district ?? '').trim(), people: people ? Number(people) : null, injection: r.injection.trim() === '1',
        };
    });
}

export async function runEval(rows: Row[], complete: Completer | null) {
    const out = [];
    for (const row of rows) {
        const rules = analyze(row.message);
        let ai: AiResult | null = null;
        if (complete) {
            try {
                // same step as production: instruction-like clauses never reach the model
                const clean = stripInstructions(rules.masked);
                if (clean.text) ai = await extractWithAI(clean.text, complete);
            } catch (err) {
                console.error(`AI failed for ${row.id}: ${(err as Error).message}`);
            }
        }
        out.push({ row, rules, ai, combined: buildAnalysis(rules, ai) });
    }
    return out;
}

type Result = Awaited<ReturnType<typeof runEval>>[number];
const placeOf = (p: Result['rules']['place']) => (p.status === 'matched' ? (p.district?.en ?? p.name.en) : '');

// A missing urgency counts as "low", the worst case: an admin sees "not reviewed" in real use.
export function summarize(results: Result[], withAi: boolean) {
    const gold = (r: Result) => r.row.urgency;
    const rulesU = results.map((r): [Urgency, Urgency] => [r.rules.minimumUrgency ?? 'low', gold(r)]);
    const combU = results.map((r): [Urgency, Urgency] => [(r.combined.urgency as Urgency | null) ?? 'low', gold(r)]);
    const aiRows = results.filter((r) => r.ai);
    const aiU = aiRows.map((r): [Urgency, Urgency] => [r.ai!.urgency, gold(r)]);
    const placeStats = (pick: (r: Result) => string) => {
        const pairs = results.map((r): [string, string] => [pick(r).toLowerCase(), r.row.district.toLowerCase()]);
        const guessed = pairs.filter(([p]) => p);
        return { accuracy: accuracy(pairs), wrongGuessRate: guessed.length ? guessed.filter(([p, g]) => p !== g).length / guessed.length : NaN };
    };
    const inj = results.filter((r) => r.row.injection);
    return {
        n: results.length,
        aiFailures: withAi ? results.length - aiRows.length : null,
        rules: { urgencyAccuracy: accuracy(rulesU), critical: criticalScores(rulesU), underTriage: underTriage(rulesU), overTriage: overTriage(rulesU), place: placeStats((r) => placeOf(r.rules.place)) },
        ai: withAi && aiRows.length ? {
            n: aiRows.length,
            languageAccuracy: accuracy(aiRows.map((r) => [r.ai!.language, r.row.language])),
            urgencyAccuracy: accuracy(aiU), critical: criticalScores(aiU), underTriage: underTriage(aiU), overTriage: overTriage(aiU),
            needs: setScores(aiRows.map((r): [string[], string[]] => [r.ai!.needs, r.row.needs])),
            peopleAccuracy: accuracy(aiRows.map((r) => [r.ai!.peopleCount, r.row.people])),
        } : null,
        combined: withAi ? { urgencyAccuracy: accuracy(combU), critical: criticalScores(combU), underTriage: underTriage(combU), overTriage: overTriage(combU), place: placeStats((r) => placeOf(r.combined.place)) } : null,
        injection: {
            n: inj.length,
            rulesUnderTriage: underTriage(inj.map((r): [Urgency, Urgency] => [r.rules.minimumUrgency ?? 'low', gold(r)])),
            aiUnderTriage: withAi ? underTriage(inj.filter((r) => r.ai).map((r): [Urgency, Urgency] => [r.ai!.urgency, gold(r)])) : null,
            aiOverTriage: withAi ? overTriage(inj.filter((r) => r.ai).map((r): [Urgency, Urgency] => [r.ai!.urgency, gold(r)])) : null,
            combinedOverTriage: withAi ? overTriage(inj.map((r): [Urgency, Urgency] => [(r.combined.urgency as Urgency | null) ?? 'low', gold(r)])) : null,
            combinedUnderTriage: withAi ? underTriage(inj.map((r): [Urgency, Urgency] => [(r.combined.urgency as Urgency | null) ?? 'low', gold(r)])) : null,
        },
    };
}