import { Request, Response } from 'express';
import mongoose from 'mongoose';
import HelpRequest from '../models/HelpRequest';
import { parseHelpRequest, parseReview } from '../lib/helpRequestInput';
import Mission from '../models/Mission';
import { missingForConfirm, missionFields } from '../lib/missionFromRequest';
import { analyzeHelpRequest } from '../services/requestParsing/analyzeRequest';

// POST /api/help-requests — public, no login
export const createHelpRequest = async (req: Request, res: Response) => {
    const parsed = parseHelpRequest(req.body);
    if ('error' in parsed) return res.status(400).json({ message: parsed.error });

    try {
        const request = await HelpRequest.create(parsed.data);
        res.status(201).json({ id: request._id });
        void analyzeHelpRequest(String(request._id));
    } catch (err) {
        console.error('createHelpRequest failed:', (err as Error).message);
        res.status(500).json({ message: 'Could not save your request' });
    }
};

const OPEN = ['new', 'ready', 'manual'];

// GET /api/help-requests — admin. Critical first, then not yet reviewed (could be critical),
// then moderate, then low; oldest first inside each group.
export const listHelpRequests = async (_req: Request, res: Response) => {
    try {
        const requests = await HelpRequest.aggregate([
            { $match: { status: { $in: OPEN } } },
            {
                $addFields: {
                    weight: {
                        $switch: {
                            branches: [
                                { case: { $eq: ['$urgency', 'critical'] }, then: 0 },
                                { case: { $eq: ['$urgency', 'moderate'] }, then: 2 },
                                { case: { $eq: ['$urgency', 'low'] }, then: 3 },
                            ],
                            default: 1,
                        },
                    },
                },
            },
            { $sort: { weight: 1, createdAt: 1 } },
            { $limit: 200 },
        ]);
        res.json({ requests });
    } catch (err) {
        console.error('listHelpRequests failed:', (err as Error).message);
        res.status(500).json({ message: 'Failed to load requests' });
    }
};

// PATCH /api/help-requests/:id — admin edits fields, or rejects / marks duplicate
export const reviewHelpRequest = async (req: Request, res: Response) => {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid id' });

    const parsed = parseReview(req.body);
    if ('error' in parsed) return res.status(400).json({ message: parsed.error });
    const { action, ...fields } = parsed.data;

    try {
        const updated = await HelpRequest.findOneAndUpdate(
            { _id: id, status: { $in: OPEN } } as mongoose.QueryFilter<unknown>,
            action === 'save'
                ? { ...fields, status: 'ready' }
                : { ...fields, status: action === 'reject' ? 'rejected' : 'duplicate', closedAt: new Date() },
            { returnDocument: 'after', runValidators: true },
        );
        if (!updated) return res.status(409).json({ message: 'Request not found or already processed' });
        res.json({ request: updated });
    } catch (err) {
        console.error('reviewHelpRequest failed:', (err as Error).message);
        res.status(500).json({ message: 'Could not update the request' });
    }
};


// POST /api/help-requests/:id/confirm — admin. Creates exactly one public mission.
export const confirmHelpRequest = async (req: Request, res: Response) => {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid id' });

    try {
        const existing = await HelpRequest.findById(id).lean();
        if (!existing || existing.status !== 'ready') {
            return res.status(409).json({ message: 'Only requests saved as ready can be confirmed' });
        }
        const missing = missingForConfirm(existing as never);
        if (missing.length) return res.status(400).json({ message: `Missing: ${missing.join(', ')}` });

        // Claim the request first. A second click finds it already confirmed and stops here.
        const missionId = new mongoose.Types.ObjectId();
        const claimed = await HelpRequest.findOneAndUpdate(
            { _id: id, status: 'ready' } as mongoose.QueryFilter<unknown>,
            { status: 'confirmed', missionId },
            { returnDocument: 'after' },
        ).lean();
        if (!claimed) return res.status(409).json({ message: 'Already confirmed' });

        try {
            await Mission.create({ _id: missionId, ...missionFields(claimed as never, req.user!.id) });
        } catch (err) {
            await HelpRequest.updateOne({ _id: id }, { status: 'ready', $unset: { missionId: 1 } });
            throw err;
        }
        res.status(201).json({ missionId });
    } catch (err) {
        console.error('confirmHelpRequest failed:', (err as Error).message);
        res.status(500).json({ message: 'Could not create the mission' });
    }
};