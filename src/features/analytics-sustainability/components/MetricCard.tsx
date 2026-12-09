import type { ReactNode } from 'react';
import { Card } from '@heroui/react';

interface MetricCardProps {
    label: string;
    value: string | null;
    subtitle?: string;
    icon?: ReactNode;
    accentTone?: 'default' | 'accent' | 'success';
}

export function MetricCard({
    label,
    value,
    subtitle,
    icon,
    accentTone = 'default',
}: MetricCardProps) {
    const isMissing = value === null;
    const valueClass =
        isMissing
            ? 'text-muted text-xl'
            : accentTone === 'success'
              ? 'text-success text-2xl'
              : accentTone === 'accent'
                ? 'text-accent text-2xl'
                : 'text-foreground text-2xl';

    return (
        <Card variant="default" className="border border-border bg-surface">
            <Card.Content className="p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted">
                    <span>{label}</span>
                    {icon}
                </div>
                <p className={`font-display font-bold font-mono ${valueClass}`}>
                    {isMissing ? 'No data' : value}
                </p>
                {subtitle ? (
                    <p className="text-[11px] text-muted">{subtitle}</p>
                ) : null}
            </Card.Content>
        </Card>
    );
}
