'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Bot, CheckCircle2, Loader2, Plus, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    approveAdminKnowledge,
    createAdminKnowledge,
    getAdminAiMetrics,
    listAdminKnowledge,
    type AdminKnowledgeDoc,
} from '@/features/administration';

export default function AdminAiKnowledgePage() {
    const [metrics, setMetrics] = useState<Record<string, any> | null>(null);
    const [docs, setDocs] = useState<AdminKnowledgeDoc[]>([]);
    const [loading, setLoading] = useState(true);
    const [title, setTitle] = useState('');
    const [scope, setScope] = useState<'PUBLIC' | 'FARMER' | 'CUSTOMER' | 'ADMIN'>('PUBLIC');
    const [sourceUrl, setSourceUrl] = useState('');
    const [content, setContent] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const load = async (signal?: AbortSignal) => {
        setLoading(true);
        try {
            const [m, k] = await Promise.all([
                getAdminAiMetrics(undefined, signal),
                listAdminKnowledge({ limit: 50 }, signal),
            ]);
            setMetrics(m);
            setDocs(k.data);
        } catch (err: any) {
            if (err?.name !== 'AbortError') {
                toast.error(err?.message || 'Failed to load AI metrics & knowledge');
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const controller = new AbortController();
        load(controller.signal);
        return () => controller.abort();
    }, []);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (title.trim().length < 3 || content.trim().length < 30) {
            toast.error('Title (min 3 chars) and content (min 30 chars) are required');
            return;
        }
        setSubmitting(true);
        try {
            await createAdminKnowledge({
                title: title.trim(),
                scope,
                sourceUrl: sourceUrl.trim() || null,
                content: content.trim(),
            });
            toast.success('Knowledge document ingested (PENDING approval)');
            setTitle('');
            setSourceUrl('');
            setContent('');
            await load();
        } catch (err: any) {
            toast.error(err?.message || 'Failed to ingest knowledge document');
        } finally {
            setSubmitting(false);
        }
    };

    const handleModerate = async (id: string, action: 'APPROVE' | 'REVOKE') => {
        try {
            await approveAdminKnowledge(id, { action });
            toast.success(`Document ${action === 'APPROVE' ? 'approved' : 'revoked'}`);
            await load();
        } catch (err: any) {
            toast.error(err?.message || 'Action failed');
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                    <Bot className="size-4" />
                    <span>AGRIAI OPERATIONS &amp; RAG CORPUS</span>
                </div>
                <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
                    AI Metrics &amp; Knowledge Base
                </h1>
            </div>

            {loading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted">
                    <Loader2 className="size-4 animate-spin" />
                    <span>Loading AI metrics &amp; documents...</span>
                </div>
            ) : (
                <>
                    {metrics && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {Object.entries(metrics)
                                .filter(([, v]) => typeof v !== 'object')
                                .map(([k, v]) => (
                                    <div
                                        key={k}
                                        className="rounded border border-border bg-surface p-4"
                                    >
                                        <div className="text-xs text-muted">{k}</div>
                                        <div className="mt-1 font-display text-xl font-bold text-foreground">
                                            {String(v)}
                                        </div>
                                    </div>
                                ))}
                        </div>
                    )}

                    {/* Ingest Form */}
                    <form
                        onSubmit={handleCreate}
                        className="rounded border border-border bg-surface p-5 space-y-3 text-xs"
                    >
                        <div className="flex items-center gap-2 font-bold text-sm text-foreground">
                            <Plus className="size-4 text-accent" />
                            <span>Ingest Reviewed Knowledge Document</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <input
                                type="text"
                                placeholder="Document Title"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="rounded border border-border bg-background px-3 py-2 text-foreground"
                            />
                            <select
                                value={scope}
                                onChange={(e) => setScope(e.target.value as any)}
                                className="rounded border border-border bg-background px-3 py-2 text-foreground"
                            >
                                <option value="PUBLIC">PUBLIC</option>
                                <option value="FARMER">FARMER</option>
                                <option value="CUSTOMER">CUSTOMER</option>
                                <option value="ADMIN">ADMIN</option>
                            </select>
                            <input
                                type="url"
                                placeholder="Source URL (optional)"
                                value={sourceUrl}
                                onChange={(e) => setSourceUrl(e.target.value)}
                                className="rounded border border-border bg-background px-3 py-2 text-foreground"
                            />
                        </div>
                        <textarea
                            rows={4}
                            placeholder="Knowledge document content (min 30 characters)..."
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
                        />
                        <button
                            type="submit"
                            disabled={submitting}
                            className="rounded bg-accent px-4 py-2 font-semibold text-accent-foreground hover:opacity-90 cursor-pointer"
                        >
                            {submitting ? 'Submitting...' : 'Submit Document'}
                        </button>
                    </form>

                    {/* Documents List */}
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                            <BookOpen className="size-4 text-accent" />
                            <span>Knowledge Documents ({docs.length})</span>
                        </div>
                        {docs.map((doc) => {
                            const docStatus = doc.approvalStatus ?? doc.status ?? 'PENDING';
                            return (
                            <div
                                key={doc.id}
                                className="rounded border border-border bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                            >
                                <div>
                                    <div className="font-bold text-foreground">
                                        {doc.title}
                                    </div>
                                    <div className="text-muted mt-0.5">
                                        Scope: {doc.scope} · Status: {docStatus}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {docStatus !== 'APPROVED' && (
                                        <button
                                            type="button"
                                            onClick={() => handleModerate(doc.id, 'APPROVE')}
                                            className="inline-flex items-center gap-1 rounded bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:opacity-90 cursor-pointer"
                                        >
                                            <CheckCircle2 className="size-3.5" />
                                            <span>Approve</span>
                                        </button>
                                    )}
                                    {docStatus === 'APPROVED' && (
                                        <button
                                            type="button"
                                            onClick={() => handleModerate(doc.id, 'REVOKE')}
                                            className="inline-flex items-center gap-1 rounded bg-red-600 px-3 py-1.5 font-semibold text-white hover:opacity-90 cursor-pointer"
                                        >
                                            <XCircle className="size-3.5" />
                                            <span>Revoke</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}
