import type { Metadata } from "next";
import Link from "next/link";
import { posts } from "@/lib/blog";
export const metadata: Metadata = { title: "Blog — SmartToolz AI", description: "Guides and tips for free online tools: image compression, PDF tools, AI writing and more." };
export default function Blog() {
  return <div className="max-w-5xl mx-auto px-4 py-14">
    <h1 className="text-4xl font-extrabold">📰 Blog</h1>
    <p className="muted mt-2 mb-10">Guides and tips for using our free tools.</p>
    <div className="grid sm:grid-cols-2 gap-5">
      {posts.map((p) => (
        <Link key={p.slug} href={`/blog/${p.slug}`} className="card p-6 block hover:shadow-xl hover:-translate-y-0.5 transition">
          <p className="text-xs muted">{new Date(p.date).toLocaleDateString()} · {p.readMins} min read</p>
          <h2 className="font-extrabold text-lg mt-2">{p.title}</h2>
          <p className="text-sm muted mt-2">{p.desc}</p>
          <p className="text-sm font-semibold mt-4" style={{ color: "#7C3AED" }}>Read Guide →</p>
        </Link>
      ))}
    </div>
  </div>;
}
