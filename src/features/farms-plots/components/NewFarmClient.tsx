'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { FarmForm } from './FarmForm';

export function NewFarmClient() {
    const router = useRouter();

    return (
        <div className="space-y-6">
            <div>
                <Link
                    href="/dashboard/farmer/farms"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground mb-2"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>Back to Farms</span>
                </Link>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                    Register a Farm
                </h1>
                <p className="text-sm text-muted">
                    Add a new agricultural holding to your Farmora producer account.
                </p>
            </div>

            <FarmForm
                onSuccess={(created) => {
                    router.push(`/dashboard/farmer/farms/${created.id}`);
                }}
                onCancel={() => router.push('/dashboard/farmer/farms')}
            />
        </div>
    );
}
