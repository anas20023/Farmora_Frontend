import type { Metadata } from 'next';
import { CustomerAddressesClient } from '@/features/delivery';

export const metadata: Metadata = {
    title: 'Saved Addresses | Farmora Buyer',
    description: 'Manage your delivery addresses for marketplace checkout.',
};

export default function BuyerAddressesPage() {
    return <CustomerAddressesClient />;
}
