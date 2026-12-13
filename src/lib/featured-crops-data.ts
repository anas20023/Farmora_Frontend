import type { CropItem, FeaturedCropsSectionData } from "@/types/crops";

function resolveApiBase(): string {
  const raw = (
    process.env.BACKEND_API_URL ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    "http://localhost:5000/api/v1"
  )
    .trim()
    .replace(/\/+$/, "");
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Invalid backend API protocol");
    }
    const normalized = parsed.toString().replace(/\/+$/, "");
    return normalized.endsWith("/api/v1")
      ? normalized
      : `${normalized}/api/v1`;
  } catch {
    return "http://localhost:5000/api/v1";
  }
}

/**
 * Server-side data provider for the Farmora Featured Crops & Pre-Orders section.
 * Fetches live active listings from Farmora Backend when available so Pre-Order / Add-to-Cart
 * works against real PostgreSQL listing UUIDs, falling back to showcase data offline.
 */
export async function getFeaturedCropsData(): Promise<FeaturedCropsSectionData> {
  const fallbackCrops: CropItem[] = [
      {
        id: "lst-tomatoes-bogura",
        title: "Vine-Ripened Organic Tomatoes",
        location: "Bogura Valley • Plot B-4",
        stage: {
          label: "Fruit Maturation",
          dotColor: "bg-[#d97706]",
          textColor: "text-[#78350f] dark:text-amber-300",
        },
        price: 65,
        unit: "/kg",
        currency: "৳",
        harvestDate: "Harvest: Nov 28",
        preorderedAmount: "1,420 kg",
        progressPercent: 71,
        countdownDays: 6,
        countdownText: "Harvest countdown: 6 days remaining",
        image: "/crops/tomatoes.jpg",
        season: "Rabi / Winter 2025",
        farmName: "Bogura Valley Organic Estates",
        totalAllocation: "2,000 kg",
        escrowGuaranteed: true,
      },
      {
        id: "lst-miniket-rice-dinajpur",
        title: "Premium Miniket Aromatic Rice",
        location: "Sonargaon Heritage • Plot A-1",
        stage: {
          label: "Grain Filling",
          dotColor: "bg-[#b45309]",
          textColor: "text-[#78350f] dark:text-amber-300",
        },
        price: 78,
        unit: "/kg",
        currency: "৳",
        harvestDate: "Harvest: Dec 12",
        preorderedAmount: "4,800 kg",
        progressPercent: 85,
        countdownDays: 20,
        countdownText: "Harvest countdown: 20 days remaining",
        image: "/crops/rice.jpg",
        season: "Rabi / Winter 2025",
        farmName: "Sonargaon Heritage Paddy Farms",
        totalAllocation: "5,650 kg",
        escrowGuaranteed: true,
      },
      {
        id: "lst-cauliflower-rangpur",
        title: "Fresh Winter Cauliflower & Broccoli",
        location: "Bogura Agro • Sector 3",
        stage: {
          label: "Ready to Cut",
          dotColor: "bg-[#10b981]",
          textColor: "text-[#065f46] dark:text-emerald-300",
        },
        price: 45,
        unit: "/piece",
        currency: "৳",
        harvestDate: "Harvest: Nov 22",
        preorderedAmount: "2,150 pcs",
        progressPercent: 92,
        countdownDays: 2,
        countdownText: "Harvest countdown: 2 days remaining",
        image: "/crops/cauliflower.jpg",
        season: "Rabi / Winter 2025",
        farmName: "Bogura Agro Horticultural Project",
        totalAllocation: "2,340 pcs",
        escrowGuaranteed: true,
      },
      {
        id: "lst-bell-peppers-cumilla",
        title: "Hydroponic Sweet Bell Peppers",
        location: "Barind Orchards • Bay H-2",
        stage: {
          label: "Flowering & Setting",
          dotColor: "bg-[#d97706]",
          textColor: "text-[#78350f] dark:text-amber-300",
        },
        price: 120,
        unit: "/kg",
        currency: "৳",
        harvestDate: "Harvest: Dec 05",
        preorderedAmount: "650 kg",
        progressPercent: 54,
        countdownDays: 13,
        countdownText: "Harvest countdown: 13 days remaining",
        image: "/crops/bell-peppers.jpg",
        season: "Rabi / Winter 2025",
        farmName: "Barind High-Tech Orchards",
        totalAllocation: "1,200 kg",
        escrowGuaranteed: true,
      },
    ];

  let crops: CropItem[] = fallbackCrops;
  const fallbackImages = [
    "/crops/tomatoes.jpg",
    "/crops/rice.jpg",
    "/crops/cauliflower.jpg",
    "/crops/bell-peppers.jpg",
  ];

  try {
    const res = await fetch(`${resolveApiBase()}/marketplace/listings?limit=4`, {
      next: { revalidate: 300, tags: ["public-marketplace-listings"] },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: Record<string, any>[] };
      if (Array.isArray(json.data) && json.data.length > 0) {
        crops = json.data.slice(0, 4).map((item, idx) => {
          const unit = String(item.unit ?? "kg").replace(/^\//, "");
          const avail = Number(item.availableQuantity ?? 0) || 0;
          const total = Number(item.listedQuantity ?? avail) || avail || 100;
          const booked = Math.max(0, total - avail);
          const pct = total > 0 ? Math.min(98, Math.max(15, Math.round((booked / total) * 100))) : 50;
          const isPre = item.listingType === "PRE_ORDER";
          const primaryImg =
            item.images?.[0]?.imageUrl ??
            item.images?.[0]?.url ??
            fallbackImages[idx % fallbackImages.length];

          return {
            id: String(item.id),
            title: String(item.title ?? "Fresh Harvest"),
            location: String(item.farm?.locationName ?? "Bangladesh"),
            stage: isPre
              ? {
                  label: "Pre-Order Active",
                  dotColor: "bg-[#d97706]",
                  textColor: "text-[#78350f] dark:text-amber-300",
                }
              : {
                  label: "Harvested • Ready",
                  dotColor: "bg-[#10b981]",
                  textColor: "text-[#065f46] dark:text-emerald-300",
                },
            price: Number(item.pricePerUnit ?? 0) || 0,
            unit: `/${unit}`,
            currency: "৳",
            harvestDate: item.expectedHarvestDate
              ? `Harvest: ${String(item.expectedHarvestDate)}`
              : "In Stock Now",
            preorderedAmount: `${avail} ${unit} avail`,
            progressPercent: pct,
            countdownDays: isPre ? 14 : 0,
            countdownText: isPre
              ? `Pre-order allocation open (${avail} ${unit} left)`
              : `Ready for immediate dispatch (${avail} ${unit} left)`,
            image: primaryImg,
            season: "Rabi / Winter 2025",
            farmName: String(item.farm?.name ?? "Verified Farm"),
            totalAllocation: `${total} ${unit}`,
            escrowGuaranteed: true,
          };
        });
      }
    }
  } catch {
    // Keep fallbackCrops cleanly if backend is offline
  }

  return {
    overline: "ADVANCE ALLOCATION MARKETPLACE",
    title: "Featured Crops & Pre-Orders",
    description:
      "Lock in peak freshness days before harvest. Guaranteed transparent pricing with funds held securely in BDT escrow until delivery.",
    filterLabel: "Filter Season:",
    currentSeason: "Rabi / Winter 2025",
    seasons: [
      { id: "rabi-2025", label: "Rabi / Winter 2025", isActive: true },
      { id: "kharif-1-2025", label: "Kharif-1 / Summer 2025", isActive: false },
      { id: "kharif-2-2025", label: "Kharif-2 / Monsoon 2025", isActive: false },
    ],
    crops,
  };
}
