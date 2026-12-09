import type { ReactNode } from 'react';

export interface DataTableColumn<T> {
    key: string;
    header: string;
    align?: 'left' | 'right';
    render: (row: T) => ReactNode;
}

interface AccessibleDataTableProps<T> {
    caption: string;
    columns: ReadonlyArray<DataTableColumn<T>>;
    rows: ReadonlyArray<T>;
    getRowKey: (row: T, index: number) => string;
    emptyMessage?: string;
}

export function AccessibleDataTable<T>({
    caption,
    columns,
    rows,
    getRowKey,
    emptyMessage = 'No records available for the selected date range.',
}: AccessibleDataTableProps<T>) {
    if (rows.length === 0) {
        return (
            <p className="rounded border border-dashed border-border p-4 text-center text-xs text-muted">
                {emptyMessage}
            </p>
        );
    }

    return (
        <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-xs">
                <caption className="sr-only">{caption}</caption>
                <thead className="border-b border-border bg-surface-secondary/50 text-[11px] uppercase tracking-wider text-muted">
                    <tr>
                        {columns.map((col) => (
                            <th
                                key={col.key}
                                scope="col"
                                className={`px-3.5 py-2.5 font-semibold ${
                                    col.align === 'right' ? 'text-right' : ''
                                }`}
                            >
                                {col.header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-border/60 bg-surface">
                    {rows.map((row, idx) => (
                        <tr
                            key={getRowKey(row, idx)}
                            className="hover:bg-surface-secondary/30"
                        >
                            {columns.map((col) => (
                                <td
                                    key={col.key}
                                    className={`px-3.5 py-2.5 ${
                                        col.align === 'right' ? 'text-right' : ''
                                    }`}
                                >
                                    {col.render(row)}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
