"use server";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { SYSTEM_ROLES, type SystemRole } from "@/lib/api/contracts";
import { getBffBearerToken } from "@/lib/server/bff-jwt";
import { getValidatedServerSession } from "@/lib/server/auth-session";

type ActionResult = { ok: true; message: string } | { ok: false; message: string };

function messageFor(error: unknown) {
    return error instanceof Error ? error.message : "The request could not be completed.";
}

function refreshUsers() {
    revalidatePath("/dashboard/admin/users");
}

/**
 * Better Auth's `admin()` plugin is the sole writer of `auth."user".role` and
 * `auth."user".banned`. These helpers always:
 *
 *   1. ask the backend whether the change is permitted (last-admin guard),
 *   2. apply the change through the Better Auth plugin,
 *   3. ask the backend to record the audit trail and domain side effects.
 *
 * The order matters: the guard must reject an unsafe change before the
 * plugin applies it, and the security state must be applied before the
 * domain bookkeeping so access is never left more permissive than intended.
 */

async function backendRequest<T>(
    path: string,
    init: { method: 'POST' | 'PATCH'; body?: unknown },
): Promise<T> {
    const rawBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, '');
    if (!rawBaseUrl) {
        throw new Error("The domain service is not configured.");
    }
    const baseUrl = rawBaseUrl.endsWith('/api/v1')
        ? rawBaseUrl
        : `${rawBaseUrl}/api/v1`;

    const requestHeaders = await headers();
    const session = await getValidatedServerSession(requestHeaders);
    if (!session) {
        throw new Error("Your session has expired. Sign in again to continue.");
    }

    const bearer = await getBffBearerToken(requestHeaders, {
        userId: session.user.id,
        email: session.user.email,
        emailVerified: session.user.emailVerified,
        name: session.user.name,
    });

    const response = await fetch(`${baseUrl}${path}`, {
        method: init.method,
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${bearer}`,
        },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        cache: 'no-store',
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
        const body = payload as {
            message?: string;
            error?: { message?: string } | string;
        } | null;
        const message =
            body?.message ??
            (typeof body?.error === 'string' ? body.error : body?.error?.message) ??
            "The request could not be completed.";
        throw new Error(message);
    }

    return payload as T;
}

function isSystemRole(value: unknown): value is SystemRole {
    return typeof value === 'string' && (SYSTEM_ROLES as readonly string[]).includes(value);
}

export async function setUserRoleAction(
    userId: string,
    role: SystemRole,
    reason?: string,
): Promise<ActionResult> {
    if (!isSystemRole(role)) {
        return { ok: false, message: `"${String(role)}" is not a valid account role.` };
    }

    try {
        // 1. Guard first — the plugin does not know about Farmora's
        //    last-administrator rule and would happily allow it.
        await backendRequest('/admin/users/' + encodeURIComponent(userId) + '/role/precheck', {
            method: 'POST',
            body: { role },
        });

        // 2. Apply through Better Auth's admin plugin (sole writer).
        await auth.api.setRole({ body: { userId, role }, headers: await headers() });

        // 3. Record the audit trail, notification and domain side effects.
        await backendRequest('/admin/users/' + encodeURIComponent(userId) + '/role', {
            method: 'POST',
            body: { role, reason },
        });

        refreshUsers();
        return { ok: true, message: `Account role updated to ${role}.` };
    } catch (error) {
        return { ok: false, message: messageFor(error) };
    }
}

export async function changeAccountStatusAction(
    userId: string,
    banned: boolean,
    reason?: string,
): Promise<ActionResult> {
    try {
        // 1. Guard first.
        await backendRequest('/admin/users/' + encodeURIComponent(userId) + '/ban/precheck', {
            method: 'POST',
            body: { banned },
        });

        // 2. Apply through Better Auth's admin plugin (sole writer).
        if (banned) {
            await auth.api.banUser({
                body: { userId, banReason: reason },
                headers: await headers(),
            });
        } else {
            await auth.api.unbanUser({ body: { userId }, headers: await headers() });
        }

        // 3. Record the audit trail, revoke sessions and pause farmer listings.
        await backendRequest('/admin/users/' + encodeURIComponent(userId) + '/ban', {
            method: 'POST',
            body: { banned, banReason: reason, reason },
        });

        refreshUsers();
        return {
            ok: true,
            message: banned
                ? "User has been suspended and signed out."
                : "User has been reinstated.",
        };
    } catch (error) {
        return { ok: false, message: messageFor(error) };
    }
}

export async function banUserAction(
    userId: string,
    reason?: string,
): Promise<ActionResult> {
    return changeAccountStatusAction(userId, true, reason);
}

export async function unbanUserAction(userId: string): Promise<ActionResult> {
    return changeAccountStatusAction(userId, false);
}

export async function deleteUserAction(userId: string): Promise<ActionResult> {
    try {
        await auth.api.removeUser({ body: { userId }, headers: await headers() });
        refreshUsers();
        return { ok: true, message: "User was permanently deleted." };
    } catch (error) {
        return { ok: false, message: messageFor(error) };
    }
}

export async function setUserPasswordAction(userId: string, newPassword: string): Promise<ActionResult> {
    if (newPassword.length < 8) {
        return { ok: false, message: "Password must be at least 8 characters." };
    }

    try {
        await auth.api.setUserPassword({ body: { userId, newPassword }, headers: await headers() });
        return { ok: true, message: "Password has been updated." };
    } catch (error) {
        return { ok: false, message: messageFor(error) };
    }
}

/**
 * Approves a role application.
 *
 * The account role is applied through Better Auth's admin plugin first (it
 * is the sole writer of `user.role`), then the backend records the profile
 * approval, the audit trail and the notification.
 */
export async function approveRoleRequestAction(
    type: 'farmer' | 'buyer',
    profileId: string,
    userId: string,
    role: SystemRole,
): Promise<ActionResult> {
    if (!isSystemRole(role)) {
        return { ok: false, message: `"${String(role)}" is not a valid account role.` };
    }

    try {
        // 1. Apply the role through Better Auth's admin plugin (sole writer).
        await auth.api.setRole({ body: { userId, role }, headers: await headers() });

        // 2. Let the backend approve the profile and record the audit trail.
        await backendRequest(
            '/admin/role-requests/' + type + '/' + encodeURIComponent(profileId),
            { method: 'PATCH', body: { action: 'APPROVE' } },
        );

        revalidatePath("/dashboard/admin/verification");
        return { ok: true, message: "Application approved." };
    } catch (error) {
        return { ok: false, message: messageFor(error) };
    }
}

/**
 * Rejects a role application. The account role is unchanged, so only the
 * backend domain service is involved.
 */
export async function rejectRoleRequestAction(
    type: 'farmer' | 'buyer',
    profileId: string,
    reason?: string,
): Promise<ActionResult> {
    try {
        await backendRequest(
            '/admin/role-requests/' + type + '/' + encodeURIComponent(profileId),
            { method: 'PATCH', body: { action: 'REJECT', rejectionReason: reason } },
        );

        revalidatePath("/dashboard/admin/verification");
        return { ok: true, message: "Application rejected." };
    } catch (error) {
        return { ok: false, message: messageFor(error) };
    }
}
