"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Banknote, BarChart3, Bell, ChevronLeft, ChevronRight, ClipboardCheck, Heart, History, LayoutDashboard, Leaf, MapPin, Menu, Package, Scale, Settings, ShieldCheck, ShoppingCart, Sprout, Star, Truck, UserCheck, UserRoundSearch, Users, Wheat, X } from "lucide-react";
import type { DashboardConfig } from "@/config/dashboard";

type DashboardSidebarProps = { config: DashboardConfig };

const navigationIcons = {
  Overview: LayoutDashboard,
  Users,
  Verification: UserRoundSearch,
  "Role Requests": UserRoundSearch,
  Verifications: ShieldCheck,
  Listings: ClipboardCheck,
  Disputes: Scale,
  "Audit Log": History,
  Analytics: BarChart3,
  Sustainability: Leaf,
  Orders: Package,
  Deliveries: Truck,
  Notifications: Bell,
  Reviews: Star,
  Revenue: Banknote,
  Addresses: MapPin,
  Settings,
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
          <Link key={item.href} href={item.href} onClick={() => setIsOpen(false)} aria-label={collapsed ? item.label : undefined} title={collapsed ? item.label : undefined} className={`flex items-center rounded-md py-2 text-sm font-medium transition-colors ${collapsed ? "justify-center px-2" : "gap-2 px-3"} ${isActive ? "bg-accent text-accent-foreground" : "text-muted hover:bg-surface-secondary hover:text-foreground"}`}>
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {!collapsed ? <span>{item.label}</span> : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      <div data-ui="true" className="fixed inset-x-0 top-0 z-30 flex h-14 items-center border-b border-border bg-surface px-4 md:hidden">
        <button type="button" aria-label="Open dashboard navigation" aria-expanded={isOpen} onClick={() => setIsOpen(true)} className="rounded-md p-2 text-foreground hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <div className="ml-3 flex items-center gap-2">
          <Image src="/Logo.png" alt="Farmora" width={30} height={30} />
          <span className="text-sm font-semibold">Farmora</span>
        </div>
      </div>

      <aside data-ui="true" className={`hidden shrink-0 overflow-hidden border-r border-border bg-surface transition-[width] duration-200 md:flex md:flex-col ${isCollapsed ? "w-16" : "w-64"}`}>
        <div data-ui="true" className={`flex h-16 items-center border-b border-border ${isCollapsed ? "justify-center px-2" : "gap-2 px-5"}`}>
          <Image src="/Logo.png" alt="Farmora" width={35} height={35} className="shrink-0" />
          {!isCollapsed ? <span className="font-semibold text-foreground">Farmora</span> : null}
        </div>
        {navigation(isCollapsed)}
        <div data-ui="true" className="mt-auto border-t border-border p-3">
          <button type="button" aria-label={isCollapsed ? "Expand dashboard navigation" : "Collapse dashboard navigation"} title={isCollapsed ? "Expand navigation" : "Collapse navigation"} onClick={() => setIsCollapsed((collapsed) => !collapsed)} className="flex w-full items-center justify-center rounded-md p-2 text-muted transition-colors hover:bg-surface-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
            {isCollapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
          </button>
        </div>
      </aside>

      {isOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button type="button" aria-label="Close dashboard navigation" onClick={() => setIsOpen(false)} className="absolute inset-0 bg-black/40" />
          <aside data-ui="true" className="relative flex h-full w-72 flex-col bg-surface border-r border-border">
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
