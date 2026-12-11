type Input = { message: string; phone: string; location?: { lat: number; lng: number } };
type Result = { data: Input } | { error: string };

const toAsciiDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));

export function parseHelpRequest(body: unknown): Result {
    const { message, phone, location } = (body ?? {}) as Record<string, unknown>;

    if (typeof message !== 'string' || message.trim().length < 3) return { error: 'Please describe what you need' };
    if (message.trim().length > 1000) return { error: 'Message must be 1000 characters or fewer' };

    const digits = typeof phone === 'string' ? toAsciiDigits(phone).replace(/[\s-]/g, '') : '';
    const mobile = /^(?:\+?88)?(01[3-9]\d{8})$/.exec(digits);
    if (!mobile) return { error: 'Enter a valid Bangladeshi mobile number' };

    const data: Input = { message: message.trim(), phone: mobile[1] };

    if (location != null) {
        const { lat, lng } = location as Record<string, unknown>;
        if (typeof lat !== 'number' || typeof lng !== 'number' || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) {
            return { error: 'Invalid location' };
        }
        data.location = { lat, lng };
    }
    return { data };
}


export const NEEDS = ['rescue', 'medical', 'food', 'water', 'shelter', 'other'] as const;
const URGENCIES = ['critical', 'moderate', 'low'] as const;
const ACTIONS = ['save', 'reject', 'duplicate'] as const;

type Review = {
    action: (typeof ACTIONS)[number];
    urgency?: (typeof URGENCIES)[number];
    needs: (typeof NEEDS)[number][];
    placeText?: string;
    peopleCount?: number;
    adminNote?: string;
};

// Admin edits. Only these fields can change; status is decided by `action`.
export function parseReview(body: unknown): { data: Review } | { error: string } {
    const b = (body ?? {}) as Record<string, unknown>;
    const action = b.action as Review['action'];
    if (!ACTIONS.includes(action)) return { error: 'Invalid action' };

    const urgency = b.urgency as Review['urgency'];
    if (urgency != null && !URGENCIES.includes(urgency)) return { error: 'Invalid urgency' };
    if (action === 'save' && !urgency) return { error: 'Choose an urgency before saving' };

    const needs = Array.isArray(b.needs) ? b.needs : [];
    if (!needs.every((n) => NEEDS.includes(n as never))) return { error: 'Invalid need' };

    const placeText = typeof b.placeText === 'string' ? b.placeText.trim().slice(0, 200) : undefined;
    const adminNote = typeof b.adminNote === 'string' ? b.adminNote.trim().slice(0, 500) : undefined;

    let peopleCount: number | undefined;
    if (b.peopleCount != null && b.peopleCount !== '') {
        peopleCount = Number(b.peopleCount);
        if (!Number.isInteger(peopleCount) || peopleCount < 1 || peopleCount > 100000) return { error: 'Invalid people count' };
    }

    return {
        data: { action, urgency: urgency ?? undefined, needs: [...new Set(needs)] as Review['needs'], placeText, peopleCount, adminNote },
    };
}