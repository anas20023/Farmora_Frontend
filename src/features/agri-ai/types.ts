import type { Money, Quantity } from '@/lib/api/contracts';

export type AiViewerRole = 'buyer' | 'farmer' | 'admin';

export type AiAnswerStatus = 'ANSWERED' | 'INSUFFICIENT_EVIDENCE' | string;

export interface AiCitationSource {
    id: string;
    title: string;
    url?: string | null;
    asOf?: string | null;
    scope?: string | null;
}

export interface AiMessageRecord {
    id: string;
    role: 'USER' | 'ASSISTANT' | string;
    content: string;
    status?: AiAnswerStatus | null;
    sources?: AiCitationSource[];
    disclaimer?: string | null;
    createdAt: string;
}

export interface AiConversationSummary {
    id: string;
    title: string;
    createdAt: string;
    updatedAt: string;
}

export interface AiConversationDetail {
    id: string;
    title: string;
    messages: AiMessageRecord[];
    createdAt: string;
    updatedAt: string;
}

export interface AiAnswerResponse {
    status: AiAnswerStatus;
    answer: string;
    sources: AiCitationSource[];
    disclaimer: string;
    message?: AiMessageRecord;
}

export interface CustomerRecommendationItem {
    listingId: string;
    title: string;
    cropName: string;
    farmerId: string;
    farmerName?: string | null;
    unitPrice: Money;
    unit: string;
    availableQuantity: Quantity;
    availability: 'AVAILABLE' | 'OUT_OF_STOCK' | 'UNAVAILABLE' | string;
    reason: string;
    asOf?: string | null;
}

export interface FarmerRecommendationItem {
    id: string;
    title: string;
    recommendation: string;
    evidence: string;
    caveats: string;
    cropName?: string | null;
    asOf?: string | null;
}

export interface UserPreferencesRecord {
    preferredCategories: string[];
    preferredRegion?: string | null;
    maxPriceMinor?: number | null;
    searchHistoryOptIn: boolean;
    updatedAt?: string | null;
}

export interface AdminAiMetricsData {
    configuredModelId: string | null;
    embeddingModelId?: string | null;
    totalRequests: number | null;
    failedRequests: number | null;
    averageLatencyMs: number | null;
    retrievalHitCount?: number | null;
    citationCount?: number | null;
    unavailableReason?: string | null;
    updatedAt?: string | null;
}

export type KnowledgeDocumentStatus =
    | 'PENDING'
    | 'APPROVED'
    | 'REJECTED'
    | 'REVOKED';

export interface KnowledgeDocumentRecord {
    id: string;
    title: string;
    sourceUrl?: string | null;
    license?: string | null;
    scope: 'PUBLIC' | 'FARMER' | 'CUSTOMER' | 'ADMIN' | string;
    version: number;
    status: KnowledgeDocumentStatus;
    contentPreview?: string | null;
    approvalReason?: string | null;
    approvedAt?: string | null;
    createdAt: string;
}

export interface CreateKnowledgeDocumentPayload {
    title: string;
    content: string;
    scope: string;
    sourceUrl?: string;
    license?: string;
}
