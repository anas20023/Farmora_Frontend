import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { LocaleProvider } from "@/lib/i18n";
import GlobalTranslationLayer from "@/components/common/GlobalTranslationLayer";

export const metadata: Metadata = {
  title: "Farmora · Direct Agriculture Marketplace & Farm Verification",
  description: "Direct-to-buyer agricultural commerce powered by verified farms, crop cycle tracking, harvest pre-orders, and AgriAI guidance.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <LocaleProvider>
          <GlobalTranslationLayer />
          {children}
          <Toaster position="top-right" />
        </LocaleProvider>
      </body>
    </html>
  );
}
