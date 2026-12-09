import type { AgriAiSectionData } from "@/types/agri-ai";

/**
 * Server-side data provider for the AgriAI Advisory Engine section.
 * Provides grounded agronomy insights, crop planning metrics,
 * and market price guidance.
 */
export async function getAgriAiData(): Promise<AgriAiSectionData> {
  return {
    badge: "AgriAI Advisory Engine",
    heading: {
      line1: "Decisions grounded in verified",
      line2: "agronomy, not guesswork.",
    },
    description:
      "Every farm in the Farmora network logs crop varieties, growth stages, and harvest windows alongside grounded AgriAI guidance. Farmers plan yields effectively while buyers get reliable harvest allocation.",
    features: [
      {
        id: "feature-irrigation",
        icon: "droplet",
        title: "Seasonal Crop & Soil Planning",
        description:
          "Tailored recommendations on sowing schedules, irrigation timing, and nutrient management by region.",
      },
      {
        id: "feature-hedging",
        icon: "trending-up",
        title: "Market Demand & Price Guidance",
        description:
          "Clear wholesale benchmarks and harvest window planning help farmers time listings for fair returns.",
      },
    ],
    station: {
      stationId: "Hub #BD-RAJ-881 (Barind High-Plateau)",
      shortName: "BD-RAJ-881",
      location: "Barind High-Plateau, Rajshahi",
      firmwareVersion: "AgriAI RAG v2",
      solarBatteryPercent: 100,
      isLive: true,
      statusLabel: "Active Crop Cycle",
      metrics: [
        {
          id: "metric-moisture",
          label: "Growth Stage",
          icon: "droplet",
          value: "Flowering",
          statusBadge: {
            label: "On Track",
            variant: "success",
          },
          subtext: "Target harvest window: 10–14 days",
          progressPercent: 72,
          tooltipInfo: "Tracked directly through farmer crop-cycle milestone updates.",
        },
        {
          id: "metric-temp",
          label: "Regional Climate",
          icon: "thermometer",
          value: "28.4°C",
          statusBadge: {
            label: "Favorable",
            variant: "warning",
          },
          subtext: "Rabi / Winter growing season",
          progressPercent: 71,
          tooltipInfo: "Seasonal climate band suited for tomatoes, winter rice, and brassicas.",
        },
        {
          id: "metric-humidity",
          label: "Batch Allocation",
          icon: "wind",
          value: "73%",
          statusBadge: {
            label: "Open",
            variant: "info",
          },
          subtext: "Pre-order capacity remaining: 27%",
          progressPercent: 73,
          tooltipInfo: "Percentage of expected harvest reserved by verified buyers.",
        },
      ],
      advisory: {
        badge: "AgriAI Grounded Advisory",
        confidence: "Agronomy Knowledge Base",
        message:
          "“Advisory: Barind Plot 3 tomatoes entering late flowering. Schedule harvest window between Nov 28–Dec 02 and keep pre-order listings updated.”",
        timestamp: "Updated today",
      },
      priceForecast: {
        title: "Regional Wholesale Benchmark (Bogura / Dhaka Hubs)",
        saturationIndex: "Winter harvest demand index: Steady Wholesale Interest",
        currency: "৳",
        currentSpot: 65,
        predictedMin: 68,
        predictedMax: 74,
        unit: "kg",
        trendDirection: "up",
      },
    },
    alternativeStations: [
      {
        stationId: "Hub #BD-BOG-204 (Bogura Agro Hub)",
        shortName: "BD-BOG-204",
        location: "Shibganj, Bogura",
        firmwareVersion: "AgriAI RAG v2",
        solarBatteryPercent: 100,
        isLive: true,
        statusLabel: "Active Crop Cycle",
        metrics: [
          {
            id: "metric-moisture-bog",
            label: "Growth Stage",
            icon: "droplet",
            value: "Maturing",
            statusBadge: {
              label: "On Track",
              variant: "success",
            },
            subtext: "Target harvest window: 5–7 days",
            progressPercent: 85,
            tooltipInfo: "Crop lifecycle verified by farmer plot logs.",
          },
          {
            id: "metric-temp-bog",
            label: "Regional Climate",
            icon: "thermometer",
            value: "27.1°C",
            statusBadge: {
              label: "Mild",
              variant: "warning",
            },
            subtext: "Rabi / Winter growing season",
            progressPercent: 67,
            tooltipInfo: "Favorable mild temperatures with minimal pest pressure.",
          },
          {
            id: "metric-humidity-bog",
            label: "Batch Allocation",
            icon: "wind",
            value: "76%",
            statusBadge: {
              label: "Open",
              variant: "info",
            },
            subtext: "Pre-order capacity remaining: 24%",
            progressPercent: 76,
            tooltipInfo: "Verified wholesale pre-order allocation for this harvest.",
          },
        ],
        advisory: {
          badge: "AgriAI Grounded Advisory",
          confidence: "Agronomy Knowledge Base",
          message:
            "“Advisory: Bogura Plot 1 approaching harvest readiness. Confirm crate packaging and direct dispatch schedule for upcoming pre-orders.”",
          timestamp: "Updated today",
        },
        priceForecast: {
          title: "Regional Wholesale Benchmark (Bogura / Karwan Bazar)",
          saturationIndex: "Winter harvest demand index: Low Supply Friction",
          currency: "৳",
          currentSpot: 58,
          predictedMin: 64,
          predictedMax: 70,
          unit: "kg",
          trendDirection: "up",
        },
      },
    ],
  };
}
