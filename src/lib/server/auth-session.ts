import 'server-only';
import { auth } from '@/lib/auth';

export interface ValidatedSession {
    user: {
        id: string;
        email: string;
        emailVerified: boolean;
        name: string;
        role?: string | null;
        wished_role?: string | null;
        banned?: boolean | null;
    };
    sessionId: string;
}

export async function getValidatedServerSession(
    requestHeaders: Headers,
): Promise<ValidatedSession | null> {
    try {
        const result = await auth.api.getSession({
            headers: requestHeaders,
        });

        if (!result?.user || !result?.session) {
            return null;
        }

        const rawUser = result.user as {
            id: string;
            email: string;
            emailVerified?: boolean;
            name?: string;
            role?: string | null;
            wished_role?: string | null;
            banned?: boolean | null;
        };

        return {
            user: {
                id: String(rawUser.id),
                email: String(rawUser.email ?? ''),
                emailVerified: Boolean(rawUser.emailVerified),
                name: String(rawUser.name ?? ''),
                role: rawUser.role ?? null,
                wished_role: rawUser.wished_role ?? null,
                banned: rawUser.banned ?? null,
            },
            sessionId: String(result.session.id),
        };
    } catch {
        return null;
    }
}
