'use client';

import { useState } from 'react';
import { Card } from '@heroui/react';
import { BarChart3, Table2 } from 'lucide-react';
import { AccessibleDataTable } from './AccessibleDataTable';

export interface BarChartDatum {
    key: string;
    label: string;
    numericValue: number;
    formattedValue: string;
    secondaryLabel?: string;
}

interface BarChartCardProps {
    title: string;
    description: string;
    valueColumnHeader: string;
    labelColumnHeader?: string;
    data: ReadonlyArray<BarChartDatum>;
    emptyMessage?: string;
}

export function BarChartCard({
    title,
    description,
    valueColumnHeader,
    labelColumnHeader = 'Category / Period',
    data,
    emptyMessage = 'No data recorded for this date range.',
}: BarChartCardProps) {
    const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
    const maxVal = data.reduce(
        (acc, d) => (d.numericValue > acc ? d.numericValue : acc),
        0,
    );

    return (
        <Card variant="default" className="border border-border bg-surface">
            <Card.Header className="px-5 pt-4 pb-2 border-b border-border/60 flex flex-wrap items-start justify-between gap-2">
                <div>
                    <Card.Title className="font-display text-base font-bold text-foreground">
                        {title}
                    </Card.Title>
                    <Card.Description className="text-xs text-muted">
                        {description}
                    </Card.Description>
                </div>

                {data.length > 0 ? (
                    <div
                        role="group"
                        aria-label={`${title} display format`}
                        className="inline-flex rounded border border-border bg-background p-0.5 text-[11px]"
                    >
                        <button
                            type="button"
                            onClick={() => setViewMode('chart')}
                            className={`inline-flex items-center gap-1 rounded px-2 py-1 font-semibold transition-colors ${
                                viewMode === 'chart'
                                    ? 'bg-accent text-accent-foreground'
                                    : 'text-muted hover:text-foreground'
                            }`}
                        >
                            <BarChart3 className="size-3" />
                            <span>Chart</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('table')}
                            className={`inline-flex items-center gap-1 rounded px-2 py-1 font-semibold transition-colors ${
                                viewMode === 'table'
                                    ? 'bg-accent text-accent-foreground'
                                    : 'text-muted hover:text-foreground'
                            }`}
                        >
                            <Table2 className="size-3" />
                            <span>Table</span>
                        </button>
                    </div>
                ) : null}
            </Card.Header>

            <Card.Content className="p-5">
                {data.length === 0 ? (
                    <p className="rounded border border-dashed border-border p-6 text-center text-xs text-muted">
                        {emptyMessage}
                    </p>
                ) : viewMode === 'table' ? (
                    <AccessibleDataTable
                        caption={title}
                        rows={data}
                        getRowKey={(row) => row.key}
                        columns={[
                            {
                                key: 'label',
                                header: labelColumnHeader,
                                render: (row) => (
                                    <div>
                                        <span className="font-semibold text-foreground">
                                            {row.label}
                                        </span>
                                        {row.secondaryLabel ? (
                                            <span className="block text-[11px] text-muted">
                                                {row.secondaryLabel}
                                            </span>
                                        ) : null}
                                    </div>
                                ),
                            },
                            {
                                key: 'value',
                                header: valueColumnHeader,
                                align: 'right',
                                render: (row) => (
                                    <span className="font-mono font-semibold text-foreground">
                                        {row.formattedValue}
                                    </span>
                                ),
                            },
                        ]}
                    />
                ) : (
                    <div className="space-y-3" role="list" aria-label={title}>
                        {data.map((item) => {
                            const widthPct =
                                maxVal > 0
                                    ? Math.max(
                                          3,
                                          Math.round(
                                              (item.numericValue / maxVal) * 100,
                                          ),
                                      )
                                    : 0;
                            return (
                                <div
                                    key={item.key}
                                    role="listitem"
                                    className="space-y-1 text-xs"
                                >
                                    <div className="flex items-baseline justify-between gap-2">
                                        <div className="truncate font-medium text-foreground">
                                            {item.label}
                                            {item.secondaryLabel ? (
                                                <span className="ml-1.5 text-[11px] text-muted">
                                                    ({item.secondaryLabel})
                                                </span>
                                            ) : null}
                                        </div>
                                        <span className="font-mono font-bold text-foreground shrink-0">
                                            {item.formattedValue}
                                        </span>
                                    </div>
                                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-secondary">
                                        <div
                                            className="h-full rounded-full bg-accent transition-all duration-300"
                                            style={{ width: `${widthPct}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </Card.Content>
        </Card>
    );
}
