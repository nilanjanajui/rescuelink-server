import HelpRequest from '../models/HelpRequest';

const DAY = 24 * 60 * 60 * 1000;
const CLOSED: ('resolved' | 'rejected' | 'duplicate')[] = ['resolved', 'rejected', 'duplicate'];

// Closed requests lose their phone number 30 days after closing.
// Requests nobody has closed lose it 90 days after they were sent.
export function phonePurgeFilter(now: number) {
    return {
        phone: { $exists: true },
        $or: [
            { status: { $in: CLOSED }, closedAt: { $lt: new Date(now - 30 * DAY) } },
            { status: { $nin: CLOSED }, createdAt: { $lt: new Date(now - 90 * DAY) } },
        ],
    };
}

export async function purgeOldPhones() {
    const result = await HelpRequest.updateMany(phonePurgeFilter(Date.now()), { $unset: { phone: 1 } });
    if (result.modifiedCount) console.log(`Removed phone numbers from ${result.modifiedCount} help requests`);
}
