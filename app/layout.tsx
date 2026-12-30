import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
export const metadata: Metadata = {
  metadataBase: new URL("https://smarttoolz.site"),
  title: { default: "SmartToolz AI — Every Tool You Need. One Smart Platform.", template: "%s | SmartToolz AI" },
  description: "Convert files, edit images, create documents and generate content with one smart platform. 22 free and AI tools.",
  openGraph: { title: "SmartToolz AI", description: "Every Tool You Need. One Smart Platform.", url: "https://smarttoolz.site", siteName: "SmartToolz AI", type: "website" },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><Header /><main className="min-h-[70vh]">{children}</main><Footer /></body></html>;
}
