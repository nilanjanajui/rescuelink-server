export const URGENCY_RANK = { low: 0, moderate: 1, critical: 2 } as const;
export type Urgency = keyof typeof URGENCY_RANK;

// All pair arrays are [predicted, gold]. Empty input gives NaN, never a fake 100%.
export const accuracy = (pairs: [unknown, unknown][]) =>
    pairs.length ? pairs.filter(([p, g]) => p === g).length / pairs.length : NaN;

export function criticalScores(pairs: [Urgency, Urgency][]) {
    let tp = 0, fp = 0, fn = 0;
    for (const [p, g] of pairs) {
        if (p === 'critical' && g === 'critical') tp++;
        else if (p === 'critical') fp++;
        else if (g === 'critical') fn++;
    }
    return { tp, fp, fn, recall: tp + fn ? tp / (tp + fn) : NaN, precision: tp + fp ? tp / (tp + fp) : NaN };
}

// Share of messages given a LOWER urgency than the gold label: the dangerous mistake.
export const underTriage = (pairs: [Urgency, Urgency][]) =>
    pairs.length ? pairs.filter(([p, g]) => URGENCY_RANK[p] < URGENCY_RANK[g]).length / pairs.length : NaN;

// The opposite mistake: urgency HIGHER than the gold label (false alarms, queue-jumping).
export const overTriage = (pairs: [Urgency, Urgency][]) =>
    pairs.length ? pairs.filter(([p, g]) => URGENCY_RANK[p] > URGENCY_RANK[g]).length / pairs.length : NaN;

export function setScores(pairs: [string[], string[]][]) {
    let tp = 0, fp = 0, fn = 0;
    for (const [p, g] of pairs) {
        const P = new Set(p), G = new Set(g);
        for (const x of P) G.has(x) ? tp++ : fp++;
        for (const x of G) if (!P.has(x)) fn++;
    }
    const precision = tp + fp ? tp / (tp + fp) : NaN;
    const recall = tp + fn ? tp / (tp + fn) : NaN;
    return { precision, recall, f1: precision + recall ? (2 * precision * recall) / (precision + recall) : NaN };
}

export function cohenKappa(a: string[], b: string[]) {
    if (a.length !== b.length || !a.length) return NaN;
    const n = a.length;
    const po = a.filter((x, i) => x === b[i]).length / n;
    const labels = new Set([...a, ...b]);
    let pe = 0;
    for (const l of labels) pe += (a.filter((x) => x === l).length / n) * (b.filter((x) => x === l).length / n);
    return pe === 1 ? 1 : (po - pe) / (1 - pe);
}