import type { Metadata, Viewport } from "next";
import "./globals.css";
import { config } from "@/lib/config";

export const metadata: Metadata = {
  title: { default: `${config.businessName} – Car Detailing & Wrapping`, template: `%s | ${config.businessName}` },
  description: "Book your car in for detailing, valeting, paint correction, ceramic coating and wraps.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0f172a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
