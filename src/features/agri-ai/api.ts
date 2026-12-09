import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse, Paginated } from '@/lib/api/contracts';
import type {
    AdminAiMetricsData,
    AiAnswerResponse,
    AiConversationDetail,
    AiConversationSummary,
    CreateKnowledgeDocumentPayload,
    CustomerRecommendationItem,
    FarmerRecommendationItem,
    KnowledgeDocumentRecord,
    UserPreferencesRecord,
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

function normalizeList<T>(
    raw: Paginated<T> | ApiResponse<T[]> | T[],
): T[] {
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === 'object' && 'data' in raw) {
        return Array.isArray(raw.data) ? raw.data : [];
    }
    return [];
}

export async function listAiConversations(
    signal?: AbortSignal,
): Promise<AiConversationSummary[]> {
    const raw = await bffRequest<
        | Paginated<AiConversationSummary>
        | ApiResponse<AiConversationSummary[]>
        | AiConversationSummary[]
    >('/ai/conversations', { method: 'GET', signal });
    return normalizeList(raw);
}

export async function createAiConversation(
    title?: string,
): Promise<AiConversationSummary> {
    const raw = await bffRequest<
        ApiResponse<AiConversationSummary> | AiConversationSummary
    >('/ai/conversations', {
        method: 'POST',
        body: JSON.stringify(title?.trim() ? { title: title.trim() } : {}),
    });
    return unwrap(raw);
}

export async function getAiConversation(
    conversationId: string,
    signal?: AbortSignal,
): Promise<AiConversationDetail> {
    const raw = await bffRequest<
        ApiResponse<AiConversationDetail> | AiConversationDetail
    >(`/ai/conversations/${encodeURIComponent(conversationId)}`, {
        method: 'GET',
        signal,
    });
    return unwrap(raw);
}

export async function sendAiMessage(
    conversationId: string,
    message: string,
    signal?: AbortSignal,
): Promise<AiAnswerResponse> {
    const raw = await bffRequest<
        ApiResponse<AiAnswerResponse> | AiAnswerResponse
    >(`/ai/conversations/${encodeURIComponent(conversationId)}/messages`, {
        method: 'POST',
        body: JSON.stringify({ message }),
        signal,
    });
    return unwrap(raw);
}

export async function deleteAiConversation(
    conversationId: string,
): Promise<void> {
    await bffRequest<unknown>(
        `/ai/conversations/${encodeURIComponent(conversationId)}`,
        { method: 'DELETE' },
    );
}

export async function getCustomerRecommendations(
    signal?: AbortSignal,
): Promise<CustomerRecommendationItem[]> {
    const raw = await bffRequest<
        | Paginated<CustomerRecommendationItem>
        | ApiResponse<CustomerRecommendationItem[]>
        | CustomerRecommendationItem[]
    >('/recommendations/customer', { method: 'GET', signal });
    return normalizeList(raw);
}

export async function getFarmerRecommendations(
    signal?: AbortSignal,
): Promise<FarmerRecommendationItem[]> {
    const raw = await bffRequest<
        | Paginated<FarmerRecommendationItem>
        | ApiResponse<FarmerRecommendationItem[]>
        | FarmerRecommendationItem[]
    >('/recommendations/farmer', { method: 'GET', signal });
    return normalizeList(raw);
}

export async function getMyPreferences(
    signal?: AbortSignal,
): Promise<UserPreferencesRecord> {
    const raw = await bffRequest<
        ApiResponse<UserPreferencesRecord> | UserPreferencesRecord
    >('/preferences/me', { method: 'GET', signal });
    return unwrap(raw);
}

export async function updateMyPreferences(
    payload: Partial<UserPreferencesRecord>,
): Promise<UserPreferencesRecord> {
    const raw = await bffRequest<
        ApiResponse<UserPreferencesRecord> | UserPreferencesRecord
    >('/preferences/me', {
        method: 'PATCH',
        body: JSON.stringify(payload),
    });
    return unwrap(raw);
}

export async function getAdminAiMetrics(
    signal?: AbortSignal,
): Promise<AdminAiMetricsData> {
    const raw = await bffRequest<
        ApiResponse<AdminAiMetricsData> | AdminAiMetricsData
    >('/admin/ai/metrics', { method: 'GET', signal });
    return unwrap(raw);
}

export async function getAdminKnowledgeDocuments(
    signal?: AbortSignal,
): Promise<KnowledgeDocumentRecord[]> {
    const raw = await bffRequest<
        | Paginated<KnowledgeDocumentRecord>
        | ApiResponse<KnowledgeDocumentRecord[]>
        | KnowledgeDocumentRecord[]
    >('/admin/knowledge', { method: 'GET', signal });
    return normalizeList(raw);
}

export async function createAdminKnowledgeDocument(
    payload: CreateKnowledgeDocumentPayload,
): Promise<KnowledgeDocumentRecord> {
    const raw = await bffRequest<
        ApiResponse<KnowledgeDocumentRecord> | KnowledgeDocumentRecord
    >('/admin/knowledge', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    return unwrap(raw);
}

export async function approveAdminKnowledgeDocument(
    documentId: string,
    payload: { decision: 'APPROVE' | 'REJECT' | 'REVOKE'; reason: string },
): Promise<KnowledgeDocumentRecord> {
    const raw = await bffRequest<
        ApiResponse<KnowledgeDocumentRecord> | KnowledgeDocumentRecord
    >(`/admin/knowledge/${encodeURIComponent(documentId)}/approve`, {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    return unwrap(raw);
}
