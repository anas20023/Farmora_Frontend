import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/feedback/LoadingSkeleton";
import DashboardShell from "@/components/dashboard/common/DashboardShell";

export default function DashboardLayout(props: LayoutProps<"/dashboard">) {
  return (
    <Suspense fallback={
      <div className="mx-auto max-w-7xl p-4 sm:p-8">
        <LoadingSkeleton variant="dashboard" label="Loading dashboard" />
      </div>
    }>
      <DashboardShell>{props.children}</DashboardShell>
    </Suspense>
  );
}
