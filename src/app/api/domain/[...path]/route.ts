import { NextResponse, type NextRequest } from 'next/server';
import { getValidatedServerSession } from '@/lib/server/auth-session';
import {
    matchAllowlistedRoute,
    normalizeDomainPath,
} from '@/lib/server/bff-allowlist';
import {
    BffConfigurationError,
    getBffBearerToken,
} from '@/lib/server/bff-jwt';
import {
    getAllowedOrigins,
    getBackendApiBaseUrl,
} from '@/lib/server/env';

export const dynamic = 'force-dynamic';

type RouteContext = {
    params: Promise<{ path: string[] }>;
};

function errorResponse(
    status: number,
    code: string,
    message: string,
) {
    return NextResponse.json(
        { error: { code, message } },
        {
            status,
            headers: { 'Cache-Control': 'no-store' },
        },
    );
}

function isTrustedMutationOrigin(request: NextRequest): boolean {
    const allowedOrigins = getAllowedOrigins(request.nextUrl.origin);
    const originHeader = request.headers.get('origin');
    if (originHeader) {
        return allowedOrigins.has(originHeader);
    }

    const refererHeader = request.headers.get('referer');
    if (refererHeader) {
        try {
            return allowedOrigins.has(new URL(refererHeader).origin);
        } catch {
            return false;
        }
    }

    // Mutations from browsers must include Origin or Referer.
    return false;
}

async function handleProxy(request: NextRequest, context: RouteContext) {
    const requestStartedAt = performance.now();
    const { path: rawSegments } = await context.params;
    const normalizedPath = normalizeDomainPath(rawSegments ?? []);
    if (!normalizedPath) {
        return errorResponse(400, 'INVALID_DOMAIN_PATH', 'Malformed domain path.');
    }

    const match = matchAllowlistedRoute(normalizedPath, request.method);
    if (!match.ok) {
        return errorResponse(match.status, match.code, match.message);
    }

    const isMutation =
        request.method !== 'GET' &&
        request.method !== 'HEAD';

    if (isMutation && !isTrustedMutationOrigin(request)) {
        return errorResponse(
            403,
            'UNTRUSTED_ORIGIN',
            'Cross-origin domain mutations are not permitted.',
        );
    }

    let internalJwt: string | null = null;
    let sessionDurationMs = 0;
    if (match.rule.auth === 'required') {
        const sessionStartedAt = performance.now();
        const session = await getValidatedServerSession(request.headers);
        sessionDurationMs = performance.now() - sessionStartedAt;
        if (!session) {
            return errorResponse(
                401,
                'UNAUTHENTICATED',
                'Authentication is required for this resource.',
            );
        }

        if (session.user.banned) {
            return errorResponse(
                403,
                'ACCOUNT_SUSPENDED',
                'This account has been suspended.',
            );
        }

        try {
            internalJwt = await getBffBearerToken(request.headers, {
                userId: session.user.id,
                email: session.user.email,
                emailVerified: session.user.emailVerified,
                name: session.user.name,
                includeIdentityClaims: Boolean(match.rule.includeIdentityClaims),
            });
        } catch (error) {
            if (error instanceof BffConfigurationError) {
                return errorResponse(
                    503,
                    error.code,
                    'Domain authentication signing is not configured on this server.',
                );
            }
            return errorResponse(
                500,
                'BFF_SIGNING_FAILED',
                'Unable to authorize domain request.',
            );
        }
    }

    const upstreamUrl = new URL(
        `${getBackendApiBaseUrl()}${normalizedPath}`,
    );
    upstreamUrl.search = request.nextUrl.search;

    // Strip incoming Authorization, Cookie, and spoofable identity headers;
    // only forward explicitly allowed headers.
    const forwardedHeaders = new Headers();
    forwardedHeaders.set('Accept', request.headers.get('accept') || 'application/json');

    const contentType = request.headers.get('content-type');
    if (contentType) {
        forwardedHeaders.set('Content-Type', contentType);
    }

    const idempotencyKey = request.headers.get('idempotency-key');
    if (idempotencyKey) {
        forwardedHeaders.set('Idempotency-Key', idempotencyKey);
    }

    if (internalJwt) {
        forwardedHeaders.set('Authorization', `Bearer ${internalJwt}`);
    }

    let body: ArrayBuffer | undefined;
    if (isMutation) {
        body = await request.arrayBuffer();
    }

    try {
        const upstreamStartedAt = performance.now();
        const upstreamResponse = await fetch(upstreamUrl.toString(), {
            method: request.method,
            headers: forwardedHeaders,
            body: body && body.byteLength > 0 ? body : undefined,
            cache: 'no-store',
        });
        const upstreamDurationMs = performance.now() - upstreamStartedAt;

        const responseHeaders = new Headers();
        responseHeaders.set('Cache-Control', 'no-store');
        responseHeaders.set(
            'Server-Timing',
            `upstream;dur=${upstreamDurationMs.toFixed(1)}, session;dur=${sessionDurationMs.toFixed(1)}, total;dur=${(performance.now() - requestStartedAt).toFixed(1)}`,
        );

        const upstreamContentType = upstreamResponse.headers.get('content-type');
        if (upstreamContentType) {
            responseHeaders.set('Content-Type', upstreamContentType);
        }

        if (upstreamResponse.status === 204) {
            return new NextResponse(null, {
                status: 204,
                headers: responseHeaders,
            });
        }

        const payload = await upstreamResponse.arrayBuffer();
        return new NextResponse(payload, {
            status: upstreamResponse.status,
            headers: responseHeaders,
        });
    } catch {
        return errorResponse(
            503,
            'UPSTREAM_UNAVAILABLE',
            'Unable to reach the Farmora domain service. Please try again shortly.',
        );
    }
}

export async function GET(request: NextRequest, context: RouteContext) {
    return handleProxy(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
    return handleProxy(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
    return handleProxy(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
    return handleProxy(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
    return handleProxy(request, context);
}
