import type { Metadata } from 'next';
import { FarmsListClient } from '@/features/farms-plots';

export const metadata: Metadata = {
    title: 'My Farms & Plots | Farmora',
    description:
        'Register agricultural holdings, manage plot divisions, and monitor verification status.',
};

export default function FarmerFarmsPage() {
    return <FarmsListClient />;
}
