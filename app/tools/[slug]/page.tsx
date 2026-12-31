import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tools, toolBySlug } from "@/lib/tools";
import WordCounter from "@/components/tools/WordCounter";
import QrTool from "@/components/tools/QrTool";
import ImageTool from "@/components/tools/ImageTool";
import PdfTool from "@/components/tools/PdfTool";
import InvoiceTool from "@/components/tools/InvoiceTool";
import AiTool from "@/components/tools/AiTool";
import { PasswordGenerator, AgeCalculator, CaseConverter, UnitConverter, PercentageCalculator } from "@/components/tools/UtilityTools";
import ToolCard from "@/components/ToolCard";
import Link from "next/link";
export function generateStaticParams() { return tools.map((t) => ({ slug: t.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const tool = toolBySlug((await params).slug);
  if (!tool) return {};
  const title = `${tool.name} Online Free`;
  return {
    title, description: `${tool.desc} Free online ${tool.name.toLowerCase()} by SmartToolz AI — fast, private, no installation.`,
    alternates: { canonical: `https://smarttoolz.site/tools/${tool.slug}` },
    openGraph: { title, description: tool.desc, url: `https://smarttoolz.site/tools/${tool.slug}`, type: "website" },
    keywords: [tool.name.toLowerCase(), `${tool.name.toLowerCase()} online`, `free ${tool.name.toLowerCase()}`, tool.category.toLowerCase(), "smarttoolz"],
  };
}
export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const tool = toolBySlug((await params).slug);
  if (!tool) notFound();
  const body =
    tool.slug === "word-counter" ? <WordCounter /> :
    tool.slug === "qr-code-generator" ? <QrTool /> :
    tool.slug === "image-compressor" ? <ImageTool mode="compress" /> :
    tool.slug === "image-converter" ? <ImageTool mode="convert" /> :
    tool.slug === "image-resizer" ? <ImageTool mode="resize" /> :
    tool.slug === "pdf-merger" ? <PdfTool mode="merge" /> :
    tool.slug === "pdf-splitter" ? <PdfTool mode="split" /> :
    tool.slug === "invoice-generator" ? <InvoiceTool /> :
    tool.slug === "password-generator" ? <PasswordGenerator /> :
    tool.slug === "age-calculator" ? <AgeCalculator /> :
    tool.slug === "case-converter" ? <CaseConverter /> :
    tool.slug === "unit-converter" ? <UnitConverter /> :
    tool.slug === "percentage-calculator" ? <PercentageCalculator /> :
    <AiTool tool={tool} />;
  const jsonLd = {
    "@context": "https://schema.org", "@type": "WebApplication",
    name: tool.name, description: tool.desc, url: `https://smarttoolz.site/tools/${tool.slug}`,
    applicationCategory: "UtilitiesApplication", operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    provider: { "@type": "Organization", name: "SmartToolz AI", url: "https://smarttoolz.site" },
  };
  const related = tools.filter((t) => t.category === tool.category && t.slug !== tool.slug).slice(0, 3);
  return <div className="max-w-4xl mx-auto px-4 py-10 sm:py-14">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    <p className="text-sm muted mb-6"><Link href="/" className="hover:underline">Home</Link> / <Link href="/tools" className="hover:underline">Tools</Link> / <span style={{ color: "#7C3AED" }} className="font-semibold">{tool.name}</span></p>
    <div className="text-center mb-8">
      <span className="inline-grid place-items-center w-20 h-20 rounded-3xl text-4xl shadow-md mb-4" style={{ background: "linear-gradient(135deg,#EFF6FF,#F5F3FF)" }}>{tool.icon}</span>
      <h1 className="text-3xl sm:text-4xl font-extrabold">{tool.name}</h1>
      <p className="muted mt-2 max-w-xl mx-auto">{tool.desc}</p>
      <div className="flex flex-wrap justify-center gap-2 mt-4 text-xs font-bold">
        <span className="px-3 py-1.5 rounded-full text-white" style={{ background: tool.kind === "client" ? "#059669" : "linear-gradient(135deg,#2563EB,#7C3AED)" }}>
          {tool.kind === "client" ? "✓ FREE" : `🤖 AI · ${tool.credits} CREDITS PER USE`}
        </span>
        <span className="px-3 py-1.5 rounded-full" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>{tool.category}</span>
        {tool.kind === "client" && <span className="px-3 py-1.5 rounded-full" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>🔒 Files never uploaded</span>}
      </div>
    </div>
    {body}
    <div className="grid sm:grid-cols-3 gap-4 mt-10 text-center">
      {[["1️⃣", tool.kind === "ai" ? "Apna text likho" : "File select karo", tool.kind === "ai" ? "Upar box mein apna topic ya text dalo." : "Apni file choose karo, wo browser mein hi rehti hai."],
        ["2️⃣", tool.kind === "ai" ? "Generate dabao" : "Settings set karo", tool.kind === "ai" ? "AI seconds mein result bana de ga." : "Quality, size ya format apni marzi se set karo."],
        ["3️⃣", "Result use karo", "Copy ya download kar ke foran istemal karo."]].map(([icon, title, desc]) => (
        <div key={title} className="card p-5"><div className="text-2xl mb-2">{icon}</div><p className="font-bold text-sm">{title}</p><p className="muted text-sm mt-1">{desc}</p></div>
      ))}
    </div>
    {related.length > 0 && <>
      <h2 className="text-2xl font-extrabold mt-14 mb-5">Related Tools</h2>
      <div className="grid sm:grid-cols-3 gap-4">{related.map((t) => <ToolCard key={t.slug} tool={t} />)}</div>
    </>}
  </div>;
}
