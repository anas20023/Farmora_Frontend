"use client";

import { Avatar, Button } from "@heroui/react";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import DashboardThemeToggle from "@/components/dashboard/common/DashboardThemeToggle";
import type { DashboardRole } from "@/config/dashboard";
import { NotificationBell } from "@/features/notifications";

interface DashboardHeaderActionsProps {
  viewerRole: DashboardRole;
  userName?: string | null;
  userImage?: string | null;
}

export default function DashboardHeaderActions({
  viewerRole,
  userName,
  userImage,
}: DashboardHeaderActionsProps) {
  const displayName = userName || "User";
  const initials = displayName.toUpperCase().slice(0, 2) || "U";

  return (
    <div className="flex flex-row justify-between items-center gap-3 sm:gap-4">
      <NotificationBell viewerRole={viewerRole} />
      <DashboardThemeToggle />
      <Avatar className="rounded-full">
        <Avatar.Image alt={displayName} src={userImage || ""} />
        <Avatar.Fallback>{initials}</Avatar.Fallback>
      </Avatar>
      <form action={logoutAction}>
        <Button id="logout" type="submit" variant="danger-soft">
          <LogOut className="size-4" />
          Log out
        </Button>
      </form>
    </div>
  );
}
