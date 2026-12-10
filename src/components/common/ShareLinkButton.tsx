'use client';

import { Check, Share2 } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

interface ShareLinkButtonProps {
    title: string;
    url: string;
    compact?: boolean;
}

export default function ShareLinkButton({ title, url, compact = false }: ShareLinkButtonProps) {
    const [copied, setCopied] = useState(false);
    const share = async () => {
        const shareUrl = new URL(url, window.location.origin).toString();

        if (navigator.share) {
            try {
                await navigator.share({ title, text: `Explore ${title} on Farmora`, url: shareUrl });
                return;
            } catch (error) {
                if (error instanceof DOMException && error.name === 'AbortError') return;
            }
        }

        try {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            toast.success('Share link copied.');
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            toast.error('Could not copy the share link.');
        }
    };

    return (
        <button
            type="button"
            onClick={() => void share()}
            title={`Share ${title}`}
            className={compact
                ? 'inline-flex size-9 items-center justify-center rounded-full border border-border bg-surface/95 text-foreground transition-colors hover:bg-surface'
                : 'inline-flex items-center gap-1.5 rounded border border-border px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-surface-secondary'}
            aria-label={`Share ${title}`}
        >
            {copied ? <Check aria-hidden="true" className="size-3.5 text-success" /> : <Share2 aria-hidden="true" className="size-3.5" />}
            {compact ? <span className="sr-only">{copied ? 'Copied' : 'Share'}</span> : copied ? 'Copied' : 'Share'}
        </button>
    );
}
