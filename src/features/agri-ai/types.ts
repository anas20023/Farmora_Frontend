export interface AiCitation {
    id?: string;
    documentId?: string;
    title?: string;
    sourceUrl?: string | null;
    snippet?: string;
    scope?: string;
}

export interface AiMessage {
    id: string;
    conversationId?: string;
    role: 'USER' | 'ASSISTANT' | 'SYSTEM' | 'user' | 'assistant';
    content: string;
    citations?: AiCitation[];
    sources?: AiCitation[];
    status?: 'ANSWERED' | 'INSUFFICIENT_EVIDENCE' | 'DEGRADED' | string;
    disclaimer?: string | null;
    createdAt: string;
}

export interface AiConversation {
    id: string;
    title: string | null;
    createdAt: string;
    updatedAt: string;
    messages?: AiMessage[];
    _count?: { messages?: number };
}

export interface CustomerRecommendationItem {
    listingId?: string;
    id?: string;
    title: string;
    cropName?: string;
    category?: string;
    pricePerUnit?: string | number;
    unit?: string;
    availableQuantity?: string | number;
    listingType?: 'IN_STOCK' | 'PRE_ORDER' | string;
    farmName?: string;
    locationName?: string;
    score?: number;
    reasons?: string[];
    explanation?: string;
}

export interface FarmerRecommendationItem {
    id?: string;
    title?: string;
    type?: string;
    category?: string;
    recommendation: string;
    evidence?: string[];
    limitations?: string | null;
    confidence?: string | number;
}
