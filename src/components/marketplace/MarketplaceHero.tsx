"use client";



interface MarketplaceHeroProps {
  stats: {
    totalListings: number;
    inStockCount: number;
    preOrderCount: number;
    verifiedFarmsCount: number;
    totalTonnageAvailable: number;
  };
}

export default function MarketplaceHero({ stats }: MarketplaceHeroProps) {
  return (
    <section className="directory">
      <div>
        <h1>Marketplace</h1>
        <p>Compare prices and harvest dates across farms.</p>
      </div>
      <dl>
        <div><dt>Listings</dt><dd>{stats.totalListings}</dd></div>
        <div><dt>In Stock</dt><dd>{stats.inStockCount}</dd></div>
        <div><dt>Pre-Order</dt><dd>{stats.preOrderCount}</dd></div>
        <div><dt>Available volume</dt><dd>{stats.totalTonnageAvailable} MT</dd></div>
      </dl>
    </section>
  );
}
