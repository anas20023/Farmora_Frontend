import 'server-only';

export function getBackendApiBaseUrl(): string {
    const raw = (
        process.env.BACKEND_API_URL ??
        process.env.NEXT_PUBLIC_API_BASE_URL ??
        'http://localhost:5000/api/v1'
    )
        .trim()
        .replace(/\/+$/, '');

    return raw.endsWith('/api/v1') ? raw : `${raw}/api/v1`;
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
