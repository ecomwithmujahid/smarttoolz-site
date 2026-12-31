import Link from "next/link";
import ToolSearch from "@/components/ToolSearch";
import { categories, tools } from "@/lib/tools";
const faqs = [
  ["Are the tools really free?", "Yes. File tools like the image compressor, PDF merger, QR generator and word counter run free in your browser. AI tools use credits — the Free plan includes 200 credits every month."],
  ["Are my files uploaded?", "No. Image and PDF tools process your files locally in your browser, so they never leave your device."],
  ["What do I get with Pro?", "Pro ($4.99/month) gives 2,000 AI credits monthly, larger file limits and priority features. Business ($14.99/month) gives 10,000 credits. Yearly billing saves 20%."],
  ["Do I need an account?", "Free browser tools work without an account. An account saves your favorites, activity and AI credits."],
];
export default function Home() {
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "Organization", name: "SmartToolz AI", url: "https://smarttoolz.site",
      slogan: "Every Tool You Need. One Smart Platform.",
      parentOrganization: { "@type": "Organization", name: "ECOM WITH MUJAHID", url: "https://ecomwithmujahid.info" } },
    { "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  return <div>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    <section className="text-center px-4 pt-20 pb-14" style={{ background: "linear-gradient(180deg, color-mix(in srgb,#2563EB 10%, transparent), transparent)" }}>
      <p className="font-semibold text-sm tracking-wide" style={{ color: "#7C3AED" }}>EVERY TOOL YOU NEED. ONE SMART PLATFORM.</p>
      <h1 className="text-4xl md:text-6xl font-extrabold mt-3">All Your Daily Tools,<br />Powered by <span style={{ background: "linear-gradient(135deg,#2563EB,#7C3AED)", WebkitBackgroundClip: "text", color: "transparent" }}>AI</span></h1>
      <p className="muted max-w-2xl mx-auto mt-5 text-lg">Convert files, edit images, create documents and generate content with one smart platform — {tools.length} tools, no installs.</p>
      <div className="flex gap-3 justify-center mt-8 flex-wrap">
        <Link href="/tools" className="btn">Explore Free Tools</Link>
        <Link href="/tools/ai-assistant" className="btn-ghost">Try AI Assistant</Link>
      </div>
    </section>
    <section className="max-w-7xl mx-auto px-4">
      <h2 className="text-2xl font-extrabold text-center mb-6">Find your tool</h2>
      <ToolSearch limit={8} />
      <div className="text-center mt-8"><Link href="/tools" className="btn-ghost">View all {tools.length} tools →</Link></div>
    </section>
    <section className="max-w-7xl mx-auto px-4 mt-20">
      <h2 className="text-2xl font-extrabold text-center mb-6">Categories</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => <Link key={c} href={`/tools?cat=${encodeURIComponent(c)}`} className="card p-6 hover:shadow-lg transition">
          <h3 className="font-bold text-lg">{c}</h3>
          <p className="muted text-sm mt-1">{tools.filter((t) => t.category === c).length} tools</p></Link>)}
      </div>
    </section>
    <section className="max-w-3xl mx-auto px-4 mt-20">
      <h2 className="text-2xl font-extrabold text-center mb-6">Frequently asked questions</h2>
      {faqs.map(([q, a]) => <details key={q} className="card p-5 mb-3"><summary className="font-bold cursor-pointer">{q}</summary><p className="muted mt-2 text-sm">{a}</p></details>)}
    </section>
    <section className="max-w-5xl mx-auto px-4 mt-20">
      <div className="rounded-3xl p-10 text-center text-white" style={{ background: "linear-gradient(135deg,#2563EB,#7C3AED)" }}>
        <h2 className="text-3xl font-extrabold">Start free today</h2>
        <p className="mt-2 opacity-90">200 free AI credits every month. No card required.</p>
        <Link href="/signup" className="inline-block mt-6 px-6 py-3 rounded-xl bg-white font-bold" style={{ color: "#2563EB" }}>Create free account</Link>
      </div>
    </section>
  </div>;
}
