import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { posts, postBySlug } from "@/lib/blog";
import { toolBySlug } from "@/lib/tools";
export function generateStaticParams() { return posts.map((p) => ({ slug: p.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const post = postBySlug((await params).slug);
  return post ? { title: post.title, description: post.desc } : {};
}
export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const post = postBySlug((await params).slug);
  if (!post) notFound();
  const tool = toolBySlug(post.toolSlug);
  const others = posts.filter((p) => p.slug !== post.slug).slice(0, 3);
  const jsonLd = { "@context": "https://schema.org", "@type": "Article", headline: post.title, description: post.desc,
    datePublished: post.date, author: { "@type": "Organization", name: "SmartToolz AI" },
    publisher: { "@type": "Organization", name: "SmartToolz AI", url: "https://smarttoolz.site" },
    mainEntityOfPage: `https://smarttoolz.site/blog/${post.slug}` };
  return <div className="max-w-3xl mx-auto px-4 py-12">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    <p className="text-sm muted mb-6"><Link href="/" className="hover:underline">Home</Link> / <Link href="/blog" className="hover:underline">Blog</Link> / <span className="font-semibold" style={{ color: "#7C3AED" }}>Guide</span></p>
    <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight">{post.title}</h1>
    <p className="muted text-sm mt-3">{new Date(post.date).toLocaleDateString()} · {post.readMins} min read · SmartToolz AI</p>
    <div className="mt-8 space-y-5 text-base leading-relaxed">
      {post.body.map((para, i) => <p key={i}>{para}</p>)}
    </div>
    {tool && <div className="card p-6 mt-10 text-center shadow-sm" style={{ borderColor: "#7C3AED", borderWidth: 2 }}>
      <div className="text-4xl mb-2">{tool.icon}</div>
      <h2 className="font-extrabold text-xl">{tool.name}</h2>
      <p className="muted text-sm mt-1 mb-5">{tool.desc}</p>
      <Link href={`/tools/${tool.slug}`} className="btn justify-center">Use This Tool Free →</Link>
    </div>}
    <h2 className="text-xl font-extrabold mt-12 mb-4">More Guides</h2>
    <div className="space-y-3">
      {others.map((p) => <Link key={p.slug} href={`/blog/${p.slug}`} className="card p-4 block hover:shadow-md transition font-semibold text-sm">{p.title} →</Link>)}
    </div>
  </div>;
}
