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
    <div data-ui="true" className="workspace flex min-h-svh bg-background text-foreground">
      <DashboardSidebar config={config} />
      <div className="min-w-0 flex-1 lg:pr-2 lg:pb-2">
        <header className="flex h-16 justify-end items-center px-2 lg:justify-between lg:px-6">
          <div className="hidden lg:block">
            <p className="text-sm font-semibold">{config.label} Dashboard</p>
          </div>
          <DashboardHeaderActions
            userName={session?.user.name}
            userImage={session?.user.image}
          />
        </header>
        <main className="min-h-[calc(100dvh-4.5rem)] bg-surface px-4 pt-6 pb-24 sm:px-6 lg:rounded-2xl lg:border lg:border-border lg:px-8">
          <div className="mx-auto max-w-7xl">
          {children}
          </div>
        </main>
      </div>
      {role === "farmer" ? <AgriAiChatFab role="farmer" /> : null}
    </div>
  );
}
