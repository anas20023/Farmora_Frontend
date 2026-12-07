import type { EnrollableRole } from './types';

export function validatePhoneNumber(phone: string): string | null {
    const trimmed = phone.trim();
    if (!trimmed) {
        return 'Phone number is required.';
    }
    const digitsOnly = trimmed.replace(/[\s\-()+]/g, '');
    if (digitsOnly.length < 8 || digitsOnly.length > 16 || !/^\d+$/.test(digitsOnly)) {
        return 'Enter a valid phone number (8 to 16 digits).';
    }
    return null;
}

export function validateRegistrationInput(input: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role: 'farmer' | 'buyer' | null;
    agreeTerms: boolean;
}): string | null {
    if (!input.role) {
        return 'Please select an account type (Farmer or Buyer).';
    }
    if (!input.name.trim()) {
        return 'Full name or organization is required.';
    }
    if (!input.email.trim()) {
        return 'Email address is required.';
    }
    const phoneError = validatePhoneNumber(input.phone);
    if (phoneError) {
        return phoneError;
    }
    if (!input.password || input.password.length < 8) {
        return 'Password must be at least 8 characters long.';
    }
    if (!input.agreeTerms) {
        return 'Please accept the terms of service to proceed.';
    }
    return null;
}

export function validatePasswordChangeInput(input: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}): string | null {
    if (!input.currentPassword) {
        return 'Current password is required.';
    }
    if (!input.newPassword || input.newPassword.length < 8) {
        return 'New password must be at least 8 characters long.';
    }
    if (input.newPassword === input.currentPassword) {
        return 'New password must be different from your current password.';
    }
    if (input.newPassword !== input.confirmPassword) {
        return 'New password and confirmation do not match.';
    }
    return null;
}

export function mapWishedRoleToDomainRole(
    wishedRole?: string | null,
): EnrollableRole | null {
    if (!wishedRole) return null;
    const normalized = wishedRole.trim().toLowerCase();
    if (normalized === 'farmer') return 'FARMER';
    if (normalized === 'buyer' || normalized === 'customer') return 'CUSTOMER';
    return null;
}
