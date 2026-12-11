import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { verifyJWT } from '../middleware/verifyJWT';
import { requireRole } from '../middleware/requireRole';
import { createHelpRequest, listHelpRequests, reviewHelpRequest, confirmHelpRequest } from '../controllers/helpRequest.controller';

// Generous on purpose: many phones in one area can share a mobile carrier IP.
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many requests. In an emergency call 999.' },
});

const router = Router();
router.post('/', limiter, createHelpRequest);
router.get('/', verifyJWT, requireRole('admin'), listHelpRequests);
router.patch('/:id', verifyJWT, requireRole('admin'), reviewHelpRequest);
router.post('/:id/confirm', verifyJWT, requireRole('admin'), confirmHelpRequest);
export default router;