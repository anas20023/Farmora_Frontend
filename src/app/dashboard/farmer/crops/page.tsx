import type { Metadata } from 'next';
import { CropsListClient } from '@/features/crops-cultivation';

export const metadata: Metadata = {
    title: 'Crops & Cultivation | Farmora',
    description:
        'Manage crop cycles, log 7-stage cultivation updates, upload progress photos, and confirm harvests.',
};

export default async function FarmerCropsPage({
    searchParams,
}: {
    searchParams: Promise<{ plotId?: string | string[] }>;
}) {
    const params = await searchParams;
    const plotId =
        typeof params.plotId === 'string' ? params.plotId : undefined;

    return <CropsListClient initialPlotId={plotId} />;
}
