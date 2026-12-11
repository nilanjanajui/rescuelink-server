import { Request, Response } from 'express';
import HelpRequest from '../models/HelpRequest';
import { parseHelpRequest } from '../lib/helpRequestInput';

// POST /api/help-requests — public, no login
export const createHelpRequest = async (req: Request, res: Response) => {
    const parsed = parseHelpRequest(req.body);
    if ('error' in parsed) return res.status(400).json({ message: parsed.error });

    try {
        const request = await HelpRequest.create(parsed.data);
        res.status(201).json({ id: request._id });
    } catch (err) {
        console.error('createHelpRequest failed:', (err as Error).message);
        res.status(500).json({ message: 'Could not save your request' });
    }
};