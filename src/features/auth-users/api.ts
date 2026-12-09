import { bffRequest, BffError } from '@/lib/api/bff-client';
import type { ApiResponse } from '@/lib/api/contracts';
import type {
    DomainMeResult,
    DomainUserProfile,
    EnrollDomainPayload,
    PendingEnrollment,
    UpdateDomainProfilePayload,
} from './types';

const PENDING_ENROLLMENT_KEY = 'farmora_pending_enrollment';

interface RawMeEnvelope {
    data?: DomainUserProfile | DomainMeResult | null;
    enrolled?: boolean;
    enrollmentRequired?: boolean;
    profile?: DomainUserProfile | null;
}

function normalizeMePayload(payload: RawMeEnvelope): DomainMeResult {
    const inner = payload.data ?? payload;
    if (!inner || typeof inner !== 'object') {
        return {
            enrolled: false,
            enrollmentRequired: true,
            profile: null,
        };
    }

    if ('enrollmentRequired' in inner || 'enrolled' in inner) {
        const result = inner as Partial<DomainMeResult>;
        const profile = result.profile ?? null;
        return {
            enrolled: Boolean(result.enrolled ?? profile),
            enrollmentRequired: Boolean(result.enrollmentRequired ?? !profile),
            profile,
        };
    }

    const source = inner as Record<string, unknown>;
    const rawProfile = (source.farmerProfile ?? source.buyerProfile) as Record<string, unknown> | null;
    const profile = rawProfile
        ? {
              id: String(rawProfile.id ?? ''),
              authUserId: String(source.id ?? ''),
              name: String(source.name ?? ''),
              email: String(source.email ?? ''),
              phone: typeof rawProfile.phone === 'string' ? rawProfile.phone : null,
              role: source.farmerProfile ? 'FARMER' : 'CUSTOMER',
              status: 'ACTIVE',
              verificationStatus: rawProfile.verificationStatus as string | undefined,
          } as DomainUserProfile
        : null;
    if (profile?.id || String(source.role ?? '').toLowerCase() === 'admin') {
        return {
            enrolled: true,
            enrollmentRequired: false,
            profile,
        };
    }

    return {
        enrolled: false,
        enrollmentRequired: true,
        profile: null,
    };
}

export async function getDomainMe(signal?: AbortSignal): Promise<DomainMeResult> {
    try {
        const raw = await bffRequest<RawMeEnvelope>('/users/me', {
            method: 'GET',
            signal,
        });
        return normalizeMePayload(raw);
    } catch (error) {
        if (error instanceof BffError && error.status === 404) {
            return {
                enrolled: false,
                enrollmentRequired: true,
                profile: null,
            };
        }
        throw error;
    }
}

export async function enrollDomainUser(
    payload: EnrollDomainPayload,
): Promise<DomainUserProfile> {
    const response = await bffRequest<
        ApiResponse<DomainUserProfile> | DomainUserProfile
    >('/users/apply-role', {
        method: 'POST',
        body: JSON.stringify({
            wished_role: payload.role === 'FARMER' ? 'farmer' : 'buyer',
            phone: payload.phone,
        }),
    });

    if ('data' in response && response.data) {
        return response.data;
    }
    return response as DomainUserProfile;
}

export async function updateDomainProfile(
    payload: UpdateDomainProfilePayload,
): Promise<DomainUserProfile> {
    const response = await bffRequest<
        ApiResponse<DomainUserProfile> | DomainUserProfile
    >('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ name: payload.name, phone: payload.phone }),
    });

    if ('data' in response && response.data) {
        return response.data;
    }
    return response as DomainUserProfile;
}

export function savePendingEnrollment(enrollment: PendingEnrollment): void {
    if (typeof window === 'undefined') return;
    try {
        window.sessionStorage.setItem(
            PENDING_ENROLLMENT_KEY,
            JSON.stringify(enrollment),
        );
    } catch {
        // Ignore storage errors in restricted environments.
    }
}

export function readPendingEnrollment(): PendingEnrollment | null {
    if (typeof window === 'undefined') return null;
    try {
        const raw = window.sessionStorage.getItem(PENDING_ENROLLMENT_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<PendingEnrollment>;
        if (
            (parsed.role === 'FARMER' || parsed.role === 'CUSTOMER') &&
            typeof parsed.phone === 'string'
        ) {
            return { role: parsed.role, phone: parsed.phone };
        }
        return null;
    } catch {
        return null;
    }
}

export function clearPendingEnrollment(): void {
    if (typeof window === 'undefined') return;
    try {
        window.sessionStorage.removeItem(PENDING_ENROLLMENT_KEY);
    } catch {
        // Ignore storage errors.
    }
}
