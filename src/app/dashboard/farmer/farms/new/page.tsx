import type { Metadata } from 'next';
import { NewFarmClient } from '@/features/farms-plots';

export const metadata: Metadata = {
    title: 'Register Farm | Farmora',
    description: 'Register a new farm holding with area, soil profile, and photos.',
};

export default function NewFarmPage() {
    return <NewFarmClient />;
}
