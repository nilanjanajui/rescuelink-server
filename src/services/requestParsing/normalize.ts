const BANGLA_ZERO = 0x09e6;

// NFC + Bangla digits to 0-9 + lower-case Latin + one space between words.
export function normalizeText(input: string): string {
    return input
        .normalize('NFC')
        .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - BANGLA_ZERO))
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();
}

// Bangladeshi mobile numbers, with +88 / 88 prefix and spaces or dashes between digits.
const PHONE = /(?<!\d)(?:(?:\+\s?)?88[\s-]?)?0[\s-]?1[3-9](?:[\s-]?\d){8}(?!\d)/g;

// Expects text that went through normalizeText (digits must already be 0-9).
export function maskPhones(text: string): string {
    return text.replace(PHONE, '[phone]');
}

export type Script = 'bn' | 'latin' | 'mixed' | 'none';

// Script only. The AI later tells English from Banglish inside 'latin'.
export function detectScript(text: string): Script {
    const bn = /[\u0980-\u09FF]/.test(text.replace(/[০-৯]/g, ''));
    const latin = /[A-Za-z]/.test(text);
    if (bn && latin) return 'mixed';
    if (bn) return 'bn';
    if (latin) return 'latin';
    return 'none';
}

// For matching only: also drops apostrophes and zero-width characters, and splits into words.
// \p{M} keeps Bangla vowel signs attached to their letters.
export function tokenize(input: string): string[] {
    const folded = normalizeText(input).replace(/['’‘`\u200b-\u200d\ufeff]/g, '');
    return folded.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
}

// Latin words of 4 letters or fewer must match exactly; longer words and Bangla words
// may continue (সুনামগঞ্জে, sunamganje). This keeps "bera" from matching "berate".
export function matchesAtWordStart(words: string[], term: string[]): boolean {
    if (term.length === 0) return false;
    for (let i = 0; i + term.length <= words.length; i++) {
        let ok = true;
        for (let j = 0; j < term.length && ok; j++) {
            const w = words[i + j];
            const t = term[j];
            const last = j === term.length - 1;
            const exactOnly = /^[a-z]+$/.test(t) && t.length <= 4;
            ok = last && !exactOnly ? w.startsWith(t) : w === t;
        }
        if (ok) return true;
    }
    return false;
}