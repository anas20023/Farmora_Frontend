import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse } from '@/lib/api/contracts';
import type {
    CommissionSettingsRecord,
    OrderPaymentDetail,
    PaymentSummaryRecord,
} from './types';

function unwrap<T>(payload: ApiResponse<T> | T): T {
    if (
        payload &&
        typeof payload === 'object' &&
        'data' in payload &&
        payload.data !== undefined
    ) {
        return payload.data;
    }
    return payload as T;
}

export async function getPaymentSummary(
    paymentId: string,
    signal?: AbortSignal,
): Promise<PaymentSummaryRecord> {
    const raw = await bffRequest<
        ApiResponse<PaymentSummaryRecord> | PaymentSummaryRecord
    >(`/payments/${encodeURIComponent(paymentId)}`, {
        method: 'GET',
        signal,
    });
    return unwrap(raw);
}

export async function getOrderPayment(
    orderId: string,
    signal?: AbortSignal,
): Promise<OrderPaymentDetail> {
    const raw = await bffRequest<
        ApiResponse<OrderPaymentDetail> | OrderPaymentDetail
    >(`/orders/${encodeURIComponent(orderId)}/payment`, {
        method: 'GET',
        signal,
    });
    return unwrap(raw);
}

export async function getAdminCommissionSettings(
    signal?: AbortSignal,
): Promise<CommissionSettingsRecord> {
    const raw = await bffRequest<
        ApiResponse<CommissionSettingsRecord> | CommissionSettingsRecord
    >('/admin/settings/commission', {
        method: 'GET',
        signal,
    });
    return unwrap(raw);
}

export async function updateAdminCommissionSettings(
    rateBps: number,
    reason?: string,
): Promise<CommissionSettingsRecord> {
    const raw = await bffRequest<
        ApiResponse<CommissionSettingsRecord> | CommissionSettingsRecord
    >('/admin/settings/commission', {
        method: 'PATCH',
        body: JSON.stringify({
            rateBps,
            ...(reason?.trim() ? { reason: reason.trim() } : {}),
        }),
    });
    return unwrap(raw);
}
