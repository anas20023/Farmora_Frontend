"use client";

import Link from "next/link";
import Image from "next/image";
import type { FooterData } from "@/types/footer";

interface FooterClientProps {
  data: FooterData;
}

export default function FooterClient({ data }: FooterClientProps) {
  return (
    <footer id="contact" className="bg-[var(--field-slate)] text-[var(--field-slate-ink)]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-4 py-10 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3 text-2xl font-semibold">
          <Image src="/Logo.png" width={36} height={36} alt="" />
          {data.brand.primaryName}
        </Link>
        <nav aria-label="Farmora Footer" className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
          <Link href="/marketplace">Marketplace</Link>
          <Link href="/farms">Verified Farms</Link>
          <Link href="/#how-it-works">How Farmora Works</Link>
          <Link href="/#agri-ai">AgriAI</Link>
          <Link href="/register">Register</Link>
          <Link href="/login">Sign In</Link>
          <Link href="/contact">Contact</Link>
        </nav>
        <small>© {new Date().getFullYear()} Farmora</small>
      </div>
    </footer>
  );
}
