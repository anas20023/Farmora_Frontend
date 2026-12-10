'use client';

import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    axisProps,
    ChartCard,
    ChartEmptyState,
    ChartTooltip,
    formatAmount,
    formatAxisAmount,
    formatCount,
} from './chart-primitives';
import { useChartTheme } from './chart-theme';
import type { BreakdownDatum, TrendDatum } from './chart-data';

/**
 * Chart components built on Recharts.
 *
 * Every chart receives already-mapped data (see `chart-data.ts`) so the
 * rendering layer stays declarative and the data transformations stay
 * testable.
 */

/** Revenue / spend over time as a filled area trend. */
export function RevenueTrendChart({
    data,
    title,
    subtitle,
    series,
    money = true,
}: {
    data: TrendDatum[];
    title: string;
    subtitle?: string;
    /** Which series to plot. */
    series: Array<{ key: keyof TrendDatum; name: string; color?: string }>;
    money?: boolean;
}) {
    const theme = useChartTheme();

    if (data.length === 0) {
        return (
            <ChartCard title={title} subtitle={subtitle}>
                <ChartEmptyState />
            </ChartCard>
        );
    }

    return (
        <ChartCard title={title} subtitle={subtitle}>
            <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                        data={data}
                        margin={{ top: 4, right: 8, bottom: 0, left: 0 }}
                    >
                        <defs>
                            {series.map((s) => (
                                <linearGradient
                                    key={String(s.key)}
                                    id={`fill-${String(s.key)}`}
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor={
                                            s.color ?? theme.accent
                                        }
                                        stopOpacity={0.28}
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor={
                                            s.color ?? theme.accent
                                        }
                                        stopOpacity={0.02}
                                    />
                                </linearGradient>
                            ))}
                        </defs>
                        <CartesianGrid
                            stroke={theme.grid}
                            vertical={false}
                        />
                        <XAxis dataKey="label" {...axisProps(theme)} />
                        <YAxis
                            {...axisProps(theme)}
                            width={52}
                            tickFormatter={
                                money
                                    ? (value: number) =>
                                          `৳${formatAxisAmount(value)}`
                                    : formatCount
                            }
                        />
                        <Tooltip
                            cursor={{ stroke: theme.border }}
                            content={
                                <ChartTooltip
                                    formatter={(value) =>
                                        money
                                            ? formatAmount(value)
                                            : formatCount(value)
                                    }
                                />
                            }
                        />
                        {series.map((s, index) => (
                            <Area
                                key={String(s.key)}
                                type="monotone"
                                dataKey={String(s.key)}
                                name={s.name}
                                stroke={s.color ?? theme.series[index % theme.series.length]}
                                strokeWidth={2}
                                fill={`url(#fill-${String(s.key)})`}
                                dot={false}
                                activeDot={{ r: 4 }}
                            />
                        ))}
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </ChartCard>
    );
}

/** Order volume over time as a line. */
export function OrderVolumeChart({
    data,
    title,
    subtitle,
}: {
    data: TrendDatum[];
    title: string;
    subtitle?: string;
}) {
    const theme = useChartTheme();

    if (data.length === 0) {
        return (
            <ChartCard title={title} subtitle={subtitle}>
                <ChartEmptyState />
            </ChartCard>
        );
    }

    return (
        <ChartCard title={title} subtitle={subtitle}>
            <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                        data={data}
                        margin={{ top: 4, right: 8, bottom: 0, left: 0 }}
                    >
                        <CartesianGrid
                            stroke={theme.grid}
                            vertical={false}
                        />
                        <XAxis dataKey="label" {...axisProps(theme)} />
                        <YAxis {...axisProps(theme)} width={40} allowDecimals={false} />
                        <Tooltip
                            cursor={{ stroke: theme.border }}
                            content={
                                <ChartTooltip formatter={(value) => formatCount(value)} />
                            }
                        />
                        <Line
                            type="monotone"
                            dataKey="orderCount"
                            name="Orders"
                            stroke={theme.accent}
                            strokeWidth={2}
                            dot={false}
                            activeDot={{ r: 4 }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </ChartCard>
    );
}

/** A categorical breakdown as a donut. */
export function BreakdownPieChart({
    data,
    title,
    subtitle,
    emptyMessage,
}: {
    data: BreakdownDatum[];
    title: string;
    subtitle?: string;
    emptyMessage?: string;
}) {
    const theme = useChartTheme();

    if (data.length === 0) {
        return (
            <ChartCard title={title} subtitle={subtitle}>
                <ChartEmptyState message={emptyMessage} />
            </ChartCard>
        );
    }

    return (
        <ChartCard title={title} subtitle={subtitle}>
            <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={data}
                            dataKey="value"
                            nameKey="name"
                            innerRadius="55%"
                            outerRadius="80%"
                            paddingAngle={2}
                            stroke="none"
                        >
                            {data.map((entry, index) => (
                                <Cell
                                    key={entry.name}
                                    fill={theme.series[index % theme.series.length]}
                                />
                            ))}
                        </Pie>
                        <Tooltip
                            content={
                                <ChartTooltip
                                    formatter={(value) => formatCount(value)}
                                />
                            }
                        />
                        <Legend
                            verticalAlign="bottom"
                            height={36}
                            iconType="circle"
                            iconSize={8}
                            formatter={(value: string) => (
                                <span className="text-[11px] text-muted">
                                    {value}
                                </span>
                            )}
                        />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </ChartCard>
    );
}

/** A horizontal bar comparison — used for queues and top lists. */
export function BreakdownBarChart({
    data,
    title,
    subtitle,
    valueLabel = 'Count',
    moneyMinor = false,
    emptyMessage,
}: {
    data: Array<{ name: string; value: number }>;
    title: string;
    subtitle?: string;
    valueLabel?: string;
    /** When true the values are minor units (poisha) and render as money. */
    moneyMinor?: boolean;
    emptyMessage?: string;
}) {
    const theme = useChartTheme();

    if (data.length === 0) {
        return (
            <ChartCard title={title} subtitle={subtitle}>
                <ChartEmptyState message={emptyMessage} />
            </ChartCard>
        );
    }

    return (
        <ChartCard title={title} subtitle={subtitle}>
            <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                        data={data}
                        layout="vertical"
                        margin={{ top: 4, right: 16, bottom: 0, left: 8 }}
                    >
                        <CartesianGrid
                            stroke={theme.grid}
                            horizontal={false}
                        />
                        <XAxis
                            type="number"
                            {...axisProps(theme)}
                            tickFormatter={
                                moneyMinor
                                    ? (value: number) =>
                                          `৳${formatAxisAmount(value)}`
                                    : formatCount
                            }
                        />
                        <YAxis
                            type="category"
                            dataKey="name"
                            {...axisProps(theme)}
                            width={124}
                            tick={{ fill: theme.muted, fontSize: 11 }}
                        />
                        <Tooltip
                            cursor={{ fill: theme.grid }}
                            content={
                                <ChartTooltip
                                    formatter={(value) =>
                                        moneyMinor
                                            ? formatAmount(value)
                                            : formatCount(value)
                                    }
                                    labelFormatter={(label) => String(label)}
                                />
                            }
                        />
                        <Bar
                            dataKey="value"
                            name={valueLabel}
                            radius={[0, 4, 4, 0]}
                            maxBarSize={22}
                        >
                            {data.map((entry, index) => (
                                <Cell
                                    key={entry.name}
                                    fill={theme.series[index % theme.series.length]}
                                />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </ChartCard>
    );
}
