'use client';

import { useCallback, useState } from 'react';
import { Button } from '@heroui/react';
import { ShieldAlert, UserCheck, UserCog, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import type { DomainRole } from '@/lib/api/contracts';
import {
    getAdminDomainUsers,
    updateAdminUserRole,
    updateAdminUserStatus,
} from '@/features/administration/api';
import type {
    AdminAccountStatus,
    AdminDomainUser,
} from '@/features/administration/types';
import { ReasonConfirmModal } from './ReasonConfirmModal';

export function DomainUsersClient() {
    const [roleFilter, setRoleFilter] = useState<DomainRole | 'ALL'>('ALL');
    const [statusFilter, setStatusFilter] = useState<
        AdminAccountStatus | 'ALL'
    >('ALL');
    const [page, setPage] = useState(1);

    const [statusAction, setStatusAction] = useState<{
        user: AdminDomainUser;
        nextStatus: AdminAccountStatus;
    } | null>(null);
    const [roleAction, setRoleAction] = useState<{
        user: AdminDomainUser;
        nextRole: DomainRole;
    } | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetcher = useCallback(
        (signal: AbortSignal) =>
            getAdminDomainUsers(
                {
                    page,
                    limit: 20,
                    role: roleFilter,
                    status: statusFilter,
                },
                signal,
            ),
        [page, roleFilter, statusFilter],
    );

    const { data, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);
    const users = data?.data ?? [];
    const total = data?.meta.total ?? 0;

    const handleConfirmStatus = async (reason: string) => {
        if (!statusAction) return;
        setIsSubmitting(true);
        try {
            await updateAdminUserStatus(statusAction.user.id, {
                status: statusAction.nextStatus,
                reason,
            });
            toast.success(
                `Account ${statusAction.user.name} marked ${statusAction.nextStatus}.`,
            );
            setStatusAction(null);
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Could not update user status.',
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleConfirmRole = async (reason: string) => {
        if (!roleAction) return;
        setIsSubmitting(true);
        try {
            await updateAdminUserRole(roleAction.user.id, {
                role: roleAction.nextRole,
                reason,
            });
            toast.success(
                `Updated ${roleAction.user.name} role to ${roleAction.nextRole}.`,
            );
            setRoleAction(null);
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Could not change user role.',
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
                        <UserCog className="size-5 text-accent" />
                        <span>Domain Accounts & Roles (Express API)</span>
                    </h2>
                    <p className="text-xs text-muted">
                        Suspend or reactivate domain users and perform authorized role updates with audit reasons.
                    </p>
                </div>
                <span className="text-xs font-medium text-muted">
                    {total} domain user(s)
                </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-3 text-xs">
                <div className="flex items-center gap-2">
                    <label
                        htmlFor="domain-user-role-filter"
                        className="font-semibold text-muted"
                    >
                        Role:
                    </label>
                    <select
                        id="domain-user-role-filter"
                        value={roleFilter}
                        onChange={(e) => {
                            setRoleFilter(e.target.value as DomainRole | 'ALL');
                            setPage(1);
                        }}
                        className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                    >
                        <option value="ALL">All Roles</option>
                        <option value="FARMER">FARMER</option>
                        <option value="CUSTOMER">CUSTOMER</option>
                        <option value="ADMIN">ADMIN</option>
                    </select>
                </div>

                <div className="flex items-center gap-2">
                    <label
                        htmlFor="domain-user-status-filter"
                        className="font-semibold text-muted"
                    >
                        Status:
                    </label>
                    <select
                        id="domain-user-status-filter"
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(
                                e.target.value as AdminAccountStatus | 'ALL',
                            );
                            setPage(1);
                        }}
                        className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                    >
                        <option value="ALL">All Statuses</option>
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="SUSPENDED">SUSPENDED</option>
                    </select>
                </div>
            </div>

            {isLoading ? (
                <LoadingSkeleton
                    variant="table"
                    count={3}
                    label="Loading domain users"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Admin domain access restricted"
                    description="Only authorized administrators can manage domain accounts."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error ? (
                <RetryableError
                    title="Domain users unavailable"
                    message={error}
                    onRetry={refetch}
                />
            ) : users.length === 0 ? (
                <EmptyState
                    title="No domain users found"
                    description="No enrolled domain accounts match the selected filters."
                    icon={<Users className="size-6 text-accent" />}
                />
            ) : (
                <div className="overflow-x-auto rounded-lg border border-border bg-surface">
                    <table className="w-full text-left text-xs">
                        <thead className="border-b border-border bg-surface-secondary/60 text-muted uppercase text-[11px]">
                            <tr>
                                <th className="px-4 py-3 font-semibold">User</th>
                                <th className="px-4 py-3 font-semibold">Role</th>
                                <th className="px-4 py-3 font-semibold">Status</th>
                                <th className="px-4 py-3 font-semibold text-right">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/70">
                            {users.map((user) => (
                                <tr key={user.id} className="hover:bg-surface-secondary/30">
                                    <td className="px-4 py-3">
                                        <p className="font-semibold text-foreground">
                                            {user.name}
                                        </p>
                                        <p className="text-muted">{user.email}</p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <select
                                            aria-label={`Change role for ${user.name}`}
                                            value={user.role}
                                            onChange={(e) =>
                                                setRoleAction({
                                                    user,
                                                    nextRole: e.target
                                                        .value as DomainRole,
                                                })
                                            }
                                            className="rounded border border-border bg-background px-2 py-1 text-xs font-semibold text-foreground"
                                        >
                                            <option value="FARMER">FARMER</option>
                                            <option value="CUSTOMER">CUSTOMER</option>
                                            <option value="ADMIN">ADMIN</option>
                                        </select>
                                    </td>
                                    <td className="px-4 py-3">
                                        <StatusBadge status={user.status} />
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        {user.status === 'ACTIVE' ? (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onPress={() =>
                                                    setStatusAction({
                                                        user,
                                                        nextStatus: 'SUSPENDED',
                                                    })
                                                }
                                                className="text-danger border-danger/30 hover:bg-danger/10 gap-1"
                                            >
                                                <ShieldAlert className="size-3.5" />
                                                <span>Suspend</span>
                                            </Button>
                                        ) : (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onPress={() =>
                                                    setStatusAction({
                                                        user,
                                                        nextStatus: 'ACTIVE',
                                                    })
                                                }
                                                className="text-success border-success/40 hover:bg-success/10 gap-1"
                                            >
                                                <UserCheck className="size-3.5" />
                                                <span>Activate</span>
                                            </Button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <ReasonConfirmModal
                isOpen={Boolean(statusAction)}
                title={
                    statusAction?.nextStatus === 'SUSPENDED'
                        ? `Suspend ${statusAction.user.name}`
                        : `Activate ${statusAction?.user.name}`
                }
                description={
                    statusAction?.nextStatus === 'SUSPENDED'
                        ? 'Suspending immediately denies domain API access and hides active listings.'
                        : 'Restores active domain access for this account.'
                }
                confirmLabel={
                    statusAction?.nextStatus === 'SUSPENDED'
                        ? 'Confirm Suspension'
                        : 'Activate Account'
                }
                tone={
                    statusAction?.nextStatus === 'SUSPENDED' ? 'danger' : 'accent'
                }
                isSubmitting={isSubmitting}
                onClose={() => setStatusAction(null)}
                onConfirm={handleConfirmStatus}
            />

            <ReasonConfirmModal
                isOpen={Boolean(roleAction)}
                title={`Change Role for ${roleAction?.user.name ?? ''}`}
                description={`Reassign domain role to ${roleAction?.nextRole ?? ''}. Elevated admin authorization is verified server-side.`}
                confirmLabel="Update Role"
                tone="warning"
                isSubmitting={isSubmitting}
                onClose={() => setRoleAction(null)}
                onConfirm={handleConfirmRole}
            />
        </section>
    );
}
