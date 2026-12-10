import type { ReactNode } from "react";
import DashboardSidebar from "@/components/dashboard/common/DashboardSidebar";
import DashboardHeaderActions from "@/components/dashboard/common/DashboardHeaderActions";
import { dashboardConfigs, type DashboardRole } from "@/config/dashboard";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import AgriAiChatFab from "@/components/dashboard/common/AgriAiChatFab";

type DashboardShellProps = {
  children: ReactNode;
};

export default async function DashboardShell({ children }: DashboardShellProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  const role = session?.user.role?.toLowerCase() as DashboardRole | undefined;
  const config = role ? dashboardConfigs[role] : undefined;

  if (!config) return null;
  return (
    <div data-ui="true" className="flex min-h-svh bg-background text-foreground">
      <DashboardSidebar config={config} />
      <div className="min-w-0 flex-1 pt-14 md:pt-0">
        <header className="flex h-16 justify-between items-center border-b border-border bg-surface px-4 sm:px-6">
          <div>
            <p className="text-sm font-semibold">{config.label} Dashboard</p>
          </div>
          <DashboardHeaderActions
            userName={session?.user.name}
            userImage={session?.user.image}
          />
        </header>
        <section className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
          {children}
        </section>
      </div>
      {role === "farmer" ? <AgriAiChatFab role="farmer" /> : null}
    </div>
  );
}
