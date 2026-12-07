'use client';

import { useState, type FormEvent } from 'react';
import { Button, Card } from '@heroui/react';
import { Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { authClient } from '@/lib/auth-client';
import { validatePasswordChangeInput } from '@/features/auth-users/schemas';

export function ChangePasswordCard({ isPreview = false }: { isPreview?: boolean }) {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [revokeOtherSessions, setRevokeOtherSessions] = useState(true);
    const [showPasswords, setShowPasswords] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrorMessage(null);

        if (isPreview) {
            toast.error('Sign in to change your account password.');
            return;
        }

        const validationError = validatePasswordChangeInput({
            currentPassword,
            newPassword,
            confirmPassword,
        });

        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        setIsSubmitting(true);
        try {
            const { error } = await authClient.changePassword({
                currentPassword,
                newPassword,
                revokeOtherSessions,
            });

            if (error) {
                const msg = error.message || 'Could not update password.';
                setErrorMessage(msg);
                toast.error(msg);
                return;
            }

            toast.success('Password updated successfully.');
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } catch (err) {
            const msg =
                err instanceof Error ? err.message : 'Unable to change password.';
            setErrorMessage(msg);
            toast.error(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card variant="default" className="border border-border bg-surface">
            <Card.Header className="px-6 pt-6 pb-2">
                <Card.Title className="text-lg font-semibold text-foreground flex items-center gap-2">
                    <KeyRound className="size-5 text-accent" />
                    Change Password
                </Card.Title>
                <Card.Description className="text-sm text-muted">
                    Update your Better Auth password and optionally sign out other devices
                </Card.Description>
            </Card.Header>
            <Card.Content className="px-6 py-4">
                <form onSubmit={handleSubmit} className="space-y-4">
                    {errorMessage ? (
                        <div
                            role="alert"
                            className="rounded border border-danger/30 bg-danger/10 p-3 text-xs text-danger"
                        >
                            {errorMessage}
                        </div>
                    ) : null}

                    <div>
                        <label
                            htmlFor="current-password"
                            className="block text-xs font-semibold text-muted mb-1.5"
                        >
                            Current Password
                        </label>
                        <div className="relative flex items-center">
                            <span className="pointer-events-none absolute left-3 text-muted">
                                <Lock className="size-4" aria-hidden="true" />
                            </span>
                            <input
                                id="current-password"
                                type={showPasswords ? 'text' : 'password'}
                                autoComplete="current-password"
                                required
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                placeholder="Enter current password"
                                className="w-full rounded border border-border bg-background py-2 pl-9 pr-10 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPasswords((prev) => !prev)}
                                aria-label={
                                    showPasswords ? 'Hide passwords' : 'Show passwords'
                                }
                                className="absolute right-3 text-muted hover:text-foreground"
                            >
                                {showPasswords ? (
                                    <EyeOff className="size-4" />
                                ) : (
                                    <Eye className="size-4" />
                                )}
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label
                                htmlFor="new-password"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                New Password
                            </label>
                            <input
                                id="new-password"
                                type={showPasswords ? 'text' : 'password'}
                                autoComplete="new-password"
                                required
                                minLength={8}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="Min. 8 characters"
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="confirm-password"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Confirm New Password
                            </label>
                            <input
                                id="confirm-password"
                                type={showPasswords ? 'text' : 'password'}
                                autoComplete="new-password"
                                required
                                minLength={8}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Repeat new password"
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                        </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-muted cursor-pointer">
                        <input
                            type="checkbox"
                            checked={revokeOtherSessions}
                            onChange={(e) =>
                                setRevokeOtherSessions(e.target.checked)
                            }
                            className="size-4 rounded border-border accent-accent"
                        />
                        <span>Revoke other active sessions after password change</span>
                    </label>

                    <div className="flex justify-end">
                        <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            isDisabled={isSubmitting || isPreview}
                            className="bg-accent text-accent-foreground hover:bg-accent-hover font-semibold"
                        >
                            {isSubmitting ? 'Updating…' : 'Update Password'}
                        </Button>
                    </div>
                </form>
            </Card.Content>
        </Card>
    );
}
