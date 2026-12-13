'use client';

import { LoadingSkeleton } from '@/components/common/feedback/LoadingSkeleton';

import { FormEvent, useEffect, useState } from 'react';
import { Bot, Loader2, MapPin, Send, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { createAiConversation, getAiConversation, listAiConversations, sendAiMessage } from '@/features/agri-ai/api';
import type { AiMessage } from '@/features/agri-ai/types';

export default function AgriAiChatFab({ role }: { role: 'farmer' }) {
    const [open, setOpen] = useState(false);
    const [conversationId, setConversationId] = useState<string | null>(null);
    const [messages, setMessages] = useState<AiMessage[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [location, setLocation] = useState('');
    const [coordinates, setCoordinates] = useState<{ latitude: number; longitude: number } | null>(null);
    const [locating, setLocating] = useState(false);

    useEffect(() => {
        if (!open || conversationId) return;
        const controller = new AbortController();
        listAiConversations({ limit: 1 }, controller.signal).then((result) => {
            const first = result.data[0];
            if (!first) return;
            return getAiConversation(first.id, { limit: 30 }, controller.signal).then((conversation) => {
                if (controller.signal.aborted) return;
                setMessages(conversation.messages ?? []);
                setConversationId(first.id);
            });
        }).catch(() => undefined).finally(() => {
            if (!controller.signal.aborted) setLoading(false);
        });
        return () => controller.abort();
    }, [open, conversationId]);

    async function submit(event: FormEvent) {
        event.preventDefault();
        const text = input.trim();
        if (text.length < 2 || sending) return;
        setSending(true);
        try {
            let id = conversationId;
            if (!id) {
                const conversation = await createAiConversation({ title: role === 'farmer' ? 'Farm question' : 'Marketplace question' });
                id = conversation.id;
                setConversationId(id);
            }
            const optimistic: AiMessage = { id: `local-${Date.now()}`, role: 'USER', content: text, createdAt: new Date().toISOString() };
            setMessages((current) => [...current, optimistic]);
            setInput('');
            const response = await sendAiMessage(id, text, {
                ...(coordinates ?? {}),
                ...(location.trim() ? { location: location.trim() } : {}),
            });
            const assistant = response.assistantMessage ?? response.message ?? { id: `assistant-${Date.now()}`, role: 'ASSISTANT', content: response.answer ?? 'I could not find an answer just now.', createdAt: new Date().toISOString() };
            setMessages((current) => [...current, assistant]);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'AgriAI could not answer right now.');
        } finally {
            setSending(false);
        }
    }

    function useCurrentLocation() {
        if (!navigator.geolocation) {
            toast('This browser does not provide location sharing.');
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setCoordinates({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                });
                setLocation('Current browser location');
                setLocating(false);
                toast.success('Weather context will use your current location.');
            },
            () => {
                setLocating(false);
                toast('We couldn’t get your location. You can enter a town or city instead.');
            },
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
        );
    }

    return (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
            {open ? (
                <section role="dialog" aria-label="AgriAI chat" className="flex h-[min(32rem,calc(100svh-7rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-xl">
                    <header className="flex items-center justify-between border-b border-border px-4 py-3">
                        <div className="flex items-center gap-2"><Bot className="size-4 text-accent" /><div><p className="text-sm font-bold">Ask AgriAI</p><p className="text-[11px] text-muted">Grounded Farmora guidance</p></div></div>
                        <button type="button" onClick={() => setOpen(false)} aria-label="Close AgriAI chat" className="rounded p-1.5 text-muted hover:bg-surface-secondary"><X className="size-4" /></button>
                    </header>
                    <div className="flex-1 space-y-3 overflow-y-auto p-3">
                        {loading ? <LoadingSkeleton variant="compact" count={3} label="Loading conversation…" /> : messages.length === 0 ? <p className="py-8 text-center text-xs leading-relaxed text-muted">Ask about crop care, harvest timing, or using Farmora.</p> : messages.map((message) => <div key={message.id} className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${message.role === 'USER' ? 'ml-8 bg-accent text-accent-foreground' : 'mr-8 border border-border bg-surface-secondary text-foreground'}`}>{message.content}</div>)}
                        {sending ? <div className="mr-8 flex items-center gap-2 rounded-lg border border-border bg-surface-secondary px-3 py-2 text-xs text-muted" aria-live="polite"><Bot className="size-3.5 text-accent" /><span>AgriAI is typing</span><span className="flex gap-0.5" aria-hidden="true"><i className="size-1 animate-bounce rounded-full bg-current [animation-delay:-0.2s]" /><i className="size-1 animate-bounce rounded-full bg-current [animation-delay:-0.1s]" /><i className="size-1 animate-bounce rounded-full bg-current" /></span></div> : null}
                    </div>
                    <div className="border-t border-border p-3">
                        <div className="mb-2 flex gap-2">
                            <input value={location} onChange={(event) => { setLocation(event.target.value); setCoordinates(null); }} placeholder="Town or city for weather (optional)" aria-label="Weather town or city" className="min-w-0 flex-1 rounded border border-border bg-background px-3 py-2 text-[11px] outline-none focus:border-accent" />
                            <button type="button" onClick={useCurrentLocation} disabled={locating} aria-label="Use current browser location" className="rounded border border-border p-2 text-muted hover:bg-surface-secondary disabled:opacity-50">{locating ? <Loader2 className="size-3.5 animate-spin" /> : <MapPin className="size-3.5" />}</button>
                        </div>
                        <form onSubmit={submit} className="flex gap-2"><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask a question…" aria-label="Ask AgriAI" className="min-w-0 flex-1 rounded border border-border bg-background px-3 py-2 text-xs outline-none focus:border-accent" /><button type="submit" disabled={sending || input.trim().length < 2} aria-label="Send question" className="rounded bg-accent p-2 text-accent-foreground disabled:opacity-50">{sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}</button></form>
                    </div>
                </section>
            ) : null}
            <button type="button" onClick={() => setOpen((value) => !value)} aria-label={open ? 'Close AgriAI chat' : 'Open AgriAI chat'} aria-expanded={open} className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-lg ring-4 ring-background transition-transform hover:scale-105"><Bot className="size-6" /></button>
        </div>
    );
}
