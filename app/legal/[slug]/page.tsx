import type { Metadata } from "next";
import { notFound } from "next/navigation";
const pages: Record<string, { title: string; body: string[] }> = {
  privacy: { title: "Privacy Policy", body: [
    "SmartToolz AI (smarttoolz.site) respects your privacy. File tools such as the image compressor, PDF merger and QR generator process your files locally in your browser; they are not uploaded to our servers.",
    "If you create an account, we store your email, plan, AI credits, favorites and activity so the service can work. AI tool inputs are sent to our AI provider only to generate your result and are not sold.",
    "We use Google Analytics to understand how visitors use the site, and we may show advertising through Google AdSense. Google and its partners may use cookies to serve ads based on your visits to this and other websites. You can opt out of personalized advertising in Google Ads Settings (adssettings.google.com).",
    "We do not sell personal data. You may request export or deletion of your account data by contacting the site owner."] },
  terms: { title: "Terms of Service", body: [
    "By using SmartToolz AI you agree to use the tools lawfully and not to abuse the service, attempt to bypass limits, or submit content you do not have rights to.",
    "Free and paid plans include monthly AI credits as described on the pricing page. Paid plans activate only after a verified payment.",
    "The service is provided as-is. Always keep copies of important files and review AI-generated content before relying on it."] },
  cookies: { title: "Cookie Policy", body: [
    "We use essential cookies/local storage for sign-in and theme preference. Analytics and advertising cookies, if enabled, are used only with your consent.",
    "You can clear cookies in your browser at any time; some features such as staying signed in may stop working."] },
  refund: { title: "Refund Policy", body: [
    "If a paid plan was charged in error or the service was unavailable for a sustained period, contact the site owner within 14 days of the charge for a review.",
    "Credits already consumed and partial months are generally not refundable. Approved refunds are returned to the original payment method."] },
};
export function generateStaticParams() { return Object.keys(pages).map((slug) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = pages[(await params).slug];
  return p ? { title: p.title } : {};
}
export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = pages[(await params).slug];
  if (!p) notFound();
  return <div className="max-w-3xl mx-auto px-4 py-16">
    <h1 className="text-4xl font-extrabold mb-2">{p.title}</h1>
    <p className="muted text-sm mb-8">Last updated: 30 December 2026 · smarttoolz.site</p>
    {p.body.map((para, i) => <p key={i} className="muted leading-7 mb-5">{para}</p>)}
  </div>;
}
