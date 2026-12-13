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
        title: "Check the farm",
        description:
          "Farmers register their plots and record what they plant. Open a farm profile to see where your food grows.",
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
        title: "Choose a harvest",
        description:
          "Compare prices and harvest dates. Buy produce in stock or pre-order a crop still in the field.",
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
        title: "Follow your order",
        description:
          "Check your order as the farmer packs and ships it. Confirm delivery once you receive the produce.",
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
