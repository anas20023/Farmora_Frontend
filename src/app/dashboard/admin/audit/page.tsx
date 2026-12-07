import type { Metadata } from 'next';
import { AuditTimelineClient } from '@/features/administration';

export const metadata: Metadata = {
    title: 'Audit Log | Farmora Admin',
    description: 'Inspect immutable administrative audit records.',
};

export default function AdminAuditPage() {
    return <AuditTimelineClient />;
}
