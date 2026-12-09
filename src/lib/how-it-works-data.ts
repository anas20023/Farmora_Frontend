import type { HowItWorksData } from "@/types/how-it-works";

/**
 * Server-side data provider for the "How Farmora Works" section.
 * Supplies operational pipeline descriptions, stage indicators,
 * crop lifecycle guarantees, and verified trade highlights.
 */
export async function getHowItWorksData(): Promise<HowItWorksData> {
  return {
    header: {
      eyebrow: "OPERATIONAL STAGES",
      title: {
        line1: "From Living Soil",
        line2: "to Verified Gate",
      },
      description:
        "Bridging rural growers with commercial food buyers through admin farm verification, verifiable crop lifecycle stages, and direct harvest allocation.",
      activeCycle: "Active Cycle: Winter Harvest",
    },
    steps: [
      {
        id: "stage-sown",
        stepNumber: "Sown",
        icon: "sensor",
        title: "Plot Registration & Seeding",
        description:
          "Verified farmers register plots, log crop varieties, and track growth stages from seeding through vegetative and flowering milestones.",
        footerLeft: {
          icon: "clock",
          text: "Stage-by-stage logs",
        },
        footerRight: "Plot-Level Precision",
        tooltipDetail:
          "Farmers update crop growth stages, expected harvest windows, and cultivation notes directly from their Farmora dashboard.",
      },
      {
        id: "stage-inspected",
        stepNumber: "Inspected",
        icon: "store",
        title: "AgriAI Guidance & Pre-Orders",
        description:
          "Grounded AgriAI recommendations help farmers optimize crop planning while buyers reserve upcoming harvest batches with transparent pricing.",
        footerLeft: {
          icon: "shield",
          text: "Verified Escrow",
        },
        footerRight: "Zero Brokerage",
        tooltipDetail:
          "Payments are held securely in regulated BDT settlement until buyer receives and confirms the harvest batch.",
      },
      {
        id: "stage-delivered",
        stepNumber: "Delivered",
        icon: "delivery",
        title: "Direct Harvest & Dispatch",
        description:
          "Crops are harvested at peak maturity and dispatched directly from verified farms with clear batch traceability and order status tracking.",
        footerLeft: {
          icon: "qr",
          text: "Batch Traceability",
        },
        footerRight: "Farm-Fresh Delivery",
        tooltipDetail:
          "Every order tracks its origin farm, harvest batch, weight allocation, and delivery confirmation status.",
      },
    ],
  };
}
