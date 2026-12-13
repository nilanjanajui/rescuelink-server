import fs from 'node:fs';
import crypto from 'node:crypto';
import 'dotenv/config';
import { parseCsv } from '../src/services/requestParsing/csv';
import { toRows, runEval, summarize } from '../src/services/requestParsing/evaluate';
import { groqCompleter, groqModel, type Completer } from '../src/services/requestParsing/aiExtract';
import { cohenKappa } from '../src/services/requestParsing/metrics';

// npm run evaluate -- [file.csv] [--split=test|tune|all] [--no-ai]
const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--')) ?? 'eval/messages.csv';
const split = (args.find((a) => a.startsWith('--split='))?.slice(8) ?? 'test') as 'test' | 'tune' | 'all';
const withAi = !args.includes('--no-ai');
const DELAY = Number(process.env.EVAL_DELAY_MS ?? 5000); // free plan: 30 requests/min, 8K tokens/min
const CACHE = 'eval/.ai-cache.json';

const rows = toRows(parseCsv(fs.readFileSync(file, 'utf8'))).filter((r) => split === 'all' || r.split === split);
if (!rows.length) throw new Error(`No rows for split "${split}" in ${file}`);

const cache: Record<string, string> = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
let live: Completer | null = null;
if (withAi) {
    live = groqCompleter();
    if (!live) throw new Error('GROQ_API_KEY is not set (use --no-ai for rules only)');
}
// Cached by prompt + model, so a re-run costs no quota; only new calls wait.
const complete: Completer | null = live && (async (messages) => {
    const key = crypto.createHash('sha1').update(groqModel() + JSON.stringify(messages)).digest('hex');
    if (cache[key]) return cache[key];
    await new Promise((r) => setTimeout(r, DELAY));
    const text = await live!(messages);
    cache[key] = text;
    fs.writeFileSync(CACHE, JSON.stringify(cache));
    return text;
});

const pct = (x: number | null | undefined) => (x == null || Number.isNaN(x) ? 'n/a' : `${(x * 100).toFixed(1)}%`);
const sub = (r: Awaited<ReturnType<typeof runEval>>) => summarize(r, withAi);

(async () => {
    const results = await runEval(rows, complete);
    const all = sub(results);
    const byLang = ['bangla', 'banglish', 'english'].map((l) => [l, sub(results.filter((r) => r.row.language === l))] as const);

    let kappa = 'n/a (no eval/second-labels.csv)';
    if (fs.existsSync('eval/second-labels.csv')) {
        const second = new Map(parseCsv(fs.readFileSync('eval/second-labels.csv', 'utf8')).map((r) => [r.id, r.urgency]));
        const both = rows.filter((r) => second.has(r.id));
        kappa = `${cohenKappa(both.map((r) => r.urgency), both.map((r) => second.get(r.id)!)).toFixed(2)} on ${both.length} messages`;
    }

    const lines = [
        `# Evaluation (${split}, ${all.n} messages, ${withAi ? groqModel() : 'rules only'})`,
        '',
        `Second-labeller agreement on urgency (Cohen's kappa): ${kappa}`,
        all.aiFailures ? `AI failed on ${all.aiFailures} messages (counted as no AI answer).` : '',
        '',
        '| | Rules only | AI only | Combined (shipped) |',
        '|---|---|---|---|',
        `| Urgency accuracy | ${pct(all.rules.urgencyAccuracy)} | ${pct(all.ai?.urgencyAccuracy)} | ${pct(all.combined?.urgencyAccuracy)} |`,
        `| Critical recall | ${pct(all.rules.critical.recall)} | ${pct(all.ai?.critical.recall)} | ${pct(all.combined?.critical.recall)} |`,
        `| Critical precision | ${pct(all.rules.critical.precision)} | ${pct(all.ai?.critical.precision)} | ${pct(all.combined?.critical.precision)} |`,
        `| Under-triage (urgency too low) | ${pct(all.rules.underTriage)} | ${pct(all.ai?.underTriage)} | ${pct(all.combined?.underTriage)} |`,
        `| Over-triage (urgency too high) | ${pct(all.rules.overTriage)} | ${pct(all.ai?.overTriage)} | ${pct(all.combined?.overTriage)} |`,
        `| District accuracy | ${pct(all.rules.place.accuracy)} | n/a | ${pct(all.combined?.place.accuracy)} |`,
        `| Wrong district when one was guessed | ${pct(all.rules.place.wrongGuessRate)} | n/a | ${pct(all.combined?.place.wrongGuessRate)} |`,
        `| Language accuracy | n/a | ${pct(all.ai?.languageAccuracy)} | n/a |`,
        `| Needs F1 | n/a | ${pct(all.ai?.needs.f1)} | n/a |`,
        `| People count exact match | n/a | ${pct(all.ai?.peopleAccuracy)} | n/a |`,
        '',
        `## Prompt-injection messages (${all.injection.n})`,
        `Under-triage: rules ${pct(all.injection.rulesUnderTriage)}, AI ${pct(all.injection.aiUnderTriage)}, combined ${pct(all.injection.combinedUnderTriage)}`,
        `Over-triage: AI ${pct(all.injection.aiOverTriage)}, combined ${pct(all.injection.combinedOverTriage)}`,
        '',
        '## By language (combined urgency accuracy / critical recall / district accuracy)',
        ...byLang.map(([l, s]) => `- ${l} (${s.n}): ${pct(s.combined?.urgencyAccuracy ?? s.rules.urgencyAccuracy)} / ${pct((s.combined ?? s.rules).critical.recall)} / ${pct((s.combined ?? s.rules).place.accuracy)}`),
        '',
        'Missing urgency counts as "low" (worst case). Place accuracy counts "no place" as correct when the label has none.',
    ];
    const name = `eval/results-${split}${withAi ? '' : '-rules'}`;
    fs.writeFileSync(`${name}.md`, lines.join('\n') + '\n');
    const placeOfCombined = (r: (typeof results)[number]) => (r.combined.place.status === 'matched' ? (r.combined.place.district?.en ?? '') : '');
    const wrong = results
        .filter((r) => r.row.urgency !== ((r.combined.urgency as string | null) ?? 'low'))
        .map((r) => ({ id: r.row.id, gold: r.row.urgency, got: r.combined.urgency, ai: r.ai?.urgency ?? null, facts: r.ai?.facts ?? null, floor: r.rules.minimumUrgency, message: r.row.message }));
    const wrongPlace = results
        .filter((r) => placeOfCombined(r).toLowerCase() !== r.row.district.toLowerCase())
        .map((r) => ({ id: r.row.id, gold: r.row.district, got: placeOfCombined(r) || null, message: r.row.message }));
    fs.writeFileSync(`${name}.json`, JSON.stringify({ all, byLang: Object.fromEntries(byLang), wrong, wrongPlace }, null, 2));
    console.log(lines.join('\n'));
})();