"use client";

import Link from "next/link";
import { ChevronRight, ShieldCheck, Sparkles } from "lucide-react";
import VerifiedFarmsThemeToggle from "./VerifiedFarmsThemeToggle";

export default function VerifiedFarmsHeader() {
  return (
    <div className="w-full border-b border-border bg-surface backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 lg:px-8 md:flex-row md:items-center md:justify-between">
        {/* Left: Breadcrumb & Title Context */}
        <div className="space-y-1.5">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted">
            <Link
              href="/"
              className="transition-colors hover:text-foreground hover:underline"
            >
              Farmora Home
            </Link>
            <ChevronRight className="size-3 text-muted/60" />
            <span className="font-medium text-foreground">Verified Farms</span>
          </nav>
        </div>
      </div>
    </div>
  );
}
