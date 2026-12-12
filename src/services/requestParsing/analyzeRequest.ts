import HelpRequest from '../../models/HelpRequest';
import { analyze, findDuplicates } from './index';
import { buildAnalysis } from './combine';
import { extractWithAI, groqCompleter, groqModel, type Completer } from './aiExtract';

const DAY = 24 * 60 * 60 * 1000;

// Runs after the request is already saved. It never throws: if anything fails the request
// simply stays without suggestions and the admin reviews it by hand.
export async function analyzeHelpRequest(id: string, complete: Completer | null = groqCompleter()) {
    try {
        const request = await HelpRequest.findById(id).lean();
        if (!request) return;

        const rules = analyze(request.message);

        let ai = null;
        let error: string | undefined;
        try {
            if (!complete) throw new Error('GROQ_API_KEY is not set');
            ai = await extractWithAI(rules.masked, complete);
        } catch (err) {
            error = (err as Error).message.slice(0, 200);
            console.error('AI extraction failed:', error);
        }

        const analysis = buildAnalysis(rules, ai, error, groqModel());

        const recent = await HelpRequest.find({ _id: { $ne: id }, createdAt: { $gte: new Date(Date.now() - DAY) } })
            .select('phone message createdAt analysis.place.district.id')
            .limit(200)
            .lean();
        const duplicates = findDuplicates(
            {
                phone: request.phone ?? undefined,
                message: request.message,
                districtId: analysis.place.status === 'matched' ? analysis.place.district.id : null,
            },
            recent.map((r) => ({
                id: String(r._id),
                phone: r.phone ?? undefined,
                message: r.message,
                districtId: (r.analysis as { place?: { district?: { id?: string } } } | undefined)?.place?.district?.id ?? null,
                createdAt: r.createdAt,
            })),
        );

        await HelpRequest.updateOne({ _id: id }, { analysis: { ...analysis, duplicates } });
    } catch (err) {
        console.error('analyzeHelpRequest failed:', (err as Error).message);
    }
}