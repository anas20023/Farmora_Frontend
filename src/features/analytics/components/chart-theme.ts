'use client';

import { useEffect, useState } from 'react';

/**
 * Chart theme tokens.
 *
 * Recharts renders SVG, so it cannot consume Tailwind utility classes for
 * fills and strokes. These values mirror the CSS variables in
 * `src/app/globals.css` and are re-read whenever the `dark` class on
 * `<html>` changes, so charts stay in step with the app theme.
 */
export interface ChartTheme {
    accent: string;
    accentSoft: string;
    foreground: string;
    muted: string;
    border: string;
    surface: string;
    grid: string;
    /** Categorical series palette, ordered for maximum adjacent contrast. */
    series: string[];
    /** Semantic colours for status breakdowns. */
    positive: string;
    warning: string;
    danger: string;
    neutral: string;
}

const LIGHT: ChartTheme = {
    accent: '#0c7866',
    accentSoft: '#149983',
    foreground: '#121614',
    muted: '#6b706c',
    border: '#dfdfd7',
    surface: '#ffffff',
    grid: '#eeeeea',
    series: [
        '#0c7866', // spruce
        '#993f1d', // clay
        '#b47f07', // gold
        '#233430', // slate
        '#4b7f52', // moss
        '#7c4f8f', // plum
    ],
    positive: '#15803d',
    warning: '#b45309',
    danger: '#b91c1c',
    neutral: '#6b706c',
};

const DARK: ChartTheme = {
    accent: '#149983',
    accentSoft: '#3ec2a5',
    foreground: '#f2f4f3',
    muted: '#96a39b',
    border: '#26332c',
    surface: '#171e1a',
    grid: '#1f2722',
    series: [
        '#3ec2a5', // spruce
        '#e07a4f', // clay
        '#e8b53a', // gold
        '#8fa8a0', // slate
        '#7fbf87', // moss
        '#b98fd0', // plum
    ],
    positive: '#22c55e',
    warning: '#f59e0b',
    danger: '#ef4444',
    neutral: '#96a39b',
};

/**
 * Reads the chart palette for the currently applied theme.
 *
 * The theme is a CSS class on `<html>` rather than a React context, so the
 * only reliable way to stay in sync is to observe the class attribute.
 */
export function useChartTheme(): ChartTheme {
    const [theme, setTheme] = useState<ChartTheme>(LIGHT);

    useEffect(() => {
        const root = document.documentElement;

        const read = () => {
            setTheme(root.classList.contains('dark') ? DARK : LIGHT);
        };

        read();

        const observer = new MutationObserver(read);
        observer.observe(root, { attributes: true, attributeFilter: ['class'] });

        return () => observer.disconnect();
    }, []);

    return theme;
}
