"use client";

import { Avatar, Button } from "@heroui/react";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import DashboardThemeToggle from "@/components/dashboard/common/DashboardThemeToggle";
import { NotificationBell } from "@/features/notifications";
import LanguageSwitch from "@/components/common/LanguageSwitch";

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
    <div className="flex flex-row justify-between items-center gap-1 sm:gap-4">
      <div className="flex items-center gap-1">
        <LanguageSwitch />
        <DashboardThemeToggle />
        <NotificationBell />
      </div>
      <Avatar className="hidden rounded-full sm:flex">
        <Avatar.Image alt={displayName} src={userImage || ""} />
        <Avatar.Fallback>{initials}</Avatar.Fallback>
      </Avatar>
      <form action={logoutAction}>
        <Button aria-label="Log out" id="logout" type="submit" variant="ghost" className="px-2 text-foreground">
          <LogOut className="size-4" />
          <span className="hidden min-[400px]:inline">Log out</span>
        </Button>
      </form>
    </div>
  );
}
