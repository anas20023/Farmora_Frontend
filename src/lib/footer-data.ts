import type { FooterData } from "@/types/footer";

/**
 * Server-side data provider for the Farmora Footer.
 * Prepares navigation sections, trust indicators, branding, and metadata.
 * Numerical data is currently populated with realistic dummy metrics.
 */
export async function getFooterData(): Promise<FooterData> {
  return {
    brand: {
      primaryName: "Farmora .",
      secondaryName: "Farmora",
      description:
        "Direct farm-to-buyer agricultural exchange powered by verified farm profiles, crop lifecycle tracking, and transparent digital commerce across Bangladesh.",
    },
    badges: [
      {
        id: "verified-farms",
        label: "verified farms",
        icon: "check",
        stat: "1,240 verified producers",
        tooltip: "Independently verified smallholder and commercial farms across 64 districts.",
      },
      {
        id: "iot-telemetry",
        label: "Crop Lifecycle Tracking",
        icon: "signal",
        stat: "100% stage-verified batches",
        tooltip: "Transparent cultivation logs, growth stages, and harvest windows updated by farmers.",
      },
      {
        id: "bdt-escrow",
        label: "Secured ৳ BDT Escrow",
        icon: "escrow",
        stat: "৳ 84.5M secured",
        tooltip: "Protected trade settlements with Bangladesh Bank compliant digital escrow.",
      },
    ],
    sections: [
      {
        title: "MARKETPLACE",
        links: [
          { label: "Grain & Paddy Batches", href: "/marketplace?category=grains" },
          { label: "Seasonal Vegetables", href: "/marketplace?category=vegetables" },
          { label: "Certified Organic Pulses", href: "/marketplace?category=pulses" },
          { label: "Export Quality Spices", href: "/marketplace?category=spices" },
          { label: "Wholesale Pre-orders", href: "/marketplace" },
        ],
      },
      {
        title: "FARMER TOOLS",
        links: [
          { label: "AgriAI Crop Assistant", href: "/dashboard/farmer/agri-ai" },
          { label: "Crop Cycle Tracking", href: "/dashboard/farmer/crops" },
          { label: "Farm & Plot Management", href: "/dashboard/farmer/farms" },
          { label: "Pre-Order Allocations", href: "/dashboard/farmer/preorders" },
          { label: "Direct Order Fulfillment", href: "/dashboard/farmer/orders" },
        ],
      },
      {
        title: "COMPANY",
        links: [
          { label: "About Farmora", href: "#about" },
          { label: "Contact & Support", href: "/contact" },
          { label: "Trust & Traceability", href: "#trust" },
          { label: "Institutional Buyers", href: "#buyers" },
          { label: "Privacy Policy", href: "#privacy" },
          { label: "Terms of Service", href: "#terms" },
        ],
      },
    ],
    metadata: {
      copyright: `Copyright © ${new Date().getFullYear()} Farmora Agritech Ltd. All rights reserved.`,
      settlementCurrency: "Settlements denominated in ৳ BDT",
      settlementRegions: "Dhaka • Rajshahi • Sylhet",
    },
  };
}
