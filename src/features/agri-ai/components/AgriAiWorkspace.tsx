'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
    Bot,
    Loader2,
    MessageSquarePlus,
    Send,
    Sparkles,
    Trash2,
    AlertCircle,
    BookOpen,
    ArrowUpRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
    createAiConversation,
    deleteAiConversation,
    getAiConversation,
    getCustomerRecommendations,
    getFarmerRecommendations,
    listAiConversations,
    sendAiMessage,
    type AiConversation,
    type AiMessage,
    type CustomerRecommendationItem,
    type FarmerRecommendationItem,
} from '@/features/agri-ai';
import { FarmerAdvisoryPanel } from './FarmerAdvisoryPanel';

interface AgriAiWorkspaceProps {
    role: 'farmer' | 'buyer';
}

export function AgriAiWorkspace({ role }: AgriAiWorkspaceProps) {
    const [conversations, setConversations] = useState<AiConversation[]>([]);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [messages, setMessages] = useState<AiMessage[]>([]);
    const [input, setInput] = useState('');
    const [loadingList, setLoadingList] = useState(true);
    const [loadingMsgs, setLoadingMsgs] = useState(false);
    const [sending, setSending] = useState(false);
    const [aiUnavailable, setAiUnavailable] = useState(false);

    const [farmerRecs, setFarmerRecs] = useState<FarmerRecommendationItem[]>([]);
    const [buyerRecs, setBuyerRecs] = useState<CustomerRecommendationItem[]>([]);
    const [loadingRecs, setLoadingRecs] = useState(true);

    useEffect(() => {
        const controller = new AbortController();
        async function loadInitial() {
            setLoadingList(true);
            setLoadingRecs(true);
            try {
                const convRes = await listAiConversations({ limit: 30 }, controller.signal);
                setConversations(convRes.data);
                if (convRes.data.length > 0) {
                    setActiveId(convRes.data[0].id);
                }
            } catch {
                // ignore if unauthenticated or empty
            } finally {
                setLoadingList(false);
            }

            try {
                if (role === 'farmer') {
                    const rec = await getFarmerRecommendations(
                        { limit: 6, explain: true },
                        controller.signal,
                    );
                    setFarmerRecs(rec.items);
                } else {
                    const rec = await getCustomerRecommendations(
                        { limit: 6, explain: true },
                        controller.signal,
                    );
                    setBuyerRecs(rec.items);
                }
            } catch {
                // non-fatal
            } finally {
                setLoadingRecs(false);
            }
        }
        loadInitial();
        return () => controller.abort();
    }, [role]);

    useEffect(() => {
        if (!activeId) {
            setMessages([]);
            return;
        }
        const controller = new AbortController();
        setLoadingMsgs(true);
        getAiConversation(activeId, { limit: 100 }, controller.signal)
            .then((conv) => {
                setMessages(Array.isArray(conv.messages) ? conv.messages : []);
            })
            .catch(() => {
                setMessages([]);
            })
            .finally(() => setLoadingMsgs(false));

        return () => controller.abort();
    }, [activeId]);

    const handleNewConversation = async () => {
        try {
            const conv = await createAiConversation({
                title: role === 'farmer' ? 'Agronomy Consultation' : 'Marketplace Assistant',
            });
            setConversations((prev) => [conv, ...prev]);
            setActiveId(conv.id);
            setMessages([]);
        } catch (err: any) {
            toast.error(err?.message || 'Failed to create conversation');
        }
    };

    const handleDeleteConversation = async (id: string) => {
        try {
            await deleteAiConversation(id);
            setConversations((prev) => prev.filter((c) => c.id !== id));
            if (activeId === id) {
                setActiveId(null);
                setMessages([]);
            }
            toast.success('Conversation deleted');
        } catch (err: any) {
            toast.error(err?.message || 'Failed to delete conversation');
        }
    };

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = input.trim();
        if (trimmed.length < 2 || sending) return;

        let targetId = activeId;
        setSending(true);
        try {
            if (!targetId) {
                const created = await createAiConversation({
                    title: trimmed.slice(0, 60),
                });
                setConversations((prev) => [created, ...prev]);
                setActiveId(created.id);
                targetId = created.id;
            }

            const optimisticUser: AiMessage = {
                id: `tmp-${Date.now()}`,
                role: 'USER',
                content: trimmed,
                createdAt: new Date().toISOString(),
            };
            setMessages((prev) => [...prev, optimisticUser]);
            setInput('');

            const res = await sendAiMessage(targetId, trimmed);
            setAiUnavailable(false);
            const assistantMsg: AiMessage = res.assistantMessage ??
                res.message ?? {
                    id: `ai-${Date.now()}`,
                    role: 'ASSISTANT',
                    content: res.answer ?? 'No response returned.',
                    citations: res.citations,
                    status: res.status,
                    disclaimer: res.disclaimer,
                    createdAt: new Date().toISOString(),
                };
            setMessages((prev) => [...prev, assistantMsg]);
        } catch (err: any) {
            if (err?.status === 503) {
                setAiUnavailable(true);
            }
            toast.error(
                err?.status === 503
                    ? 'AgriAI is temporarily unavailable'
                    : err?.message || 'AgriAI could not answer right now. Please try again.',
            );
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="inline-flex items-center gap-2 text-xs font-semibold text-accent">
                        <Bot className="size-4" />
                        <span>GROUNDED AGRIAI & RECOMMENDATIONS</span>
                    </div>
                    <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
                        AgriAI Assistant
                    </h1>
                    <p className="text-xs text-muted">
                        Ask agronomy, crop planning, or marketplace questions backed by verified knowledge documents.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleNewConversation}
                    className="inline-flex items-center gap-2 rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:opacity-90 cursor-pointer self-start"
                >
                    <MessageSquarePlus className="size-4" />
                    <span>New Conversation</span>
                </button>
            </div>

            {/* Weather-grounded advisory (farmers only) */}
            {role === 'farmer' ? (
                <div className="rounded border border-border bg-surface p-5">
                    <FarmerAdvisoryPanel />
                </div>
            ) : null}

            {/* Main Grid: Chat + Recommendations */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Conversations Sidebar */}
                <div className="lg:col-span-3 rounded border border-border bg-surface p-3 space-y-2 max-h-[560px] overflow-y-auto">
                    <div className="text-xs font-semibold text-muted px-2 py-1">
                        Recent Conversations ({conversations.length})
                    </div>
                    {loadingList ? (
                        <div className="flex items-center gap-2 p-3 text-xs text-muted">
                            <Loader2 className="size-3.5 animate-spin" />
                            <span>Loading...</span>
                        </div>
                    ) : conversations.length === 0 ? (
                        <div className="p-3 text-xs text-muted">
                            No conversations yet. Start asking below!
                        </div>
                    ) : (
                        conversations.map((conv) => (
                            <div
                                key={conv.id}
                                className={`group flex items-center justify-between rounded px-2.5 py-2 text-xs cursor-pointer transition-colors ${
                                    activeId === conv.id
                                        ? 'bg-accent/10 text-accent font-semibold'
                                        : 'text-foreground hover:bg-surface-secondary'
                                }`}
                                onClick={() => setActiveId(conv.id)}
                            >
                                <span className="truncate pr-2">
                                    {conv.title || 'Untitled Consultation'}
                                </span>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteConversation(conv.id);
                                    }}
                                    className="opacity-60 hover:opacity-100 text-muted hover:text-red-500 p-0.5"
                                    aria-label="Delete conversation"
                                >
                                    <Trash2 className="size-3.5" />
                                </button>
                            </div>
                        ))
                    )}
                </div>

                {/* Chat Area */}
                <div className="lg:col-span-6 flex flex-col rounded border border-border bg-surface h-[560px]">
                    {aiUnavailable && (
                        <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2">
                            <AlertCircle className="size-4 shrink-0" />
                            <span>
                                AgriAI is temporarily unavailable. Please try again shortly.
                            </span>
                        </div>
                    )}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {loadingMsgs ? (
                            <div className="flex h-full items-center justify-center text-xs text-muted gap-2">
                                <Loader2 className="size-4 animate-spin" />
                                <span>Loading messages...</span>
                            </div>
                        ) : messages.length === 0 ? (
                            <div className="flex h-full flex-col items-center justify-center text-center px-6">
                                <Bot className="size-10 text-accent/70 mb-3" />
                                <p className="text-sm font-semibold text-foreground">
                                    Ask AgriAI anything about crops or Farmora
                                </p>
                                <p className="text-xs text-muted mt-1 max-w-sm">
                                    Try: &ldquo;What is the best sowing window for winter tomatoes in Bogura?&rdquo; or &ldquo;How should I manage early blight?&rdquo;
                                </p>
                            </div>
                        ) : (
                            messages.map((msg) => {
                                const isUser = msg.role.toUpperCase() === 'USER';
                                return (
                                    <div
                                        key={msg.id}
                                        className={`flex flex-col ${
                                            isUser ? 'items-end' : 'items-start'
                                        }`}
                                    >
                                        <div
                                            className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed ${
                                                isUser
                                                    ? 'bg-accent text-accent-foreground'
                                                    : 'bg-surface-secondary text-foreground border border-border'
                                            }`}
                                        >
                                            <div className="whitespace-pre-wrap">{msg.content}</div>
                                            {!isUser &&
                                                (() => {
                                                    const srcList = Array.isArray(msg.sources)
                                                        ? msg.sources
                                                        : Array.isArray(msg.citations)
                                                          ? msg.citations
                                                          : [];
                                                    if (srcList.length === 0) return null;
                                                    return (
                                                        <div className="mt-2 pt-2 border-t border-border/60 space-y-1">
                                                            <div className="text-[10px] font-semibold text-muted flex items-center gap-1">
                                                                <BookOpen className="size-3" />
                                                                Sources
                                                            </div>
                                                            {srcList.map((c, idx) => (
                                                                <div
                                                                    key={c.id ?? idx}
                                                                    className="text-[11px] text-accent"
                                                                >
                                                                    {c.title || c.documentId || `Source ${idx + 1}`}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    );
                                                })()}
                                            {!isUser && msg.disclaimer && (
                                                <div className="mt-2 flex items-start gap-1 text-[10px] text-muted">
                                                    <AlertCircle className="size-3 shrink-0 mt-0.5" />
                                                    <span>{msg.disclaimer}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    <form
                        onSubmit={handleSend}
                        className="border-t border-border p-3 flex items-center gap-2"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask AgriAI a question..."
                            className="flex-1 rounded border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-accent focus:outline-none"
                        />
                        <button
                            type="submit"
                            disabled={sending || input.trim().length < 2}
                            className="inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
                        >
                            {sending ? (
                                <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                                <Send className="size-3.5" />
                            )}
                            <span>Send</span>
                        </button>
                    </form>
                </div>

                {/* Recommendations Panel */}
                <div className="lg:col-span-3 rounded border border-border bg-surface p-4 space-y-3 max-h-[560px] overflow-y-auto">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                        <Sparkles className="size-4 text-accent" />
                        <span>
                            {role === 'farmer'
                                ? 'Farmer Recommendations'
                                : 'Recommended Listings'}
                        </span>
                    </div>

                    {loadingRecs ? (
                        <div className="flex items-center gap-2 text-xs text-muted py-4">
                            <Loader2 className="size-3.5 animate-spin" />
                            <span>Loading recommendations...</span>
                        </div>
                    ) : role === 'farmer' ? (
                        farmerRecs.length === 0 ? (
                            <p className="text-xs text-muted">
                                Add farms and crop cycles to receive tailored planning recommendations.
                            </p>
                        ) : (
                            <div className="space-y-2.5">
                                {farmerRecs.map((rec, i) => (
                                    <div
                                        key={rec.id ?? i}
                                        className="rounded border border-border bg-surface-secondary/40 p-3 text-xs space-y-1"
                                    >
                                        {rec.title && (
                                            <div className="font-semibold text-foreground">
                                                {rec.title}
                                            </div>
                                        )}
                                        <p className="text-muted leading-relaxed">
                                            {rec.recommendation}
                                        </p>
                                        {rec.limitations && (
                                            <p className="text-[10px] text-amber-600 dark:text-amber-400">
                                                Note: {rec.limitations}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )
                    ) : buyerRecs.length === 0 ? (
                        <p className="text-xs text-muted">
                            Update your crop preferences or browse the marketplace to get personalized picks.
                        </p>
                    ) : (
                        <div className="space-y-2.5">
                            {buyerRecs.map((item, i) => {
                                const id = item.listingId ?? item.id;
                                return (
                                    <div
                                        key={id ?? i}
                                        className="rounded border border-border bg-surface-secondary/40 p-3 text-xs space-y-1"
                                    >
                                        <div className="font-semibold text-foreground">
                                            {item.title}
                                        </div>
                                        {item.farmName && (
                                            <div className="text-[11px] text-muted">
                                                {item.farmName}
                                                {item.locationName ? ` · ${item.locationName}` : ''}
                                            </div>
                                        )}
                                        {item.pricePerUnit !== undefined && (
                                            <div className="font-semibold text-accent">
                                                ৳{item.pricePerUnit} / {item.unit || 'kg'}
                                            </div>
                                        )}
                                        {item.explanation && (
                                            <p className="text-[11px] text-muted">
                                                {item.explanation}
                                            </p>
                                        )}
                                        {id && (
                                            <Link
                                                href={`/marketplace/${encodeURIComponent(id)}`}
                                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline pt-1"
                                            >
                                                <span>View Listing</span>
                                                <ArrowUpRight className="size-3" />
                                            </Link>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
