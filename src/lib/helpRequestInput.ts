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