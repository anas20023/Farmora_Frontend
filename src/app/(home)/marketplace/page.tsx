import type { Metadata } from "next";
import { getMarketplaceListings } from "@/lib/marketplace-data";
import MarketplaceClient from "@/components/marketplace/MarketplaceClient";

export const metadata: Metadata = {
  title: "Browse Marketplace · Direct Agricultural Commodities | Farmora",
  description:
    "Procure verified agricultural harvests directly from farmers in Bangladesh. Access real-time IoT soil telemetry, advance pre-orders, and guaranteed BDT escrow commerce.",
  keywords: [
    "Bangladesh agriculture marketplace",
    "direct farm produce",
    "IoT farm telemetry",
    "pre-order crops",
    "organic vegetables",
    "aromatic rice",
    "agricultural escrow",
  ],
};

function firstParam(val: string | string[] | undefined): string | undefined {
  return typeof val === "string" ? val : Array.isArray(val) ? val[0] : undefined;
}

/**
 * Server Component: Fetches static Prisma-structured crop listings and URL query parameters,
 * passing them to the client presentation component without client-side useEffect fetching.
 */
export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ listings, stats }, resolvedParams] = await Promise.all([
    getMarketplaceListings(),
    searchParams,
  ]);

  const initialQuery = {
    q: firstParam(resolvedParams.q) ?? "",
    category: firstParam(resolvedParams.category) ?? "ALL",
    type: firstParam(resolvedParams.type) ?? "ALL",
    minPrice: firstParam(resolvedParams.minPrice),
    maxPrice: firstParam(resolvedParams.maxPrice),
    location: firstParam(resolvedParams.location) ?? "ALL",
    minRating: firstParam(resolvedParams.minRating),
    harvestFrom: firstParam(resolvedParams.harvestFrom) ?? "",
    harvestTo: firstParam(resolvedParams.harvestTo) ?? "",
    organic: firstParam(resolvedParams.organic) === "1",
    iot: firstParam(resolvedParams.iot) === "1",
    sort: firstParam(resolvedParams.sort) ?? "POPULARITY",
    page: firstParam(resolvedParams.page),
  };

  return (
    <MarketplaceClient
      initialListings={listings}
      stats={stats}
      initialQuery={initialQuery}
    />
  );
}
