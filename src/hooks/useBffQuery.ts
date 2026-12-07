'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { BffError } from '@/lib/api/bff-client';

export interface UseBffQueryResult<T> {
    data: T | null;
    isLoading: boolean;
    error: string | null;
    errorStatus: number | null;
    errorCode: string | null;
    refetch: () => void;
    setData: (next: T | null) => void;
}

/**
 * Abortable hook for fetching private or dynamic BFF resources.
 */
export function useBffQuery<T>(
    fetcher: (signal: AbortSignal) => Promise<T>,
    options: { enabled?: boolean } = {},
): UseBffQueryResult<T> {
    const enabled = options.enabled ?? true;
    const [data, setData] = useState<T | null>(null);
    const [isFetching, setIsFetching] = useState<boolean>(enabled);
    const [error, setError] = useState<string | null>(null);
    const [errorStatus, setErrorStatus] = useState<number | null>(null);
    const [errorCode, setErrorCode] = useState<string | null>(null);
    const [reloadToken, setReloadToken] = useState(0);
    const fetcherRef = useRef(fetcher);

    useEffect(() => {
        fetcherRef.current = fetcher;
    }, [fetcher]);

    const refetch = useCallback(() => {
        setIsFetching(true);
        setReloadToken((token) => token + 1);
    }, []);

    useEffect(() => {
        if (!enabled) {
            return;
        }

        const controller = new AbortController();

        Promise.resolve()
            .then(() => {
                if (controller.signal.aborted) return;
                setIsFetching(true);
                return fetcherRef.current(controller.signal);
            })
            .then((result) => {
                if (controller.signal.aborted || result === undefined) return;
                setData(result);
                setError(null);
                setErrorStatus(null);
                setErrorCode(null);
            })
            .catch((err: unknown) => {
                if (controller.signal.aborted) return;
                if (err instanceof BffError) {
                    setError(err.message);
                    setErrorStatus(err.status);
                    setErrorCode(err.code ?? null);
                } else {
                    setError(
                        err instanceof Error
                            ? err.message
                            : 'Unable to load requested data.',
                    );
                    setErrorStatus(null);
                    setErrorCode(null);
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setIsFetching(false);
                }
            });

        return () => {
            controller.abort();
        };
    }, [enabled, reloadToken]);

    return {
        data,
        isLoading: enabled && isFetching,
        error,
        errorStatus,
        errorCode,
        refetch,
        setData,
    };
}
