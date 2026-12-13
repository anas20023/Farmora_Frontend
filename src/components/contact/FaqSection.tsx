"use client";

import { useLocale } from "@/lib/i18n";
import { localize } from "@/lib/localize";
import { useState } from "react";
import {
  Accordion,
  Button,
} from "@heroui/react";
import {
  CreditCard,
  HelpCircle,
  Radio,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import type { FaqCategory, FaqItem } from "@/types/contact";

interface FaqSectionProps {
  faqs: FaqItem[];
}

const CATEGORY_TABS: Array<{ id: FaqCategory; label: string; icon: typeof HelpCircle }> = [
  { id: "all", label: "All Questions", icon: HelpCircle },
  { id: "ordering", label: "Ordering & Escrow", icon: ShoppingBag },
  { id: "verification", label: "Farm Verification", icon: ShieldCheck },
  { id: "delivery", label: "Cold-Chain Delivery", icon: Truck },
  { id: "payments", label: "Payments & Invoicing", icon: CreditCard },
  { id: "telemetry", label: "AgriAI & Crops", icon: Radio },
];

export default function FaqSection({ faqs }: FaqSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<FaqCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const { locale } = useLocale();
  const query = searchQuery.trim().toLowerCase();
  const filteredFaqs = faqs.filter((faq) => {
    const matchesCategory =
      selectedCategory === "all" || faq.category === selectedCategory;
    const matchesSearch = [faq.question, faq.answer, faq.highlight].some(text =>
      text && (text.toLowerCase().includes(query) || localize(text, locale).toLowerCase().includes(query))
    );

    return matchesCategory && matchesSearch;
  });

  return (
    <section
      id="faq-section"
      aria-labelledby="faq-heading"
      className="relative w-full rounded-lg border border-border bg-surface p-6 sm:p-10"
    >
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 border-b border-border pb-6 md:flex-row md:items-end">
        <div>
          <div className="inline-flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-surface-secondary text-foreground">
              <HelpCircle className="size-4.5" />
            </span>
            <span className="text-xs font-bold text-foreground">
              Knowledge Base & Support FAQ
            </span>
          </div>

          <h2
            id="faq-heading"
            className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
          >
            Frequently Asked Questions
          </h2>
          <p className="mt-1.5 text-xs text-muted sm:text-sm">
            Transparent answers regarding ordering escrow, farm verification, AgriAI guidance, and guaranteed deliveries.
          </p>
        </div>

        {/* Search Input Filter */}
        <div className="relative w-full md:w-72 md:shrink-0">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
            <Search className="size-4" />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search questions or keywords..."
            className="h-10 w-full rounded-xl border border-border bg-field-background pl-9 pr-3 text-xs text-field-foreground placeholder:text-field-placeholder transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="mt-6 flex flex-wrap gap-2">
        {CATEGORY_TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = selectedCategory === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedCategory(tab.id)}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                isSelected
                  ? "bg-accent text-white"
                  : "border border-border bg-surface-secondary text-foreground hover:border-accent hover:bg-surface-secondary"
              }`}
            >
              <Icon className="size-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* FAQ Accordion using Hero UI v3 Accordion */}
      <div className="mt-6">
        {filteredFaqs.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-surface-secondary p-8 text-center">
            <p className="text-sm font-semibold text-foreground">
              No matching questions found for &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="mt-1 text-xs text-muted">
              Try searching with another keyword or reach out directly to our 24/7 hotline.
            </p>
            <Button
              size="sm"
              variant="outline"
              onPress={() => {
                setSearchQuery("");
                setSelectedCategory("all");
              }}
              className="mt-4 rounded-xl border-border text-foreground"
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <Accordion
            className="w-full space-y-3"
            variant="surface"
          >
            {filteredFaqs.map((faq) => (
              <Accordion.Item
                key={faq.id}
                id={faq.id}
                className="overflow-hidden rounded-md border border-border bg-surface-secondary transition-all hover:border-emerald-300"
              >
                <Accordion.Heading>
                  <Accordion.Trigger className="flex h-auto w-full whitespace-normal items-center justify-between gap-2 p-3 text-left sm:p-5 outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
                    <div className="flex min-w-0 items-start gap-2">
                      <span className="hidden sm:grid sm:min-w-10 shrink-0 place-items-center rounded-md bg-surface-secondary text-foreground text-xs font-bold">
                        Q
                      </span>
                      <div>
                        <span className="text-sm font-bold text-foreground sm:text-base">
                          {faq.question}
                        </span>
                        {faq.highlight && (
                          <div className="mt-1">
                            <span className="inline-block max-w-full whitespace-normal text-xs font-normal text-muted">
                              {faq.highlight}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <Accordion.Indicator className="size-4 shrink-0 text-foreground transition-transform duration-200" />
                  </Accordion.Trigger>
                </Accordion.Heading>

                <Accordion.Panel>
                  <Accordion.Body className="border-t border-border bg-surface px-5 py-4 text-xs leading-relaxed text-muted sm:text-sm">
                    <p>{faq.answer}</p>
                  </Accordion.Body>
                </Accordion.Panel>
              </Accordion.Item>
            ))}
          </Accordion>
        )}
      </div>
    </section>
  );
}
