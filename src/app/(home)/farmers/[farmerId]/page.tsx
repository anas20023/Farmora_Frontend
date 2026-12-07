import type { Metadata } from 'next';
import { PublicFarmerDetailClient } from '@/features/farms-plots';

export const metadata: Metadata = {
    title: 'Verified Farmer Profile | Farmora',
    description:
        'View verified producer biography, agricultural practices, and public ratings.',
};

export default async function PublicFarmerPage({
    params,
}: {
    params: Promise<{ farmerId: string }>;
}) {
    const { farmerId } = await params;
    return <PublicFarmerDetailClient farmerId={farmerId} />;
}
