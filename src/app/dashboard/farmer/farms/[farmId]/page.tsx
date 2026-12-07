import type { Metadata } from 'next';
import { FarmDetailClient } from '@/features/farms-plots';

export const metadata: Metadata = {
    title: 'Farm Details & Plots | Farmora',
    description: 'Edit farm metadata, submit verification, and manage plot allocations.',
};

export default async function FarmDetailPage({
    params,
}: {
    params: Promise<{ farmId: string }>;
}) {
    const { farmId } = await params;
    return <FarmDetailClient farmId={farmId} />;
}
