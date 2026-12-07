'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Button, Card } from '@heroui/react';
import {
    AlertCircle,
    CheckCircle2,
    Mail,
    Phone,
    RefreshCw,
    ShieldCheck,
    ShoppingBag,
    Tractor,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authClient } from '@/lib/auth-client';
import { useBffQuery } from '@/hooks/useBffQuery';
import {
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import {
    clearPendingEnrollment,
    enrollDomainUser,
    getDomainMe,
    readPendingEnrollment,
    updateDomainProfile,
} from '@/features/auth-users/api';
import {
    mapWishedRoleToDomainRole,
    validatePhoneNumber,
} from '@/features/auth-users/schemas';
import type { EnrollableRole } from '@/features/auth-users/types';

interface DomainEnrollmentCardProps {
    userName: string;
    userEmail: string;
    emailVerified: boolean;
    wishedRole?: string | null;
    isPreview?: boolean;
}

export function DomainEnrollmentCard({
    userName,
    userEmail,
    emailVerified,
    wishedRole,
    isPreview = false,
}: DomainEnrollmentCardProps) {
    const [enrollRole, setEnrollRole] = useState<EnrollableRole>(
        mapWishedRoleToDomainRole(wishedRole) ?? 'CUSTOMER',
    );
    const [phone, setPhone] = useState('');
    const [editName, setEditName] = useState(userName);
    const [editPhone, setEditPhone] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isResendingVerification, setIsResendingVerification] = useState(false);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            const pending = readPendingEnrollment();
            if (pending) {
                setEnrollRole(pending.role);
                setPhone((prev) => prev || pending.phone);
            }
        }, 0);
        return () => window.clearTimeout(timeoutId);
    }, []);

    const fetchMe = useCallback((signal: AbortSignal) => getDomainMe(signal), []);
    const {
        data: me,
        isLoading,
        error,
        errorStatus,
        refetch,
    } = useBffQuery(fetchMe, { enabled: !isPreview });

    const handleResendVerification = async () => {
        if (isPreview || !userEmail) return;
        setIsResendingVerification(true);
        try {
            const { error: sendError } = await authClient.sendVerificationEmail({
                email: userEmail,
                callbackURL: '/profile',
            });
            if (sendError) {
                toast.error(sendError.message || 'Failed to send verification email.');
                return;
            }
            toast.success('Verification email sent. Please check your inbox.');
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to send verification email.',
            );
        } finally {
            setIsResendingVerification(false);
        }
    };

    const handleEnroll = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const phoneError = validatePhoneNumber(phone);
        if (phoneError) {
            toast.error(phoneError);
            return;
        }

        setIsSubmitting(true);
        try {
            await enrollDomainUser({
                role: enrollRole,
                phone: phone.trim(),
            });
            clearPendingEnrollment();
            toast.success('Domain account onboarding completed.');
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Could not complete domain enrollment.',
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!editName.trim()) {
            toast.error('Name cannot be empty.');
            return;
        }
        const phoneToSend = editPhone.trim();
        if (phoneToSend) {
            const phoneError = validatePhoneNumber(phoneToSend);
            if (phoneError) {
                toast.error(phoneError);
                return;
            }
        }

        setIsSubmitting(true);
        try {
            await updateDomainProfile({
                name: editName.trim(),
                phone: phoneToSend || undefined,
            });
            toast.success('Profile updated.');
            setIsEditing(false);
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error ? err.message : 'Unable to update profile.',
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-4">
            {/* Email Verification Banner (FR-05) */}
            {!emailVerified && !isPreview ? (
                <div
                    role="status"
                    className="rounded-lg border border-warning/30 bg-warning/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                    <div className="flex items-start gap-3">
                        <AlertCircle
                            className="size-5 shrink-0 text-warning mt-0.5"
                            aria-hidden="true"
                        />
                        <div>
                            <p className="text-sm font-semibold text-foreground">
                                Email verification required
                            </p>
                            <p className="text-xs text-muted mt-0.5">
                                Verify your email address to unlock protected dashboard operations and farmer verification.
                            </p>
                        </div>
                    </div>
                    <Button
                        size="sm"
                        variant="outline"
                        isDisabled={isResendingVerification}
                        onPress={handleResendVerification}
                        className="shrink-0 gap-1.5"
                    >
                        <Mail className="size-3.5" aria-hidden="true" />
                        <span>
                            {isResendingVerification
                                ? 'Sending…'
                                : 'Resend Verification'}
                        </span>
                    </Button>
                </div>
            ) : null}

            {isPreview ? null : isLoading ? (
                <LoadingSkeleton variant="list" count={1} label="Checking domain enrollment" />
            ) : error ? (
                <RetryableError
                    title="Domain profile unavailable"
                    message={
                        errorStatus === 503
                            ? `${error} Ensure BACKEND_API_URL and INTERNAL_JWT_SECRET are configured.`
                            : error
                    }
                    onRetry={refetch}
                />
            ) : me && !me.enrolled ? (
                <Card variant="default" className="border border-accent/40 bg-surface">
                    <Card.Header className="px-6 pt-6 pb-2">
                        <div className="flex items-center justify-between gap-2">
                            <Card.Title className="text-base font-semibold text-foreground flex items-center gap-2">
                                <ShieldCheck className="size-5 text-accent" />
                                Complete Account Onboarding
                            </Card.Title>
                            <StatusBadge status="PENDING" label="Enrollment Required" />
                        </div>
                        <Card.Description className="text-xs text-muted">
                            Confirm your initial trading role and phone number to activate your Farmora domain profile.
                        </Card.Description>
                    </Card.Header>
                    <Card.Content className="px-6 py-4">
                        <form onSubmit={handleEnroll} className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setEnrollRole('FARMER')}
                                    className={`flex items-center gap-2 rounded-md border p-3 text-left text-xs transition-colors cursor-pointer ${
                                        enrollRole === 'FARMER'
                                            ? 'border-accent bg-accent/10 text-foreground font-semibold'
                                            : 'border-border bg-background text-muted hover:text-foreground'
                                    }`}
                                >
                                    <Tractor className="size-4 text-accent shrink-0" />
                                    <span>Producer / Farmer</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setEnrollRole('CUSTOMER')}
                                    className={`flex items-center gap-2 rounded-md border p-3 text-left text-xs transition-colors cursor-pointer ${
                                        enrollRole === 'CUSTOMER'
                                            ? 'border-accent bg-accent/10 text-foreground font-semibold'
                                            : 'border-border bg-background text-muted hover:text-foreground'
                                    }`}
                                >
                                    <ShoppingBag className="size-4 text-accent shrink-0" />
                                    <span>Customer / Buyer</span>
                                </button>
                            </div>

                            <div>
                                <label
                                    htmlFor="enroll-phone"
                                    className="block text-xs font-semibold text-muted mb-1.5"
                                >
                                    Phone Number
                                </label>
                                <div className="relative flex items-center">
                                    <span className="pointer-events-none absolute left-3 text-muted">
                                        <Phone className="size-4" aria-hidden="true" />
                                    </span>
                                    <input
                                        id="enroll-phone"
                                        type="tel"
                                        required
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        placeholder="+880 1711-000000"
                                        className="w-full rounded border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onPress={refetch}
                                    className="gap-1.5"
                                >
                                    <RefreshCw className="size-3.5" />
                                    <span>Refresh</span>
                                </Button>
                                <Button
                                    type="submit"
                                    variant="primary"
                                    size="sm"
                                    isDisabled={isSubmitting}
                                    className="bg-accent text-accent-foreground hover:bg-accent-hover font-semibold"
                                >
                                    {isSubmitting ? 'Enrolling…' : 'Complete Onboarding'}
                                </Button>
                            </div>
                        </form>
                    </Card.Content>
                </Card>
            ) : me?.profile ? (
                <Card variant="default" className="border border-border bg-surface">
                    <Card.Header className="px-6 pt-5 pb-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <CheckCircle2 className="size-4 text-success" />
                                <Card.Title className="text-base font-semibold text-foreground">
                                    Domain Profile Synced
                                </Card.Title>
                            </div>
                            <div className="flex items-center gap-2">
                                <StatusBadge status={me.profile.status} />
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onPress={() => {
                                        setEditName(me.profile?.name || userName);
                                        setEditPhone(me.profile?.phone || '');
                                        setIsEditing((prev) => !prev);
                                    }}
                                >
                                    {isEditing ? 'Cancel' : 'Edit Contact'}
                                </Button>
                            </div>
                        </div>
                    </Card.Header>
                    <Card.Content className="px-6 py-4">
                        {isEditing ? (
                            <form onSubmit={handleSaveProfile} className="space-y-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label
                                            htmlFor="domain-edit-name"
                                            className="block text-xs font-semibold text-muted mb-1"
                                        >
                                            Display Name
                                        </label>
                                        <input
                                            id="domain-edit-name"
                                            type="text"
                                            required
                                            value={editName}
                                            onChange={(e) => setEditName(e.target.value)}
                                            className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="domain-edit-phone"
                                            className="block text-xs font-semibold text-muted mb-1"
                                        >
                                            Phone Number
                                        </label>
                                        <input
                                            id="domain-edit-phone"
                                            type="tel"
                                            value={editPhone}
                                            onChange={(e) => setEditPhone(e.target.value)}
                                            placeholder="+880 1XXX-XXXXXX"
                                            className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
                                        />
                                    </div>
                                </div>
                                <div className="flex justify-end">
                                    <Button
                                        type="submit"
                                        size="sm"
                                        variant="primary"
                                        isDisabled={isSubmitting}
                                        className="bg-accent text-accent-foreground hover:bg-accent-hover"
                                    >
                                        {isSubmitting ? 'Saving…' : 'Save Changes'}
                                    </Button>
                                </div>
                            </form>
                        ) : (
                            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                <div className="rounded border border-border/60 bg-surface-secondary/40 p-3">
                                    <dt className="text-muted">Domain Role</dt>
                                    <dd className="mt-1 font-semibold text-foreground">
                                        {me.profile.role}
                                    </dd>
                                </div>
                                <div className="rounded border border-border/60 bg-surface-secondary/40 p-3">
                                    <dt className="text-muted">Registered Phone</dt>
                                    <dd className="mt-1 font-semibold text-foreground">
                                        {me.profile.phone || 'Not provided'}
                                    </dd>
                                </div>
                                <div className="rounded border border-border/60 bg-surface-secondary/40 p-3">
                                    <dt className="text-muted">Account Verification</dt>
                                    <dd className="mt-1">
                                        {me.profile.verificationStatus ? (
                                            <StatusBadge status={me.profile.verificationStatus} />
                                        ) : (
                                            <span className="font-semibold text-foreground">
                                                Standard
                                            </span>
                                        )}
                                    </dd>
                                </div>
                            </dl>
                        )}
                    </Card.Content>
                </Card>
            ) : null}
        </div>
    );
}
