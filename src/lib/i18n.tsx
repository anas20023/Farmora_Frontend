'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type Locale = 'en' | 'bn';

type LocaleContextValue = {
    locale: Locale;
    setLocale: (locale: Locale) => void;
    toggleLocale: () => void;
};

const LOCALE_STORAGE_KEY = 'farmora-locale';
const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
    const [locale, setLocaleState] = useState<Locale>('en');

    useEffect(() => {
        let storedLocale: string | null = null;
        try {
            storedLocale = window.localStorage.getItem(LOCALE_STORAGE_KEY);
        } catch {
            // Storage may be disabled in private browsing.
        }
        const nextLocale: Locale = storedLocale === 'bn' ? 'bn' : 'en';
        document.documentElement.lang = nextLocale;
        const animationFrame = window.requestAnimationFrame(() => setLocaleState(nextLocale));

        return () => window.cancelAnimationFrame(animationFrame);
    }, []);

    const setLocale = useCallback((nextLocale: Locale) => {
        setLocaleState(nextLocale);
        try {
            window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
        } catch {
            // The language still changes for this session.
        }
        document.documentElement.lang = nextLocale;
    }, []);

    const toggleLocale = useCallback(() => {
        setLocale(locale === 'en' ? 'bn' : 'en');
    }, [locale, setLocale]);

    const value = useMemo(() => ({ locale, setLocale, toggleLocale }), [locale, setLocale, toggleLocale]);

    return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
    const context = useContext(LocaleContext);
    if (!context) {
        throw new Error('useLocale must be used inside LocaleProvider');
    }
    return context;
}
