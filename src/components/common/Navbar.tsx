'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Avatar, Button, Menu, Popover, Skeleton } from '@heroui/react';
import {
    ArrowUpRight,
    ChevronDown,
    LayoutDashboard,
    LogIn,
    LogOut,
    Menu as MenuIcon,
    Moon,
    ShieldCheck,
    Sun,
    UserRound,
    X,
} from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import Image from 'next/image';
import RoleApplicationDialog from '@/components/role-application/RoleApplicationDialog';
import { useRoleApplicationStatus } from '@/components/role-application/RoleApplicationStatus';
import type { ApplicableRole } from '@/lib/api/role-applications';
import { NotificationBell } from '@/features/notifications/components/NotificationBell';
import { useLocale } from '@/lib/i18n';

const navigation = [
    { key: 'marketplace', href: '/marketplace' },
    { key: 'farms', href: '/farms' },
    { key: 'contact', href: '/contact' },
] as const;

const translations = {
    en: {
        marketplace: 'Browse Marketplace', farms: 'Verified Farms', contact: 'Contact',
        switchTo: 'বাংলা', switchLabel: 'Switch language to Bangla', account: 'Account',
        profile: 'Profile', dashboard: 'Dashboard', signIn: 'Sign In', logOut: 'Log out',
        openAccount: 'Open account menu', toggleMenu: 'Toggle navigation menu',
        verificationPending: 'Verification pending', updateVerification: 'Update verification',
        becomeVerified: 'Become a Verified', applyForRole: 'Apply for Role', farmer: 'Farmer', buyer: 'Buyer',
    },
    bn: {
        marketplace: 'মার্কেটপ্লেস দেখুন', farms: 'যাচাইকৃত খামার', contact: 'যোগাযোগ',
        switchTo: 'English', switchLabel: 'ইংরেজিতে পরিবর্তন করুন', account: 'অ্যাকাউন্ট',
        profile: 'প্রোফাইল', dashboard: 'ড্যাশবোর্ড', signIn: 'সাইন ইন', logOut: 'লগ আউট',
        openAccount: 'অ্যাকাউন্ট মেনু খুলুন', toggleMenu: 'নেভিগেশন মেনু খুলুন বা বন্ধ করুন',
        verificationPending: 'যাচাই প্রক্রিয়া চলছে', updateVerification: 'যাচাই তথ্য আপডেট করুন',
        becomeVerified: 'যাচাইকৃত হোন', applyForRole: 'ভূমিকার জন্য আবেদন করুন', farmer: 'কৃষক', buyer: 'ক্রেতা',
    },
} as const;

function initials(name?: string | null) {
    return (name || 'Farmora User')
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}

function asApplicableRole(role?: string | null): ApplicableRole | null {
    return role === 'farmer' || role === 'buyer' ? role : null;
}

export default function Navbar() {
    const router = useRouter();
    const { locale, toggleLocale } = useLocale();
    const copy = translations[locale];
    const { data: session, isPending: sessionPending } = authClient.useSession();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isDark, setIsDark] = useState(false);
    const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false);

    useEffect(() => {
        const storedTheme = window.localStorage.getItem('farmora-theme');
        const shouldUseDark = storedTheme
            ? storedTheme === 'dark'
            : window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.classList.toggle('dark', shouldUseDark);
        document.documentElement.dataset.theme = shouldUseDark
            ? 'dark'
            : 'light';
        const animationFrame = window.requestAnimationFrame(() =>
            setIsDark(shouldUseDark),
        );

        return () => window.cancelAnimationFrame(animationFrame);
    }, []);

    const toggleTheme = () => {
        const nextIsDark = !isDark;
        setIsDark(nextIsDark);
        document.documentElement.classList.toggle('dark', nextIsDark);
        document.documentElement.dataset.theme = nextIsDark ? 'dark' : 'light';
        window.localStorage.setItem(
            'farmora-theme',
            nextIsDark ? 'dark' : 'light',
        );
    };

    const closeMobileMenu = () => setIsMobileMenuOpen(false);
    const user = session?.user;
    const currentRole = String(user?.role ?? 'user');
    const isUserRole = Boolean(user && currentRole === 'user');
    const wishedRole = asApplicableRole(user?.wished_role);
    const {
        application,
        refresh: refreshApplication,
        setApplication,
    } = useRoleApplicationStatus(isUserRole);
    const applicationStatus = application?.applicationStatus?.toUpperCase();
    const effectiveRole = wishedRole || asApplicableRole(application?.wishedRole);
    const isPending = applicationStatus === 'PENDING';
    const isRejected = applicationStatus === 'REJECTED';

    const verificationLabel = isPending
        ? copy.verificationPending
        : isRejected
          ? copy.updateVerification
          : effectiveRole
            ? `${copy.becomeVerified} ${copy[effectiveRole]}`
            : copy.applyForRole;

    const openRoleApplication = () => {
        if (isPending) {
            router.push('/profile');
            return;
        }
        setIsRoleDialogOpen(true);
    };

    return (
        <header
            data-ui="true"
            className="sticky top-0 z-50 w-full bg-background border-b border-border">
            <nav
                aria-label="Main navigation"
                className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                <Link
                    href="/"
                    className="flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-85"
                    onClick={closeMobileMenu}>
                    <Image
                        src="/Logo.png"
                        alt="Farmora"
                        width={35}
                        height={35}
                    />
                    <span className="hidden min-[440px]:inline font-display text-2xl font-bold tracking-tight">
                        Farmora
                    </span>
                </Link>

                <div className="hidden items-center gap-5 xl:flex">
                    {navigation.map((item) => (
                        <Link
                            key={item.key}
                            href={item.href}
                            className="text-sm font-medium text-muted transition-colors hover:text-foreground">
                            {copy[item.key]}
                        </Link>
                    ))}
                    {isUserRole && (
                        <button
                            type="button"
                            onClick={openRoleApplication}
                            className="inline-flex items-center gap-2 rounded bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 cursor-pointer">
                            <span>{verificationLabel}</span>
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-0 sm:gap-3">
                    <button
                        type="button"
                        aria-label={copy.switchLabel}
                        className="min-h-11 rounded px-2 py-1 text-sm font-semibold text-muted transition-colors hover:bg-surface-secondary hover:text-foreground"
                        onClick={toggleLocale}>
                        {copy.switchTo}
                    </button>
                    <button
                        type="button"
                        aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
                        className="flex size-9 items-center justify-center rounded text-muted transition-colors hover:bg-surface-secondary hover:text-foreground"
                        onClick={toggleTheme}>
                        {isDark ? (
                            <Sun className="size-4" />
                        ) : (
                            <Moon className="size-4" />
                        )}
                    </button>

                    {user && <NotificationBell />}

                    {sessionPending ? (
                        <Skeleton className="h-9 w-16 rounded sm:w-24" aria-label="Loading account" />
                    ) : user ? (
                        <Popover>
                            <Popover.Trigger>
                                <button
                                    type="button"
                                    aria-label={copy.openAccount}
                                    className="flex items-center gap-2 rounded px-2 py-1 text-sm font-medium text-foreground transition-colors hover:bg-surface-secondary">
                                    <Avatar size="sm">
                                        {user.image ? (
                                            <Avatar.Image
                                                alt={user.name || 'Profile'}
                                                src={user.image}
                                            />
                                        ) : null}
                                        <Avatar.Fallback>
                                            {initials(user.name)}
                                        </Avatar.Fallback>
                                    </Avatar>
                                    <span className="hidden max-w-28 truncate sm:inline">
                                        {user.name || copy.account}
                                    </span>
                                    <ChevronDown
                                        aria-hidden="true"
                                        className="size-3.5 text-muted"
                                    />
                                </button>
                            </Popover.Trigger>
                            <Popover.Content
                                placement="bottom end"
                                className="mt-2 w-56 rounded bg-surface p-1 text-surface-foreground border border-border">
                                <Popover.Dialog className="outline-none">
                                    <div className="px-3 py-2">
                                        <p className="truncate text-sm font-medium text-foreground">
                                            {user.name || 'Farmora User'}
                                        </p>
                                        <p className="truncate text-xs text-muted">
                                            {user.email}
                                        </p>
                                    </div>
                                    <Menu
                                        aria-label="Account options"
                                        className="p-1">
                                        <Menu.Item
                                            id="profile"
                                            href="/profile"
                                            textValue={copy.profile}>
                                            <UserRound className="size-4" />
                                            {copy.profile}
                                        </Menu.Item>
                                        {isUserRole && (
                                            <Menu.Item
                                                id="apply-role"
                                                textValue={copy.applyForRole}
                                                onAction={openRoleApplication}>
                                                <ShieldCheck className="size-4 text-accent" />
                                                {verificationLabel}
                                            </Menu.Item>
                                        )}
                                        {session.user.role !== 'user' && (
                                            <Menu.Item
                                                id="dashboard"
                                                href={`/dashboard/${session.user.role}`}
                                                textValue={copy.dashboard}>
                                                <LayoutDashboard className="size-4" />
                                                {copy.dashboard}
                                            </Menu.Item>
                                        )}
                                        <Menu.Item
                                            id="logout"
                                            textValue={copy.logOut}
                                            onAction={() =>
                                                authClient.signOut()
                                            }>
                                            <LogOut className="size-4" />
                                            {copy.logOut}
                                        </Menu.Item>
                                    </Menu>
                                </Popover.Dialog>
                            </Popover.Content>
                        </Popover>
                    ) : (
                        <Button
                            size="sm"
                            className="rounded bg-accent px-2 sm:px-4 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90"
                            onPress={() => router.push('/login')}>
                            <LogIn aria-hidden="true" className="size-4" />
                            <span>{copy.signIn}</span>
                        </Button>
                    )}

                    <button
                        type="button"
                        className="flex size-9 items-center justify-center rounded text-muted xl:hidden hover:text-foreground"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        aria-expanded={isMobileMenuOpen}
                        aria-label={copy.toggleMenu}>
                        {isMobileMenuOpen ? (
                            <X className="size-5" />
                        ) : (
                            <MenuIcon className="size-5" />
                        )}
                    </button>
                </div>
            </nav>

            {isMobileMenuOpen && (
                <div
                    data-ui="true"
                    className="max-h-[calc(100dvh-4rem)] overflow-y-auto bg-surface px-4 py-5 xl:hidden border-b border-border">
                    <div className="flex flex-col gap-3">
                        {navigation.map((item) => (
                            <Link
                                key={item.key}
                                href={item.href}
                                className="text-base font-medium text-foreground hover:text-accent"
                                onClick={closeMobileMenu}>
                                {copy[item.key]}
                            </Link>
                        ))}

                        {isUserRole && (
                            <button
                                type="button"
                                onClick={() => {
                                    closeMobileMenu();
                                    openRoleApplication();
                                }}
                                className="inline-flex w-full items-center justify-between rounded bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 cursor-pointer">
                                <span>{verificationLabel}</span>
                                <ArrowUpRight className="size-4" />
                            </button>
                        )}
                        {user && (
                            <Link
                                href="/profile"
                                className="text-base font-medium text-foreground hover:text-accent"
                                onClick={closeMobileMenu}>
                                {copy.profile}
                            </Link>
                        )}
                        {!sessionPending && !user && (
                            <Button
                                size="sm"
                                className="mt-2 w-full rounded bg-accent text-accent-foreground"
                                onPress={() => {
                                    closeMobileMenu();
                                    router.push('/login');
                                }}>
                                {copy.signIn}
                            </Button>
                        )}
                    </div>
                </div>
            )}
            {isUserRole && (
                <RoleApplicationDialog
                    isOpen={isRoleDialogOpen}
                    role={effectiveRole}
                    canSelectRole={!wishedRole}
                    onClose={() => setIsRoleDialogOpen(false)}
                    onSubmitted={(nextApplication) => {
                        setApplication(nextApplication);
                        void refreshApplication();
                    }}
                />
            )}
        </header>
    );
}
