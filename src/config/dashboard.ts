export type DashboardRole = "admin" | "buyer" | "farmer";

export type DashboardNavigationItem = {
  label: string;
  href: string;
};

export type DashboardConfig = {
  label: string;
  navigation: DashboardNavigationItem[];
};

export const dashboardConfigs: Record<DashboardRole, DashboardConfig> = {
  admin: {
    label: "Admin",
    navigation: [
      { label: "Overview", href: "/dashboard/admin" },
      { label: "Users", href: "/dashboard/admin/users" },
      { label: "Role Requests", href: "/dashboard/admin/verification-request" },
      { label: "Verifications", href: "/dashboard/admin/verifications" },
      { label: "Listings", href: "/dashboard/admin/listings" },
      { label: "Orders", href: "/dashboard/admin/orders" },
      { label: "Reviews", href: "/dashboard/admin/reviews" },
      { label: "Disputes", href: "/dashboard/admin/disputes" },
      { label: "Audit Log", href: "/dashboard/admin/audit" },
      { label: "Analytics", href: "/dashboard/admin/analytics" },
      { label: "Deliveries", href: "/dashboard/admin/deliveries" },
      { label: "AI & Knowledge", href: "/dashboard/admin/ai-knowledge" },
      { label: "Commission", href: "/dashboard/admin/settings" },
    ],
  },
  buyer: {
    label: "Buyer",
    navigation: [
      { label: "Overview", href: "/dashboard/buyer" },
      { label: "Cart", href: "/dashboard/buyer/cart" },
      { label: "Orders", href: "/dashboard/buyer/orders" },
      { label: "Reviews", href: "/dashboard/buyer/reviews" },
      { label: "Disputes", href: "/dashboard/buyer/disputes" },
      { label: "AgriAI", href: "/dashboard/buyer/agri-ai" },
      { label: "Analytics", href: "/dashboard/buyer/analytics" },
      { label: "Saved items", href: "/dashboard/buyer/saved" },
    ],
  },
  farmer: {
    label: "Farmer",
    navigation: [
      { label: "Overview", href: "/dashboard/farmer" },
      { label: "Farms", href: "/dashboard/farmer/farms" },
      { label: "Crops", href: "/dashboard/farmer/crops" },
      { label: "Listings", href: "/dashboard/farmer/listings" },
      { label: "Orders", href: "/dashboard/farmer/orders" },
      { label: "Disputes", href: "/dashboard/farmer/disputes" },
      { label: "AgriAI", href: "/dashboard/farmer/agri-ai" },
      { label: "Analytics", href: "/dashboard/farmer/analytics" },
      { label: "Profile", href: "/dashboard/farmer/profile" },
    ],
  },
};
