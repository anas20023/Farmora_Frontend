import 'server-only';

export function getBackendApiBaseUrl(): string {
    const raw = (
        process.env.BACKEND_API_URL ??
        process.env.NEXT_PUBLIC_API_BASE_URL ??
        'http://localhost:5000/api/v1'
    )
        .trim()
        .replace(/\/+$/, '');

    try {
        const parsed = new URL(raw);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            throw new Error('Backend API URL must use HTTP or HTTPS.');
        }

        const normalized = parsed.toString().replace(/\/+$/, '');
        return normalized.endsWith('/api/v1')
            ? normalized
            : `${normalized}/api/v1`;
    } catch {
        // Prevent malformed deployment values such as "base" from becoming
        // DNS lookups for a host literally named "base". The request will
        // fail cleanly as UPSTREAM_UNAVAILABLE and public data providers can
        // use their existing fixture fallback.
        return 'http://localhost:5000/api/v1';
    }
}

export function getInternalJwtConfig(): {
    secret: string;
    issuer: string;
    audience: string;
} | null {
    const secret = process.env.INTERNAL_JWT_SECRET?.trim() ?? '';
    if (secret.length < 32) {
        return null;
    }

    return {
        secret,
        issuer: process.env.INTERNAL_JWT_ISSUER?.trim() || 'farmora-frontend-bff',
        audience: process.env.INTERNAL_JWT_AUDIENCE?.trim() || 'farmora-backend-api',
    };
}

export function getAllowedOrigins(requestOrigin: string): Set<string> {
    const origins = new Set<string>([requestOrigin]);
    const configured = process.env.BETTER_AUTH_URL?.trim();
    if (configured) {
        try {
            origins.add(new URL(configured).origin);
        } catch {
            // Ignore malformed BETTER_AUTH_URL here; Better Auth handles its own validation.
        }
    }
    return origins;
}
