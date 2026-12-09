import type { CtaData } from "@/types/cta";

/**
 * Server-side data provider for the Farmora Call To Action (CTA) section.
 * Supplies brand proposition copy, feature commitments, action links,
 * and verification/escrow terms data.
 */
export async function getCtaData(): Promise<CtaData> {
  return {
    badge: {
      label: "Direct Agricultural Infrastructure",
      iconName: "gem",
    },
    headline:
      "Eliminate middlemen markups with verified farm profiles and secure BDT escrow settlements.",
    highlightMargin: "35%",
    description:
      "Register and verify your farm plots, list active harvests or pre-order windows for direct buyers, and receive guaranteed BDT settlements upon delivery confirmation.",
    features: [
      {
        id: "feat-iot",
        text: "Admin-Verified Farm Profiles",
        tooltipText:
          "Every farmer and farm plot undergoes verification so buyers can trade directly with trusted local producers.",
      },
      {
        id: "feat-commission",
        text: "Zero Upfront Commission",
        tooltipText:
          "No listing charges or upfront deductions. Pay zero commission until your harvest is verified and settled.",
      },
      {
        id: "feat-agronomist",
        text: "AgriAI & Agronomy Guidance",
        tooltipText:
          "Grounded AI recommendations for crop planning, seasonal timing, and disease management support.",
      },
    ],
    primaryAction: {
      label: "Register Your Farm",
      href: "/register",
      ariaLabel: "Register your farm on the Farmora agricultural marketplace",
    },
    secondaryAction: {
      label: "Explore Grower Terms",
      href: "#grower-terms",
      ariaLabel: "Explore grower terms, escrow settlements, and farm verification guidelines",
    },
    termsModal: {
      title: "Farmora Grower Agreement & Platform Terms",
      subtitle: "Verified Farm Trading and BDT Escrow SLA",
      terms: [
        {
          id: "term-1",
          title: "1. Farm & Plot Verification",
          description:
            "All producer accounts and farm plots are reviewed by Farmora administrators to ensure accurate location, ownership, and harvest capacity.",
          badge: "Verification SLA",
        },
        {
          id: "term-2",
          title: "2. Escrow & Payout Settlement",
          description:
            "All batch funds are held securely at order confirmation and released to the farmer's verified account upon delivery confirmation.",
          badge: "Instant Payout",
        },
        {
          id: "term-3",
          title: "3. Quality & Harvest Window Standards",
          description:
            "Produce listings and pre-order batches must match declared crop grades, unit weights, and harvest windows logged in the farmer dashboard.",
          badge: "Quality SLA",
        },
      ],
      escrowNote:
        "All batch payments are held in escrow under scheduled banking regulations.",
    },
  };
}
