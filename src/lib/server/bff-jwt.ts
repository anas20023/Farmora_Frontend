import 'server-only';
import { SignJWT } from 'jose';
import { auth } from '@/lib/auth';
import { getInternalJwtConfig } from '@/lib/server/env';

export interface BffSubjectClaims {
    userId: string;
    email?: string | null;
    emailVerified?: boolean;
    name?: string | null;
    includeIdentityClaims?: boolean;
}

export class BffConfigurationError extends Error {
    readonly code = 'INTERNAL_JWT_NOT_CONFIGURED';

    constructor(message = 'Internal BFF signing secret is not configured.') {
        super(message);
        this.name = 'BffConfigurationError';
    }
}

/**
 * Mints a short-lived (<= 60s) HS256 JWT for Express verification.
 * Never returns the token to browser callers; never asserts role authority.
 */
export async function signBffInternalJwt(claims: BffSubjectClaims): Promise<string> {
    const config = getInternalJwtConfig();
    if (!config) {
        throw new BffConfigurationError();
    }

    const secretKey = new TextEncoder().encode(config.secret);
    const payload: Record<string, unknown> = {};

    if (claims.includeIdentityClaims) {
        if (claims.email) payload.email = claims.email;
        if (typeof claims.emailVerified === 'boolean') {
            payload.emailVerified = claims.emailVerified;
        }
        if (claims.name) payload.name = claims.name;
    }

    return new SignJWT(payload)
        .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
        .setSubject(claims.userId)
        .setIssuer(config.issuer)
        .setAudience(config.audience)
        .setIssuedAt()
        .setExpirationTime('60s')
        .sign(secretKey);
}

/**
 * Obtains a Better Auth JWKS-verifiable JWT for the active session,
 * falling back to HS256 internal JWT only when INTERNAL_JWT_SECRET is configured.
 */
export async function getBffBearerToken(
    requestHeaders: Headers,
    claims: BffSubjectClaims,
): Promise<string> {
    try {
        const result = await auth.api.getToken({ headers: requestHeaders });
        if (result?.token) {
            return result.token;
        }
    } catch {
        // Fall through to internal secret fallback if configured
    }

    return signBffInternalJwt(claims);
}
