"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import toast from "react-hot-toast";
import { ShoppingBag, Sprout, RotateCcw } from "lucide-react";
import { Button } from "@heroui/react";
import type {
  ProductListing,
  CropCategory,
  ListingType,
  SortOption,
  CartItem,
} from "@/types/marketplace";
import { CATEGORY_LABELS } from "@/lib/marketplace-data";
import { BffError } from "@/lib/api/bff-client";
import {
  clearCart,
  getCart,
  removeCartItem,
  upsertCartItem,
} from "@/features/cart-checkout";
import { CompareDrawer } from "@/features/marketplace";
import MarketplaceHero from "./MarketplaceHero";
import MarketplaceFilters from "./MarketplaceFilters";
import ProductCard from "./ProductCard";
import ProductQuickViewModal from "./ProductQuickViewModal";
import MarketplacePagination from "./MarketplacePagination";
import CartDrawer from "./CartDrawer";

export interface InitialMarketplaceQuery {
  q?: string;
  category?: string;
  type?: string;
  minPrice?: string;
  maxPrice?: string;
  location?: string;
  minRating?: string;
  harvestFrom?: string;
  harvestTo?: string;
  organic?: boolean;
  iot?: boolean;
  sort?: string;
  page?: string;
}

interface MarketplaceClientProps {
  initialListings: ProductListing[];
  stats: {
    totalListings: number;
    inStockCount: number;
    preOrderCount: number;
    verifiedFarmsCount: number;
    totalTonnageAvailable: number;
  };
  initialQuery?: InitialMarketplaceQuery;
}

const PAGE_SIZE = 8;

const VALID_CATEGORIES = new Set<string>([
  "ALL",
  "CEREAL",
  "PULSE",
  "VEGETABLE",
  "FRUIT",
  "OILSEED",
  "SPICE",
  "TUBER",
]);

const VALID_SORTS = new Set<string>([
  "POPULARITY",
  "PRICE_ASC",
  "PRICE_DESC",
  "RATING_DESC",
  "HARVEST_DATE_ASC",
  "NEWEST",
]);

export default function MarketplaceClient({
  initialListings,
  stats,
  initialQuery,
}: MarketplaceClientProps) {
  const router = useRouter();
  const pathname = usePathname();

  // Price boundaries
  const { minPossiblePrice, maxPossiblePrice } = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    for (const item of initialListings) {
      if (item.pricePerUnit < min) min = item.pricePerUnit;
      if (item.pricePerUnit > max) max = item.pricePerUnit;
    }
    return {
      minPossiblePrice: Math.floor(min / 5) * 5 || 20,
      maxPossiblePrice: Math.ceil(max / 10) * 10 || 350,
    };
  }, [initialListings]);

  const parsedMinPrice = initialQuery?.minPrice
    ? Math.max(minPossiblePrice, Number(initialQuery.minPrice) || minPossiblePrice)
    : minPossiblePrice;
  const parsedMaxPrice = initialQuery?.maxPrice
    ? Math.min(maxPossiblePrice, Number(initialQuery.maxPrice) || maxPossiblePrice)
    : maxPossiblePrice;

  // Filter states initialized from URL query params
  const [search, setSearch] = useState(initialQuery?.q ?? "");
  const [debouncedSearch, setDebouncedSearch] = useState(initialQuery?.q ?? "");
  const [category, setCategory] = useState<CropCategory | "ALL">(
    initialQuery?.category && VALID_CATEGORIES.has(initialQuery.category)
      ? (initialQuery.category as CropCategory | "ALL")
      : "ALL"
  );
  const [listingType, setListingType] = useState<ListingType | "ALL">(
    initialQuery?.type === "IN_STOCK" || initialQuery?.type === "PRE_ORDER"
      ? initialQuery.type
      : "ALL"
  );
  const [onlyOrganic, setOnlyOrganic] = useState(Boolean(initialQuery?.organic));
  const [onlyIotVerified, setOnlyIotVerified] = useState(Boolean(initialQuery?.iot));
  const [locationFilter, setLocationFilter] = useState(
    initialQuery?.location ?? "ALL"
  );
  const [minRating, setMinRating] = useState(
    initialQuery?.minRating ? Number(initialQuery.minRating) || 0 : 0
  );
  const [harvestFrom, setHarvestFrom] = useState(
    initialQuery?.harvestFrom ?? ""
  );
  const [harvestTo, setHarvestTo] = useState(initialQuery?.harvestTo ?? "");
  const [sortBy, setSortBy] = useState<SortOption>(
    initialQuery?.sort && VALID_SORTS.has(initialQuery.sort)
      ? (initialQuery.sort as SortOption)
      : "POPULARITY"
  );
  const [currentPage, setCurrentPage] = useState(
    Math.max(1, Number.parseInt(initialQuery?.page ?? "1", 10) || 1)
  );
  const [priceRange, setPriceRange] = useState<[number, number]>([
    Math.min(parsedMinPrice, parsedMaxPrice),
    Math.max(parsedMinPrice, parsedMaxPrice),
  ]);

  // Modal, Cart & Compare states
  const [quickViewListing, setQuickViewListing] = useState<ProductListing | null>(null);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [compareItems, setCompareItems] = useState<ProductListing[]>([]);

  const mapSummaryToDrawerItems = useCallback(
    (summary: Awaited<ReturnType<typeof getCart>>): CartItem[] => {
      const listingById = new Map(initialListings.map((l) => [l.id, l]));
      return (summary.items ?? []).map((item) => {
        const matched = listingById.get(item.listingId);
        const qty = Number.parseFloat(item.quantity) || 1;
        const unitPrice = item.unitPrice.amountMinor / 100;
        const listing: ProductListing = matched ?? {
          id: item.listingId,
          title: item.title ?? item.cropName,
          slug: item.listingId,
          description: "",
          cropTypeId: item.listingId,
          cropType: {
            id: item.listingId,
            name: item.cropName,
            category: "VEGETABLE",
            standardUnit: item.unit,
          },
          farmId: item.farmId,
          farm: {
            id: item.farmId,
            name: item.farmName || "Verified Farm",
            ownerName: item.farmerName,
            location: "Bangladesh",
            district: "Bangladesh",
            division: "Bangladesh",
            acreage: "-",
            verified: true,
            organicCertified: true,
            iotEnabled: true,
            rating: 4.8,
            reviewsCount: 0,
          },
          images: [
            {
              id: `${item.listingId}-img`,
              url: item.imageUrl ?? "/crops/tomatoes.jpg",
              alt: item.cropName,
              isPrimary: true,
              order: 0,
            },
          ],
          pricePerUnit: unitPrice,
          currency: "৳",
          unit: `/${item.unit}`,
          availableQuantity: Number.parseFloat(item.availableQuantity.value) || 0,
          totalQuantity: Number.parseFloat(item.availableQuantity.value) || 0,
          minOrderQuantity: 1,
          listingType: item.listingType === "PREORDER" ? "PRE_ORDER" : "IN_STOCK",
          listingStatus: "ACTIVE",
          cropCategory: "VEGETABLE",
          harvestDate: item.expectedHarvestDate ?? "",
          estimatedDeliveryWindow: "2-4 Days",
          escrowSecured: true,
          averageRating: 4.8,
          totalReviews: 0,
          reviews: [],
          tags: [],
          createdAt: "",
          updatedAt: "",
        };

        return {
          listing,
          quantity: qty,
          totalPrice: item.lineTotal.amountMinor / 100,
        };
      });
    },
    [initialListings]
  );

  // Hydrate procurement cart for logged-in buyer accounts
  useEffect(() => {
    const controller = new AbortController();
    getCart(controller.signal)
      .then((summary) => {
        setCartItems(mapSummaryToDrawerItems(summary));
      })
      .catch(() => {
        // Guest or non-buyer session: leave drawer empty without error
      });
    return () => controller.abort();
  }, [mapSummaryToDrawerItems]);

  // Debounce text search before updating URL & filter query
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  // Sync URL query params for shareable / back-navigation state
  const syncUrl = useCallback(
    (overrides?: Partial<{
      q: string;
      category: CropCategory | "ALL";
      type: ListingType | "ALL";
      minPrice: number;
      maxPrice: number;
      location: string;
      minRating: number;
      harvestFrom: string;
      harvestTo: string;
      organic: boolean;
      iot: boolean;
      sort: SortOption;
      page: number;
    }>) => {
      const state = {
        q: overrides?.q ?? debouncedSearch,
        category: overrides?.category ?? category,
        type: overrides?.type ?? listingType,
        minPrice: overrides?.minPrice ?? priceRange[0],
        maxPrice: overrides?.maxPrice ?? priceRange[1],
        location: overrides?.location ?? locationFilter,
        minRating: overrides?.minRating ?? minRating,
        harvestFrom: overrides?.harvestFrom ?? harvestFrom,
        harvestTo: overrides?.harvestTo ?? harvestTo,
        organic: overrides?.organic ?? onlyOrganic,
        iot: overrides?.iot ?? onlyIotVerified,
        sort: overrides?.sort ?? sortBy,
        page: overrides?.page ?? currentPage,
      };

      const params = new URLSearchParams();
      if (state.q.trim()) params.set("q", state.q.trim());
      if (state.category !== "ALL") params.set("category", state.category);
      if (state.type !== "ALL") params.set("type", state.type);
      if (state.minPrice > minPossiblePrice) params.set("minPrice", String(state.minPrice));
      if (state.maxPrice < maxPossiblePrice) params.set("maxPrice", String(state.maxPrice));
      if (state.location !== "ALL") params.set("location", state.location);
      if (state.minRating > 0) params.set("minRating", String(state.minRating));
      if (state.harvestFrom) params.set("harvestFrom", state.harvestFrom);
      if (state.harvestTo) params.set("harvestTo", state.harvestTo);
      if (state.organic) params.set("organic", "1");
      if (state.iot) params.set("iot", "1");
      if (state.sort !== "POPULARITY") params.set("sort", state.sort);
      if (state.page > 1) params.set("page", String(state.page));

      const nextUrl = params.size > 0 ? `${pathname}?${params.toString()}` : pathname;
      router.replace(nextUrl, { scroll: false });
    },
    [
      debouncedSearch,
      category,
      listingType,
      priceRange,
      locationFilter,
      minRating,
      harvestFrom,
      harvestTo,
      onlyOrganic,
      onlyIotVerified,
      sortBy,
      currentPage,
      minPossiblePrice,
      maxPossiblePrice,
      pathname,
      router,
    ]
  );

  useEffect(() => {
    syncUrl();
  }, [syncUrl]);

  // Distinct available districts
  const availableLocations = useMemo(() => {
    const districts = new Set<string>();
    for (const item of initialListings) {
      if (item.farm.district) districts.add(item.farm.district);
    }
    return Array.from(districts).sort((a, b) => a.localeCompare(b));
  }, [initialListings]);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of initialListings) {
      counts[item.cropCategory] = (counts[item.cropCategory] || 0) + 1;
    }
    const categories: (CropCategory | "ALL")[] = [
      "ALL",
      "CEREAL",
      "PULSE",
      "VEGETABLE",
      "FRUIT",
      "OILSEED",
      "SPICE",
      "TUBER",
    ];
    return categories.map((cat) => ({
      id: cat,
      label: CATEGORY_LABELS[cat],
      count: cat === "ALL" ? initialListings.length : counts[cat] || 0,
    }));
  }, [initialListings]);

  // Listing type counts
  const typeCounts = useMemo(() => {
    let inStock = 0;
    let preOrder = 0;
    for (const item of initialListings) {
      if (item.listingType === "IN_STOCK") inStock++;
      if (item.listingType === "PRE_ORDER") preOrder++;
    }
    return {
      all: initialListings.length,
      inStock,
      preOrder,
    };
  }, [initialListings]);

  // Active filter check
  const hasActiveFilters = useMemo(() => {
    return (
      search.trim() !== "" ||
      category !== "ALL" ||
      listingType !== "ALL" ||
      onlyOrganic ||
      onlyIotVerified ||
      locationFilter !== "ALL" ||
      minRating > 0 ||
      harvestFrom !== "" ||
      harvestTo !== "" ||
      priceRange[0] > minPossiblePrice ||
      priceRange[1] < maxPossiblePrice
    );
  }, [
    search,
    category,
    listingType,
    onlyOrganic,
    onlyIotVerified,
    locationFilter,
    minRating,
    harvestFrom,
    harvestTo,
    priceRange,
    minPossiblePrice,
    maxPossiblePrice,
  ]);

  // Reset filters
  const handleResetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setCategory("ALL");
    setListingType("ALL");
    setOnlyOrganic(false);
    setOnlyIotVerified(false);
    setLocationFilter("ALL");
    setMinRating(0);
    setHarvestFrom("");
    setHarvestTo("");
    setPriceRange([minPossiblePrice, maxPossiblePrice]);
    setSortBy("POPULARITY");
    setCurrentPage(1);
  };

  // Filter and sort listings
  const filteredAndSortedListings = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();

    const filtered = initialListings.filter((item) => {
      if (q) {
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesCropType = item.cropType.name.toLowerCase().includes(q);
        const matchesBotanical = item.cropType.botanicalName?.toLowerCase().includes(q) || false;
        const matchesFarm = item.farm.name.toLowerCase().includes(q);
        const matchesDistrict = item.farm.district.toLowerCase().includes(q);
        const matchesTags = item.tags.some((t) => t.toLowerCase().includes(q));

        if (
          !matchesTitle &&
          !matchesCropType &&
          !matchesBotanical &&
          !matchesFarm &&
          !matchesDistrict &&
          !matchesTags
        ) {
          return false;
        }
      }

      if (category !== "ALL" && item.cropCategory !== category) {
        return false;
      }

      if (listingType !== "ALL" && item.listingType !== listingType) {
        return false;
      }

      if (item.pricePerUnit < priceRange[0] || item.pricePerUnit > priceRange[1]) {
        return false;
      }

      if (onlyOrganic && !item.organicCertified && !item.farm.organicCertified) {
        return false;
      }

      if (onlyIotVerified && !item.farm.iotEnabled) {
        return false;
      }

      if (locationFilter !== "ALL" && item.farm.district !== locationFilter) {
        return false;
      }

      if (minRating > 0 && item.averageRating < minRating) {
        return false;
      }

      if (harvestFrom && item.harvestDate < harvestFrom) {
        return false;
      }

      if (harvestTo && item.harvestDate > harvestTo) {
        return false;
      }

      return true;
    });

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case "PRICE_ASC":
          return a.pricePerUnit - b.pricePerUnit;
        case "PRICE_DESC":
          return b.pricePerUnit - a.pricePerUnit;
        case "HARVEST_DATE_ASC":
          return new Date(a.harvestDate).getTime() - new Date(b.harvestDate).getTime();
        case "RATING_DESC":
          return b.averageRating - a.averageRating || b.totalReviews - a.totalReviews;
        case "NEWEST":
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case "POPULARITY":
        default:
          return (
            b.averageRating * b.totalReviews -
            a.averageRating * a.totalReviews
          );
      }
    });
  }, [
    initialListings,
    debouncedSearch,
    category,
    listingType,
    priceRange,
    onlyOrganic,
    onlyIotVerified,
    locationFilter,
    minRating,
    harvestFrom,
    harvestTo,
    sortBy,
  ]);

  // Paginated items
  const totalPages = Math.ceil(filteredAndSortedListings.length / PAGE_SIZE);
  const safePage = totalPages > 0 ? Math.min(currentPage, totalPages) : 1;
  const pagedListings = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredAndSortedListings.slice(start, start + PAGE_SIZE);
  }, [filteredAndSortedListings, safePage]);

  // Filter change handlers that reset to page 1
  const handleSearchChange = (val: string) => {
    setSearch(val);
    setCurrentPage(1);
  };

  const handleCategoryChange = (val: CropCategory | "ALL") => {
    setCategory(val);
    setCurrentPage(1);
  };

  const handleListingTypeChange = (val: ListingType | "ALL") => {
    setListingType(val);
    setCurrentPage(1);
  };

  const handlePriceRangeChange = (val: [number, number]) => {
    setPriceRange(val);
    setCurrentPage(1);
  };

  // Compare toggle
  const handleToggleCompare = (listing: ProductListing) => {
    setCompareItems((prev) => {
      const exists = prev.some((item) => item.id === listing.id);
      if (exists) {
        return prev.filter((item) => item.id !== listing.id);
      }
      if (prev.length >= 3) {
        toast.error("You can compare up to 3 listings side-by-side.");
        return prev;
      }
      return [...prev, listing];
    });
  };

  // Quick View triggers
  const handleOpenQuickView = (listing: ProductListing) => {
    setQuickViewListing(listing);
    setIsQuickViewOpen(true);
  };

  // Add to Cart (persisted to Farmora Backend /api/v1/cart)
  const handleAddToCart = async (listing: ProductListing, qty?: number) => {
    const addQty = qty || listing.minOrderQuantity || 1;
    const existing = cartItems.find((i) => i.listing.id === listing.id);
    const targetQty = (existing?.quantity ?? 0) + addQty;

    try {
      const summary = await upsertCartItem(listing.id, String(targetQty));
      setCartItems(mapSummaryToDrawerItems(summary));

      const isPre = listing.listingType === "PRE_ORDER";
      toast.success(
        isPre
          ? `Pre-ordered ${addQty} ${listing.unit.replace("/", "")} of ${listing.title}!`
          : `Added ${addQty} ${listing.unit.replace("/", "")} of ${listing.title} to cart!`,
        {
          duration: 3500,
          icon: isPre ? "🌱" : "🛒",
        }
      );
    } catch (err) {
      if (err instanceof BffError && err.status === 401) {
        toast.error("Please sign in as a customer to add items to your cart.");
        router.push("/login?callbackUrl=/marketplace");
        return;
      }
      if (err instanceof BffError && err.status === 403) {
        toast.error("Shopping cart is available for customer accounts only.");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Could not add item to cart.");
    }
  };

  const handleRemoveCartItem = async (listingId: string) => {
    try {
      const summary = await removeCartItem(listingId);
      setCartItems(mapSummaryToDrawerItems(summary));
      toast("Item removed from cart", { icon: "🗑️" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove item.");
    }
  };

  const handleUpdateCartQuantity = async (listingId: string, newQty: number) => {
    try {
      const summary = await upsertCartItem(listingId, String(newQty));
      setCartItems(mapSummaryToDrawerItems(summary));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update quantity.");
    }
  };

  const handleClearCart = async () => {
    try {
      await clearCart();
      setCartItems([]);
      toast("Cart cleared", { icon: "🧹" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to clear cart.");
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* 1. Marketplace Hero Header */}
      <MarketplaceHero stats={stats} />

      {/* 2. Main Marketplace Content Area */}
      <main className="mx-auto w-full max-w-7xl space-y-6 px-3 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Filters Toolbar */}
        <MarketplaceFilters
          search={search}
          onSearchChange={handleSearchChange}
          category={category}
          onCategoryChange={handleCategoryChange}
          listingType={listingType}
          onListingTypeChange={handleListingTypeChange}
          priceRange={priceRange}
          onPriceRangeChange={handlePriceRangeChange}
          minPossiblePrice={minPossiblePrice}
          maxPossiblePrice={maxPossiblePrice}
          sortBy={sortBy}
          onSortChange={setSortBy}
          onlyOrganic={onlyOrganic}
          onOnlyOrganicChange={(v) => {
            setOnlyOrganic(v);
            setCurrentPage(1);
          }}
          onlyIotVerified={onlyIotVerified}
          onOnlyIotVerifiedChange={(v) => {
            setOnlyIotVerified(v);
            setCurrentPage(1);
          }}
          locationFilter={locationFilter}
          onLocationFilterChange={(v) => {
            setLocationFilter(v);
            setCurrentPage(1);
          }}
          availableLocations={availableLocations}
          minRating={minRating}
          onMinRatingChange={(v) => {
            setMinRating(v);
            setCurrentPage(1);
          }}
          harvestFrom={harvestFrom}
          onHarvestFromChange={(v) => {
            setHarvestFrom(v);
            setCurrentPage(1);
          }}
          harvestTo={harvestTo}
          onHarvestToChange={(v) => {
            setHarvestTo(v);
            setCurrentPage(1);
          }}
          totalFilteredCount={filteredAndSortedListings.length}
          totalCount={initialListings.length}
          categoryCounts={categoryCounts}
          typeCounts={typeCounts}
          onResetFilters={handleResetFilters}
          hasActiveFilters={hasActiveFilters}
        />

        {/* Product Cards Grid or Empty State */}
        {pagedListings.length > 0 ? (
          <div className="grid min-w-0 grid-cols-1 gap-4 pt-2 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4 xl:gap-6">
            {pagedListings.map((listing) => (
              <ProductCard
                key={listing.id}
                listing={listing}
                onQuickView={handleOpenQuickView}
                onAddToCart={handleAddToCart}
                isCompared={compareItems.some((c) => c.id === listing.id)}
                onToggleCompare={handleToggleCompare}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface p-12 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-full bg-accent/15 text-accent">
              <Sprout className="size-6" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-foreground">
              No matching agricultural listings found
            </h3>
            <p className="mt-1 max-w-md text-xs sm:text-sm text-muted">
              We couldn&apos;t find any crops matching your active filter criteria. Try adjusting your search query, price limit, or category selection.
            </p>
            <div className="mt-5">
              <Button
                variant="primary"
                size="sm"
                onPress={handleResetFilters}
                className="gap-2 bg-accent hover:bg-accent-hover text-accent-foreground"
              >
                <RotateCcw className="size-3.5" />
                <span>Reset All Filters</span>
              </Button>
            </div>
          </div>
        )}

        {/* Pagination */}
        <MarketplacePagination
          currentPage={safePage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredAndSortedListings.length}
          pageSize={PAGE_SIZE}
        />
      </main>

      {/* Side-by-side Compare Drawer */}
      <CompareDrawer
        items={compareItems}
        onRemove={(id) =>
          setCompareItems((prev) => prev.filter((item) => item.id !== id))
        }
        onClear={() => setCompareItems([])}
      />

      {/* Floating Cart Trigger Pill */}
      {cartItems.length > 0 && (
        <aside aria-label="Shopping Cart Trigger" className="fixed bottom-6 right-6 z-40">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="flex items-center gap-2 rounded-full border border-border bg-accent px-4 py-3 text-xs font-bold text-accent-foreground shadow-xl hover:bg-accent-hover transition-all duration-200 cursor-pointer animate-in slide-in-from-bottom"
          >
            <ShoppingBag className="size-4" />
            <span>Procurement Cart</span>
            <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-black text-foreground">
              {cartItems.length}
            </span>
          </button>
        </aside>
      )}

      {/* Quick View Modal */}
      <ProductQuickViewModal
        listing={quickViewListing}
        isOpen={isQuickViewOpen}
        onClose={() => setIsQuickViewOpen(false)}
        onAddToCart={handleAddToCart}
      />

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onRemoveItem={handleRemoveCartItem}
        onUpdateQuantity={handleUpdateCartQuantity}
        onClearCart={handleClearCart}
      />
    </div>
  );
}
