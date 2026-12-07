import type { Metadata } from 'next';
import { NewCropCycleClient } from '@/features/crops-cultivation';

export const metadata: Metadata = {
    title: 'Start Crop Cycle | Farmora',
    description:
        'Add a crop cycle to an existing farm plot with dates, area, method, and input details.',
};

export default async function NewPlotCropCyclePage({
    params,
}: {
    params: Promise<{ plotId: string }>;
}) {
    const { plotId } = await params;
    return <NewCropCycleClient plotId={plotId} />;
}
