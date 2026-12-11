import HelpRequest from '../models/HelpRequest';

const DAY = 24 * 60 * 60 * 1000;

// Phone numbers are deleted 30 days after a request is closed.
export async function purgeOldPhones() {
    const result = await HelpRequest.updateMany(
        {
            status: { $in: ['resolved', 'rejected', 'duplicate'] },
            closedAt: { $lt: new Date(Date.now() - 30 * DAY) },
            phone: { $exists: true },
        },
        { $unset: { phone: 1 } },
    );
    if (result.modifiedCount) console.log(`Removed phone numbers from ${result.modifiedCount} closed help requests`);
}