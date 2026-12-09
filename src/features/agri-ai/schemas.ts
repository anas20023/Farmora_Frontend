export const DEFAULT_AI_ADVISORY_DISCLAIMER =
    'AI agricultural information is informational; consult a qualified agricultural professional for high-risk decisions.';

export const CROP_CATEGORY_OPTIONS = [
    'CEREAL',
    'PULSE',
    'VEGETABLE',
    'FRUIT',
    'SPICE',
    'OILSEED',
    'CASH_CROP',
] as const;

export function validateAiPrompt(raw: string): {
    ok: boolean;
    value?: string;
    error?: string;
} {
    const cleaned = raw
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
        .trim();
    if (cleaned.length < 2) {
        return {
            ok: false,
            error: 'Enter a question of at least 2 characters.',
        };
    }
    if (cleaned.length > 2000) {
        return {
            ok: false,
            error: 'Prompt must be 2,000 characters or fewer.',
        };
    }
    return { ok: true, value: cleaned };
}

/**
 * Only permit relative domain paths (`/foo`) or http/https URLs in citation
 * links so untrusted/injected strings cannot execute script URLs.
 */
export function getSafeSourceUrl(raw?: string | null): string | null {
    if (!raw) return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
        return trimmed;
    }
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            return parsed.toString();
        }
        return null;
    } catch {
        return null;
    }
}

export function validateKnowledgeDocumentInput(input: {
    title: string;
    content: string;
    sourceUrl?: string;
}): string | null {
    if (input.title.trim().length < 3) {
        return 'Document title must be at least 3 characters.';
    }
    if (input.content.trim().length < 20) {
        return 'Agricultural knowledge content must be at least 20 characters.';
    }
    if (input.sourceUrl?.trim()) {
        const safe = getSafeSourceUrl(input.sourceUrl);
        if (!safe || !safe.startsWith('http')) {
            return 'Source URL must be a valid http:// or https:// reference.';
        }
    }
    return null;
}
