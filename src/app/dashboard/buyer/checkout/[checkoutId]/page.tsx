import type { Metadata } from 'next';
import { CheckoutSessionClient } from '@/features/cart-checkout';

export const metadata: Metadata = {
    title: 'Checkout Payment | Farmora Buyer',
    description: 'Complete simulated prototype payment before inventory hold expires.',
};

export default async function BuyerCheckoutSessionPage({
    params,
}: {
    params: Promise<{ checkoutId: string }>;
}) {
    const { checkoutId } = await params;
    return <CheckoutSessionClient checkoutId={checkoutId} />;
}
