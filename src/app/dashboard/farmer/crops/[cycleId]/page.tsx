import type { Metadata } from 'next';
import { CropCycleDetailClient } from '@/features/crops-cultivation';

export const metadata: Metadata = {
    title: 'Cultivation Cycle Detail | Farmora',
    description:
        'Track the 7 SRS cultivation stages, append field progress photos, and confirm harvest quantities.',
};

export default async function CropCycleDetailPage({
    params,
}: {
    params: Promise<{ cycleId: string }>;
}) {
    const { cycleId } = await params;
    return <CropCycleDetailClient cycleId={cycleId} />;
}
