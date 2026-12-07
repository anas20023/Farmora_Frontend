import type { Metadata } from 'next';
import { CartClient } from '@/features/cart-checkout';

export const metadata: Metadata = {
    title: 'Shopping Cart | Farmora Buyer',
    description: 'Review farmer-grouped crop items and proceed to checkout.',
};

export default function BuyerCartPage() {
    return <CartClient />;
}
