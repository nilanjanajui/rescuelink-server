type Req = {
    urgency?: 'critical' | 'moderate' | 'low';
    needs?: string[];
    placeText?: string;
    publicSummary?: string;
    disasterType?: 'flood' | 'earthquake' | 'fire' | 'cyclone' | 'other';
    volunteersNeeded?: number;
    pin?: { lat: number; lng: number };
};

// What an admin must fill in before a request can become a public mission.
export function missingForConfirm(r: Req): string[] {
    const missing: string[] = [];
    if (!r.urgency) missing.push('urgency');
    if (!r.placeText) missing.push('place');
    if (!r.publicSummary) missing.push('public summary');
    if (!r.pin) missing.push('map pin');
    return missing;
}

// Builds the public mission from admin-written fields only.
// The phone number and the original message are deliberately never read here.
export function missionFields(r: Req, postedBy: string) {
    const needs = r.needs?.length ? r.needs.join(', ') : 'help';
    return {
        title: `Needed: ${needs} — ${r.placeText}`.slice(0, 120),
        shortDescription: r.publicSummary!.slice(0, 160),
        fullDescription: r.publicSummary!,
        disasterType: r.disasterType ?? 'other',
        urgency: r.urgency!,
        location: r.placeText!,
        coordinates: r.pin!,
        volunteersNeeded: r.volunteersNeeded ?? 5,
        volunteersJoined: 0,
        status: 'active' as const,
        imageUrl: '/mission-placeholder.svg', // resolved by the website, not the API
        images: ['/mission-placeholder.svg'],
        postedBy,
    };
}