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
const DISASTERS = ['flood', 'earthquake', 'fire', 'cyclone', 'other'] as const;
const ACTIONS = ['save', 'reject', 'duplicate'] as const;

type Review = {
    action: (typeof ACTIONS)[number];
    urgency?: (typeof URGENCIES)[number];
    needs: (typeof NEEDS)[number][];
    placeText?: string;
    peopleCount?: number;
    adminNote?: string;
    disasterType?: (typeof DISASTERS)[number];
    volunteersNeeded?: number;
    publicSummary?: string;
    pin?: { lat: number; lng: number };
};

// shortcut: Bangladesh-only bounding box, widen it if the service ever leaves Bangladesh.
const inBangladesh = (lat: number, lng: number) => lat >= 20.5 && lat <= 26.7 && lng >= 88 && lng <= 92.8;

const blank = (v: unknown) => v == null || v === '';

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

    const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : undefined);

    const disasterType = b.disasterType as Review['disasterType'];
    if (!blank(disasterType) && !DISASTERS.includes(disasterType as never)) return { error: 'Invalid disaster type' };

    const whole = (v: unknown, max: number) => {
        const n = Number(v);
        return Number.isInteger(n) && n >= 1 && n <= max ? n : null;
    };
    let peopleCount: number | undefined;
    if (!blank(b.peopleCount)) {
        const n = whole(b.peopleCount, 100000);
        if (n === null) return { error: 'Invalid people count' };
        peopleCount = n;
    }
    let volunteersNeeded: number | undefined;
    if (!blank(b.volunteersNeeded)) {
        const n = whole(b.volunteersNeeded, 1000);
        if (n === null) return { error: 'Volunteers needed must be 1 to 1000' };
        volunteersNeeded = n;
    }

    let pin: Review['pin'];
    if (b.pin != null) {
        const { lat, lng } = b.pin as Record<string, unknown>;
        if (typeof lat !== 'number' || typeof lng !== 'number' || !inBangladesh(lat, lng)) {
            return { error: 'Map pin must be inside Bangladesh (check latitude and longitude are not swapped)' };
        }
        pin = { lat, lng };
    }

    return {
        data: {
            action,
            urgency: urgency ?? undefined,
            needs: [...new Set(needs)] as Review['needs'],
            placeText: text(b.placeText, 200),
            peopleCount,
            adminNote: text(b.adminNote, 500),
            disasterType: blank(disasterType) ? undefined : disasterType,
            volunteersNeeded,
            publicSummary: text(b.publicSummary, 300),
            pin,
        },
    };
}