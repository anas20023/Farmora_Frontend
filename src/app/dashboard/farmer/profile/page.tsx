import type { Metadata } from 'next';
import { FarmerProfileClient } from '@/features/farms-plots';

export const metadata: Metadata = {
    title: 'Farmer Profile | Farmora',
    description:
        'Maintain your Farmora producer biography, experience, practices, and verification status.',
};

export default function FarmerProfilePage() {
    return <FarmerProfileClient />;
}
