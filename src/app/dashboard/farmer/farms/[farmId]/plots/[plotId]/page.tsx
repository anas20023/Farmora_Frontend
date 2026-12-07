import type { Metadata } from 'next';
import { PlotDetailClient } from '@/features/farms-plots';

export const metadata: Metadata = {
    title: 'Plot Management | Farmora',
    description: 'Inspect and update plot dimensions, status, and linked crop cycle.',
};

export default async function PlotDetailPage({
    params,
}: {
    params: Promise<{ farmId: string; plotId: string }>;
}) {
    const { farmId, plotId } = await params;
    return <PlotDetailClient farmId={farmId} plotId={plotId} />;
}
