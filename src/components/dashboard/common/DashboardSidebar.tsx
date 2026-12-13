"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Truck, BookOpen, Percent, ChevronLeft, ChevronRight, ClipboardCheck, Heart, History, LayoutDashboard, Menu, Package, Scale, ShieldCheck, ShoppingCart, Sprout, Star, UserCheck, UserRoundSearch, Users, Wheat, X } from "lucide-react";
import type { DashboardConfig } from "@/config/dashboard";

type DashboardSidebarProps = { config: DashboardConfig };

const navigationIcons = {
  Overview: LayoutDashboard,
  Deliveries: Truck,
  "AI & Knowledge": BookOpen,
  Commission: Percent,
  Users,
  Verification: UserRoundSearch,
  "Role Requests": UserRoundSearch,
  Verifications: ShieldCheck,
  Listings: ClipboardCheck,
  Disputes: Scale,
  "Audit Log": History,
  Orders: Package,
  Reviews: Star,
  Cart: ShoppingCart,
  "Saved items": Heart,
  Farms: Sprout,
  Crops: Wheat,
  Profile: UserCheck,
};

const DASHBOARD_ROOTS = new Set([
  "/dashboard/admin",
  "/dashboard/buyer",
  "/dashboard/farmer",
]);

export default function DashboardSidebar({ config }: DashboardSidebarProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navigation = (collapsed = false) => (
    <nav className="space-y-1 p-3" aria-label={`${config.label} dashboard`}>
      {config.navigation.map((item) => {
        const isActive =
          pathname === item.href ||
          (!DASHBOARD_ROOTS.has(item.href) &&
            pathname.startsWith(`${item.href}/`));
        const Icon = navigationIcons[item.label as keyof typeof navigationIcons] ?? LayoutDashboard;

        return (
          <Link key={item.href} aria-current={isActive ? "page" : undefined} href={item.href} onClick={() => setIsOpen(false)} aria-label={collapsed ? item.label : undefined} title={collapsed ? item.label : undefined} className={`flex items-center min-h-11 rounded-md py-2 lg:min-h-10 text-sm font-medium transition-colors ${collapsed ? "justify-center px-2" : "gap-2 px-3"} ${isActive ? "bg-surface font-semibold text-foreground" : "text-muted hover:bg-surface-secondary hover:text-foreground"}`}>
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {!collapsed ? <span>{item.label}</span> : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      <div data-ui="true" className="absolute left-1 top-0 z-30 flex h-16 items-center lg:hidden">
        <button type="button" aria-label="Open dashboard navigation" aria-expanded={isOpen} onClick={() => setIsOpen(true)} className="rounded-md p-2 text-foreground hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <div className="ml-1 flex items-center gap-2">
          <Image src="/Logo.png" alt="Farmora" width={30} height={30} />
          <span className="hidden min-[480px]:inline text-sm font-semibold">Farmora</span>
        </div>
      </div>

      <aside data-ui="true" className={`sticky top-0 hidden h-dvh shrink-0 overflow-y-auto transition-[width] duration-200 lg:flex lg:flex-col ${isCollapsed ? "w-16" : "w-60"}`}>
        <div data-ui="true" className={`flex h-16 shrink-0 items-center ${isCollapsed ? "justify-center px-2" : "gap-2 px-5"}`}>
          <Image src="/Logo.png" alt="Farmora" width={35} height={35} className="shrink-0" />
          {!isCollapsed ? <span className="font-semibold text-foreground">Farmora</span> : null}
        </div>
        {navigation(isCollapsed)}
        <div data-ui="true" className="mt-auto p-3">
          <button type="button" aria-label={isCollapsed ? "Expand dashboard navigation" : "Collapse dashboard navigation"} title={isCollapsed ? "Expand navigation" : "Collapse navigation"} onClick={() => setIsCollapsed((collapsed) => !collapsed)} className="flex w-full items-center justify-center rounded-md p-2 text-muted transition-colors hover:bg-surface-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
            {isCollapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
          </button>
        </div>
      </aside>

      {isOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close dashboard navigation" onClick={() => setIsOpen(false)} className="absolute inset-0 bg-black/40" />
          <aside data-ui="true" className="relative flex h-full w-72 max-w-full flex-col overflow-y-auto bg-surface border-r border-border">
            <div data-ui="true" className="flex h-14 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2">
                <Image src="/Logo.png" alt="Farmora" width={35} height={35} />
                <span className="font-semibold">Farmora</span>
              </div>
              <button type="button" aria-label="Close dashboard navigation" onClick={() => setIsOpen(false)} className="rounded-md p-2 text-foreground hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            {navigation()}
          </aside>
        </div>
      ) : null}
    </>
  );
}
