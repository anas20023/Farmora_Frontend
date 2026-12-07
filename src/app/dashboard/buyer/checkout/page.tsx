import type { Metadata } from 'next';
import { CheckoutClient } from '@/features/cart-checkout';

export const metadata: Metadata = {
    title: 'Checkout | Farmora Buyer',
    description: 'Select delivery address, verify authoritative quote, and reserve stock.',
};

export default function BuyerCheckoutPage() {
    return <CheckoutClient />;
}
