import { ApiError } from '@/lib/api/client';
import type { ApiErrorEnvelope } from '@/lib/api/contracts';

export interface BffRequestOptions extends Omit<RequestInit, 'cache' | 'credentials'> {
    idempotencyKey?: string;
}

export class BffError extends ApiError {
    readonly code?: string;
    readonly fieldErrors?: Record<string, string | string[]>;
    readonly requestId?: string;

    constructor(
        message: string,
        status: number,
        options?: {
            code?: string;
            fieldErrors?: Record<string, string | string[]>;
            requestId?: string;
            details?: unknown;
        },
    ) {
        super(message, status, options?.details);
        this.name = 'BffError';
        this.code = options?.code;
        this.fieldErrors = options?.fieldErrors;
        this.requestId = options?.requestId;
    }
}

function parseErrorPayload(payload: unknown): {
    message?: string;
    code?: string;
    fieldErrors?: Record<string, string | string[]>;
    requestId?: string;
} {
    if (!payload || typeof payload !== 'object') return {};

    const envelope = payload as ApiErrorEnvelope;
    if (envelope.error && typeof envelope.error === 'object') {
        return {
            message: envelope.error.message,
            code: envelope.error.code,
            fieldErrors: envelope.error.details,
            requestId: envelope.error.requestId,
        };
    }

    return {
        message:
            typeof envelope.message === 'string'
                ? envelope.message
                : typeof envelope.error === 'string'
                  ? envelope.error
                  : undefined,
    };
}

/**
 * Same-origin typed fetch client targeting `/api/domain/...`.
 * Sends Better Auth cookies via same-origin credentials and disables caching.
 */
export async function bffRequest<T>(
    path: string,
    options: BffRequestOptions = {},
): Promise<T> {
    const { idempotencyKey, ...init } = options;
    const headers = new Headers(init.headers);
    headers.set('Accept', 'application/json');

    const isFormData =
        typeof FormData !== 'undefined' && init.body instanceof FormData;

    if (init.body && !isFormData && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }

    if (idempotencyKey) {
        headers.set('Idempotency-Key', idempotencyKey);
    }

    const cleanPath = path.replace(/^\/+/, '');
    const response = await fetch(`/api/domain/${cleanPath}`, {
        ...init,
        headers,
        cache: 'no-store',
        credentials: 'same-origin',
    });

    if (response.status === 204) {
        return undefined as T;
    }

    const contentType = response.headers.get('content-type') ?? '';
    const payload: unknown = contentType.includes('application/json')
        ? await response.json()
        : await response.text();

    if (!response.ok) {
        const parsed = parseErrorPayload(payload);
        throw new BffError(
            parsed.message ?? 'The request could not be completed.',
            response.status,
            {
                code: parsed.code,
                fieldErrors: parsed.fieldErrors,
                requestId: parsed.requestId,
                details: payload,
            },
        );
    }

    return payload as T;
}
