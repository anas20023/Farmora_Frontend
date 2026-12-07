import type { Metadata } from 'next';
import { PublicFarmDetailClient } from '@/features/farms-plots';

export const metadata: Metadata = {
    title: 'Verified Farm Profile | Farmora',
    description:
        'Explore verified agricultural property details, soil profile, and published crop listings.',
};

export default async function PublicFarmPage({
    params,
}: {
    params: Promise<{ farmId: string }>;
}) {
    const { farmId } = await params;
    return <PublicFarmDetailClient farmId={farmId} />;
}
