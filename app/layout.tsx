import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
export const metadata: Metadata = {
  metadataBase: new URL("https://smarttoolz.site"),
  title: { default: "SmartToolz AI — Every Tool You Need. One Smart Platform.", template: "%s | SmartToolz AI" },
  description: "Convert files, edit images, create documents and generate content with one smart platform. 22 free and AI tools.",
  openGraph: { title: "SmartToolz AI", description: "Every Tool You Need. One Smart Platform.", url: "https://smarttoolz.site", siteName: "SmartToolz AI", type: "website" },
  verification: { google: "npIRquv0qQjjEt-j6UO3T-uhk4vqy0_4hzQkq2VnQes" },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>
    <Script src="https://www.googletagmanager.com/gtag/js?id=G-DLR1K1NF69" strategy="afterInteractive" />
    <Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-DLR1K1NF69');`}</Script>
    <Header /><main className="min-h-[70vh]">{children}</main><Footer />
  </body></html>;
}
