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
      { label: "Deliveries", href: "/dashboard/admin/deliveries" },
      { label: "Notifications", href: "/dashboard/admin/notifications" },
      { label: "Reviews", href: "/dashboard/admin/reviews" },
      { label: "Disputes", href: "/dashboard/admin/disputes" },
      { label: "Audit Log", href: "/dashboard/admin/audit" },
      { label: "Analytics", href: "/dashboard/admin/analytics" },
      { label: "Sustainability", href: "/dashboard/admin/sustainability" },
      { label: "Settings", href: "/dashboard/admin/settings" },
    ],
  },
  buyer: {
    label: "Buyer",
    navigation: [
      { label: "Overview", href: "/dashboard/buyer" },
      { label: "Cart", href: "/dashboard/buyer/cart" },
      { label: "Orders", href: "/dashboard/buyer/orders" },
      { label: "Addresses", href: "/dashboard/buyer/addresses" },
      { label: "Notifications", href: "/dashboard/buyer/notifications" },
      { label: "Reviews", href: "/dashboard/buyer/reviews" },
      { label: "Disputes", href: "/dashboard/buyer/disputes" },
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
      { label: "Revenue", href: "/dashboard/farmer/revenue" },
      { label: "Analytics", href: "/dashboard/farmer/analytics" },
      { label: "Notifications", href: "/dashboard/farmer/notifications" },
      { label: "Disputes", href: "/dashboard/farmer/disputes" },
      { label: "Profile", href: "/dashboard/farmer/profile" },
    ],
  },
};
