"use client";

import { Avatar, Button } from "@heroui/react";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import DashboardThemeToggle from "@/components/dashboard/common/DashboardThemeToggle";
import { NotificationBell } from "@/features/notifications";

interface DashboardHeaderActionsProps {
  userName?: string | null;
  userImage?: string | null;
}

export default function DashboardHeaderActions({
  userName,
  userImage,
}: DashboardHeaderActionsProps) {
  const displayName = userName || "User";
  const initials = displayName.toUpperCase().slice(0, 2) || "U";

  return (
    <div className="flex flex-row justify-between items-center gap-4">
      <div className="flex items-center gap-1">
        <DashboardThemeToggle />
        <NotificationBell />
      </div>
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
