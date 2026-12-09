'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { BffError } from '@/lib/api/bff-client';
import { getUnreadNotificationCount } from '@/features/notifications/api';
import {
    NOTIFICATIONS_POLL_INTERVAL_MS,
    NOTIFICATIONS_REFRESH_EVENT,
} from '@/features/notifications/schemas';

export function useNotificationUnreadCount(enabled = true) {
    const [unreadCount, setUnreadCount] = useState<number>(0);
    const [hasError, setHasError] = useState(false);
    const activeAbortRef = useRef<AbortController | null>(null);
    const authStoppedRef = useRef(false);

    const fetchCount = useCallback(async () => {
        if (!enabled || authStoppedRef.current) return;
        if (
            typeof document !== 'undefined' &&
            document.visibilityState === 'hidden'
        ) {
            return;
        }

        activeAbortRef.current?.abort();
        const controller = new AbortController();
        activeAbortRef.current = controller;

        try {
            const count = await getUnreadNotificationCount(controller.signal);
            if (!controller.signal.aborted) {
                setUnreadCount(count);
                setHasError(false);
            }
        } catch (err) {
            if (controller.signal.aborted) return;
            if (err instanceof BffError && err.status === 401) {
                // Stop polling immediately once session expires or user logs out
                authStoppedRef.current = true;
                activeAbortRef.current?.abort();
                return;
            }
            setHasError(true);
        }
    }, [enabled]);

    useEffect(() => {
        if (!enabled) return;

        authStoppedRef.current = false;
        let intervalId: ReturnType<typeof setInterval> | null = null;

        const schedulePoll = () => {
            if (intervalId) {
                clearInterval(intervalId);
                intervalId = null;
            }
            if (
                typeof document !== 'undefined' &&
                document.visibilityState === 'visible' &&
                !authStoppedRef.current
            ) {
                intervalId = setInterval(() => {
                    void fetchCount();
                }, NOTIFICATIONS_POLL_INTERVAL_MS);
            }
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                void fetchCount();
                schedulePoll();
            } else {
                activeAbortRef.current?.abort();
                if (intervalId) {
                    clearInterval(intervalId);
                    intervalId = null;
                }
            }
        };

        const handleFocus = () => {
            void fetchCount();
        };

        const handleCustomRefresh = () => {
            void fetchCount();
        };

        const initialTimer = setTimeout(() => {
            void fetchCount();
            schedulePoll();
        }, 0);

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('focus', handleFocus);
        window.addEventListener(
            NOTIFICATIONS_REFRESH_EVENT,
            handleCustomRefresh,
        );

        return () => {
            clearTimeout(initialTimer);
            if (intervalId) clearInterval(intervalId);
            activeAbortRef.current?.abort();
            document.removeEventListener(
                'visibilitychange',
                handleVisibilityChange,
            );
            window.removeEventListener('focus', handleFocus);
            window.removeEventListener(
                NOTIFICATIONS_REFRESH_EVENT,
                handleCustomRefresh,
            );
        };
    }, [enabled, fetchCount]);

    const abortPolling = useCallback(() => {
        authStoppedRef.current = true;
        activeAbortRef.current?.abort();
    }, []);

    return {
        unreadCount,
        hasError,
        refreshCount: fetchCount,
        abortPolling,
    };
}
