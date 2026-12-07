export function validateAdminActionReason(
    reason: string,
    required = true,
): string | null {
    const trimmed = reason.trim();
    if (required && !trimmed) {
        return 'A clear audit reason is required for this administrative action.';
    }
    if (trimmed && trimmed.length < 5) {
        return 'Audit reason must be at least 5 characters.';
    }
    if (trimmed.length > 500) {
        return 'Audit reason must be 500 characters or fewer.';
    }
    return null;
}

export function validateDisputeResolutionInput(input: {
    decision: string;
    reason: string;
}): string | null {
    if (!input.decision.trim()) {
        return 'Please select or enter a dispute resolution decision.';
    }
    return validateAdminActionReason(input.reason, true);
}
