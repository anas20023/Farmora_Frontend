'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { Card } from '@heroui/react';
import { ArrowRight, BadgePercent, Banknote, RotateCcw } from 'lucide-react';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { formatBdtMinor } from '@/lib/api/contracts';
import { getOrders } from '@/features/orders-fulfillment';
import { getOrderPayment } from '@/features/payments-commission/api';
import { formatBpsPercent } from '@/features/payments-commission/schemas';
import type { FarmerOrderRevenueRow } from '@/features/payments-commission/types';

export function FarmerRevenueClient() {
    const fetcher = useCallback(async (signal: AbortSignal) => {
        const ordersPage = await getOrders({ limit: 50 }, signal);
        const rows = await Promise.all(
            ordersPage.data.map(async (order): Promise<FarmerOrderRevenueRow> => {
                try {
                    const payment = await getOrderPayment(order.id, signal);
                    return {
                        orderId: order.id,
                        orderStatus: order.status,
                        createdAt: order.createdAt,
                        customerName: order.customerName,
                        payment,
                    };
                } catch (err) {
                    return {
                        orderId: order.id,
                        orderStatus: order.status,
                        createdAt: order.createdAt,
                        customerName: order.customerName,
                        payment: null,
                        paymentLoadError:
                            err instanceof Error
                                ? err.message
                                : 'Unavailable',
                    };
                }
            }),
        );
        return rows;
    }, []);

    const { data: rows, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);

    const list = rows ?? [];

    const activePayments = list
        .map((r) => r.payment)
        .filter((p): p is NonNullable<typeof p> => Boolean(p));

    const nonRefunded = activePayments.filter((p) => p.status === 'SUCCESSFUL');
    const totalGrossMinor = nonRefunded.reduce(
        (acc, p) => acc + p.productSubtotal.amountMinor,
        0,
    );
    const totalCommissionMinor = nonRefunded.reduce(
        (acc, p) => acc + p.commissionAmount.amountMinor,
        0,
    );
    const totalFarmerMinor = nonRefunded.reduce(
        (acc, p) => acc + p.farmerAmount.amountMinor,
        0,
    );
    const totalRefundedMinor = activePayments.reduce(
        (acc, p) => acc + (p.refundedAmount?.amountMinor ?? 0),
        0,
    );

    return (
        <div className="space-y-6">
            <div className="pb-2 border-b border-border/60">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                    Producer Revenue & Commission Ledger
                </h1>
                <p className="text-sm text-muted">
                    Server-computed gross product sales, platform commission snapshots, and net farmer amounts (academic simulated settlement).
                </p>
            </div>

            {isLoading ? (
                <LoadingSkeleton
                    variant="table"
                    count={5}
                    label="Loading producer revenue ledger"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Revenue ledger restricted"
                    description="Only verified farmer accounts can view producer revenue breakdowns."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error ? (
                <RetryableError
                    title="Unable to load revenue ledger"
                    message={error}
                    onRetry={refetch}
                />
            ) : (
                <>
                    {/* Summary KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <Card
                            variant="default"
                            className="border border-border bg-surface"
                        >
                            <Card.Content className="p-4 space-y-1">
                                <span className="text-xs font-medium text-muted">
                                    Settled Product Value
                                </span>
                                <p className="font-display text-2xl font-bold text-foreground font-mono">
                                    {formatBdtMinor(totalGrossMinor)}
                                </p>
                                <span className="text-[11px] text-muted">
                                    Excludes delivery charges
                                </span>
                            </Card.Content>
                        </Card>

                        <Card
                            variant="default"
                            className="border border-border bg-surface"
                        >
                            <Card.Content className="p-4 space-y-1">
                                <span className="text-xs font-medium text-muted flex items-center gap-1">
                                    <BadgePercent className="size-3.5 text-accent" />
                                    Platform Commission
                                </span>
                                <p className="font-display text-2xl font-bold text-foreground font-mono">
                                    {formatBdtMinor(totalCommissionMinor)}
                                </p>
                                <span className="text-[11px] text-muted">
                                    Rate snapshotted per order
                                </span>
                            </Card.Content>
                        </Card>

                        <Card
                            variant="default"
                            className="border border-border bg-surface"
                        >
                            <Card.Content className="p-4 space-y-1">
                                <span className="text-xs font-medium text-muted flex items-center gap-1">
                                    <Banknote className="size-3.5 text-success" />
                                    Farmer Net Amount
                                </span>
                                <p className="font-display text-2xl font-bold text-success font-mono">
                                    {formatBdtMinor(totalFarmerMinor)}
                                </p>
                                <span className="text-[11px] text-muted">
                                    Simulated academic allocation
                                </span>
                            </Card.Content>
                        </Card>

                        <Card
                            variant="default"
                            className="border border-border bg-surface"
                        >
                            <Card.Content className="p-4 space-y-1">
                                <span className="text-xs font-medium text-muted flex items-center gap-1">
                                    <RotateCcw className="size-3.5 text-warning" />
                                    Refunded Commitments
                                </span>
                                <p className="font-display text-2xl font-bold text-foreground font-mono">
                                    {formatBdtMinor(totalRefundedMinor)}
                                </p>
                                <span className="text-[11px] text-muted">
                                    Rejected / cancelled orders
                                </span>
                            </Card.Content>
                        </Card>
                    </div>

                    {list.length === 0 ? (
                        <EmptyState
                            title="No settled orders yet"
                            description="Revenue breakdowns appear automatically once buyers complete checkout for your listings."
                            icon={<Banknote className="size-6 text-accent" />}
                            action={
                                <Link
                                    href="/dashboard/farmer/orders"
                                    className="inline-flex h-9 items-center justify-center rounded-md bg-accent px-4 text-xs font-semibold text-accent-foreground hover:bg-accent-hover"
                                >
                                    View Orders
                                </Link>
                            }
                        />
                    ) : (
                        <Card
                            variant="default"
                            className="border border-border bg-surface overflow-hidden"
                        >
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="border-b border-border bg-surface-secondary/50 text-muted uppercase tracking-wider text-[11px]">
                                        <tr>
                                            <th className="px-4 py-3 font-semibold">
                                                Order
                                            </th>
                                            <th className="px-4 py-3 font-semibold">
                                                Order Status
                                            </th>
                                            <th className="px-4 py-3 font-semibold">
                                                Payment
                                            </th>
                                            <th className="px-4 py-3 font-semibold text-right">
                                                Product Value
                                            </th>
                                            <th className="px-4 py-3 font-semibold text-right">
                                                Commission
                                            </th>
                                            <th className="px-4 py-3 font-semibold text-right">
                                                Farmer Amount
                                            </th>
                                            <th className="px-4 py-3 font-semibold text-right">
                                                Details
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/60">
                                        {list.map((row) => (
                                            <tr
                                                key={row.orderId}
                                                className="hover:bg-surface-secondary/30"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="font-mono font-bold text-foreground">
                                                        #{row.orderId.slice(0, 8)}
                                                    </div>
                                                    <div className="text-[11px] text-muted">
                                                        {row.createdAt.slice(
                                                            0,
                                                            10,
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <StatusBadge
                                                        status={row.orderStatus}
                                                    />
                                                </td>
                                                <td className="px-4 py-3">
                                                    {row.payment ? (
                                                        <StatusBadge
                                                            status={
                                                                row.payment
                                                                    .status
                                                            }
                                                        />
                                                    ) : (
                                                        <span className="text-muted">
                                                            {row.paymentLoadError ??
                                                                '—'}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {row.payment
                                                        ? formatBdtMinor(
                                                              row.payment
                                                                  .productSubtotal
                                                                  .amountMinor,
                                                          )
                                                        : '—'}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono text-muted">
                                                    {row.payment
                                                        ? `${formatBdtMinor(row.payment.commissionAmount.amountMinor)} (${formatBpsPercent(row.payment.commissionRateBps)})`
                                                        : '—'}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono font-bold text-success">
                                                    {row.payment
                                                        ? formatBdtMinor(
                                                              row.payment
                                                                  .farmerAmount
                                                                  .amountMinor,
                                                          )
                                                        : '—'}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <Link
                                                        href={`/dashboard/farmer/orders/${row.orderId}`}
                                                        className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                                                    >
                                                        <span>Inspect</span>
                                                        <ArrowRight className="size-3" />
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    )}
                </>
            )}
        </div>
    );
}
