'use client';

import { useEffect } from 'react';
import { useLocale } from '@/lib/i18n';
import { localize } from '@/lib/localize';

const attributes = ['placeholder', 'aria-label', 'title', 'alt'];
const skip = 'script,style,noscript,textarea,input,[contenteditable],[translate="no"],option:not([value]),nextjs-portal';

export default function GlobalTranslationLayer() {
    const { locale } = useLocale();

    useEffect(() => {
        // Remember only our own writes. React can reuse a node for a different record.
        const originals = new WeakMap<Node, { source: string; rendered: string }>();
        function update(node: Text | Attr, restore: boolean) {
            const current = node.nodeValue;
            if (!current) return;
            const previous = originals.get(node);
            const source = previous?.rendered === current ? previous.source : current;
            const rendered = restore ? source : localize(source, locale);
            if (rendered === current) return;
            originals.set(node, { source, rendered });
            node.nodeValue = rendered;
        }

        function visit(node: Node, restore = false) {
            if (node instanceof Text) {
                if (!node.parentElement?.closest(skip)) update(node, restore);
                return;
            }
            if (!(node instanceof Element) || node.closest('[translate="no"],[contenteditable],nextjs-portal')) return;
            for (const key of attributes) {
                const attr = node.getAttributeNode(key);
                if (attr) update(attr, restore);
            }
            if (!node.matches(skip)) node.childNodes.forEach(child => visit(child, restore));
        }

        const observer = new MutationObserver(records => {
            for (const record of records) {
                if (record.type === 'childList') {
                    record.addedNodes.forEach(node => visit(node));
                } else if (record.attributeName && record.target instanceof Element) {
                    const attr = record.target.getAttributeNode(record.attributeName);
                    if (attr && !record.target.closest('[translate="no"]')) update(attr, false);
                } else visit(record.target);
            }
        });
        visit(document.body);
        observer.observe(document.body, {
            childList: true, subtree: true, characterData: true, attributeFilter: attributes,
        });
        return () => {
            observer.disconnect();
            visit(document.body, true);
        };
    }, [locale]);

    return null;
}
