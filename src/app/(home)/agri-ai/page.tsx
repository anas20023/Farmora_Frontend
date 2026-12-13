import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "How AgriAI works | Farmora",
  description: "See how Farmora uses approved agriculture guides and your farm records to answer questions.",
};

const steps = [
  {
    title: "Find relevant guidance",
    text: "AgriAI compares the meaning of your question with passages from approved guides. It selects up to five passages your account can access.",
  },
  {
    title: "Check your records",
    text: "For a farmer, AgriAI can look up the plot, crop stage and expected harvest date. If you share a location, it can also check current weather when available.",
  },
  {
    title: "Write and check the answer",
    text: "Gemini writes a reply using the supplied sources. Farmora checks each citation against those sources and flags replies without a valid citation as having insufficient evidence.",
  },
];

export default function AgriAiPage() {
  return (
    <main className="flex-1">
      <section className="bg-[var(--field-sand)] text-[var(--field-sand-ink)]">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-2 lg:gap-16 lg:px-8">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">How AgriAI works</h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed">
              AgriAI looks up information before it answers your question. This approach is called retrieval-augmented generation (RAG).
            </p>
            <p className="mt-4 max-w-lg leading-relaxed">
              To ask a question, sign in as a farmer and open the chat button in your dashboard.
            </p>
            <Link href="/dashboard/farmer/agri-ai" className="mt-6 inline-flex min-h-12 items-center gap-3 rounded bg-accent px-5 font-semibold text-accent-foreground hover:bg-accent-hover">
              Open farmer dashboard <ArrowRight size={18} aria-hidden />
            </Link>
          </div>
          <figure className="produce-card text-foreground">
            <div className="relative aspect-[2/1]">
              <Image src="/crops/tomatoes.jpg" alt="" fill preload sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
            </div>
            <figcaption className="space-y-3 p-5 sm:p-7">
              <p className="text-sm font-semibold text-accent">Example from a sample farm</p>
              <blockquote className="text-xl font-semibold">When are my tomatoes due for harvest?</blockquote>
              <p>Your crop record for Plot 3 lists 28 November as the expected harvest date.</p>
              <p className="border-t border-border pt-3 text-sm text-muted">Source · Plot 3 tomato crop record</p>
            </figcaption>
          </figure>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <h2 className="text-3xl font-semibold tracking-tight">From question to answer</h2>
        <ol className="mt-7 grid gap-7 md:grid-cols-3">
          {steps.map(({ title, text }, index) => (
            <li key={title} className="border-t border-border pt-5">
              <span aria-hidden className="text-sm font-semibold text-accent">0{index + 1}</span>
              <h3 className="mt-2 text-xl font-semibold">{title}</h3>
              <p className="mt-3 leading-relaxed text-muted">{text}</p>
            </li>
          ))}
        </ol>
        <aside className="mt-10 border-l-4 border-accent bg-surface px-5 py-4">
          <h2 className="font-semibold">What if a record is missing?</h2>
          <p className="mt-2 max-w-3xl leading-relaxed">If your crop record has no harvest date, a general guide cannot confirm one for your plot. Check the record or ask a local agricultural extension officer.</p>
        </aside>
      </section>
    </main>
  );
}
