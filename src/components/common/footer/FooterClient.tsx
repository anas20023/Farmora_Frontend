"use client";

import Link from "next/link";
import Image from "next/image";
import AgricultureLink from "@/components/common/AgricultureLink";
import type { FooterData } from "@/types/footer";

interface FooterClientProps {
  data: FooterData;
}

export default function FooterClient({ data }: FooterClientProps) {
  return (
    <footer id="contact" className="bg-[var(--field-slate)] text-[var(--field-slate-ink)]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-[1fr_1.3fr_1fr_1.2fr] lg:px-8">
        <div>
          <Link href="/" className="inline-flex items-center gap-3 text-2xl font-semibold">
            <Image src="/Logo.png" width={36} height={36} alt="" />
            {data.brand.primaryName}
          </Link>
          <p className="mt-3">© {new Date().getFullYear()} Farmora</p>
        </div>
        <nav aria-label="Farmora Footer" className="grid grid-cols-2 content-start gap-x-4 gap-y-4 [&_a:hover]:underline">
          <Link href="/marketplace">Marketplace</Link>
          <Link href="/farms">Verified Farms</Link>
          <Link href="/#how-it-works">How Farmora Works</Link>
          <Link href="/agri-ai">AgriAI</Link>
          <Link href="/register">Register</Link>
          <Link href="/login">Sign In</Link>
          <Link href="/contact">Contact</Link>
        </nav>
        <nav aria-labelledby="market-reports" className="flex flex-col items-start">
          <h2 id="market-reports" className="mb-2 text-base font-semibold">Government price reports</h2>
          <AgricultureLink resource="daily" />
          <AgricultureLink resource="local" />
          <AgricultureLink resource="weekly" />
        </nav>
        <nav aria-labelledby="agriculture-resources" className="flex flex-col items-start">
          <h2 id="agriculture-resources" className="mb-2 text-base font-semibold">Bangladesh agriculture</h2>
          <AgricultureLink resource="weather" />
          <AgricultureLink resource="extension" />
          <AgricultureLink resource="information" />
        </nav>
      </div>
    </footer>
  );
}
