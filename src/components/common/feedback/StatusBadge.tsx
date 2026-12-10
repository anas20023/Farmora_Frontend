'use client';

import { Chip } from '@heroui/react';
import {
    AlertCircle,
    CheckCircle2,
    Clock3,
    EyeOff,
    PackageCheck,
    ShieldAlert,
    Truck,
    XCircle,
} from 'lucide-react';
import type { ComponentType } from 'react';

export type StatusTone = 'success' | 'warning' | 'danger' | 'accent' | 'default';

interface StatusAppearance {
    label: string;
    tone: StatusTone;
    Icon: ComponentType<{ className?: string }>;
}

const STATUS_MAP: Record<string, StatusAppearance> = {
    // Verification & moderation
    APPROVED: { label: 'Approved', tone: 'success', Icon: CheckCircle2 },
    PENDING: { label: 'Pending', tone: 'warning', Icon: Clock3 },
    PENDING_REVIEW: { label: 'Pending Review', tone: 'warning', Icon: Clock3 },
    REJECTED: { label: 'Rejected', tone: 'danger', Icon: XCircle },
    SUSPENDED: { label: 'Suspended', tone: 'danger', Icon: ShieldAlert },
    REMOVED: { label: 'Removed', tone: 'danger', Icon: XCircle },
    PUBLISHED: { label: 'Published', tone: 'success', Icon: CheckCircle2 },
    HIDDEN: { label: 'Hidden', tone: 'default', Icon: EyeOff },
    DRAFT: { label: 'Draft', tone: 'default', Icon: AlertCircle },

    // Disputes
    OPEN: { label: 'Open', tone: 'warning', Icon: AlertCircle },
    IN_REVIEW: { label: 'In Review', tone: 'accent', Icon: Clock3 },
    RESOLVED: { label: 'Resolved', tone: 'success', Icon: CheckCircle2 },

    // Listing availability
    AVAILABLE: { label: 'Available', tone: 'success', Icon: CheckCircle2 },
    OUT_OF_STOCK: { label: 'Out of Stock', tone: 'warning', Icon: AlertCircle },
    UNAVAILABLE: { label: 'Unavailable', tone: 'default', Icon: XCircle },

    // Orders & delivery
    PLACED: { label: 'Placed', tone: 'default', Icon: Clock3 },
    CONFIRMED: { label: 'Confirmed', tone: 'accent', Icon: CheckCircle2 },
    PROCESSING: { label: 'Processing', tone: 'accent', Icon: Clock3 },
    HARVESTED: { label: 'Harvested', tone: 'success', Icon: PackageCheck },
    OUT_FOR_DELIVERY: { label: 'Out for Delivery', tone: 'warning', Icon: Truck },
    DELIVERED: { label: 'Delivered', tone: 'success', Icon: CheckCircle2 },
    CANCELLED: { label: 'Cancelled', tone: 'danger', Icon: XCircle },
    REFUNDED: { label: 'Refunded', tone: 'warning', Icon: AlertCircle },
    DISPATCHED: { label: 'Dispatched', tone: 'warning', Icon: Truck },

    // Payments (backend PaymentStatus enum)
    PAID: { label: 'Paid', tone: 'success', Icon: CheckCircle2 },
    FAILED: { label: 'Failed', tone: 'danger', Icon: XCircle },
    PARTIALLY_REFUNDED: { label: 'Partially Refunded', tone: 'warning', Icon: AlertCircle },

    // Account status
    ACTIVE: { label: 'Active', tone: 'success', Icon: CheckCircle2 },
    ASSIGNED: { label: 'Assigned', tone: 'accent', Icon: Truck },
};

function formatFallbackLabel(status: string): string {
    return status
        .toLowerCase()
        .split('_')
        .map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1)}` : ''))
        .join(' ');
}

export interface StatusBadgeProps {
    status?: string | null;
    label?: string;
    tone?: StatusTone;
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

export function StatusBadge({
    status,
    label,
    tone,
    size = 'sm',
    className,
}: StatusBadgeProps) {
    const normalized = String(status ?? 'UNKNOWN').toUpperCase();
    const mapped = STATUS_MAP[normalized];
    const resolvedTone = tone ?? mapped?.tone ?? 'default';
    const resolvedLabel = label ?? mapped?.label ?? formatFallbackLabel(normalized);
    const Icon = mapped?.Icon ?? AlertCircle;

    return (
        <Chip color={resolvedTone} variant="soft" size={size} className={className}>
            <Chip.Label className="inline-flex items-center gap-1.5 font-medium">
                <Icon className="size-3 shrink-0" aria-hidden="true" />
                <span>{resolvedLabel}</span>
            </Chip.Label>
        </Chip>
    );
}
