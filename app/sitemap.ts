import type { MetadataRoute } from "next";
import { tools } from "@/lib/tools";
import { posts } from "@/lib/blog";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://smarttoolz.site";
  const paths = ["", "/tools", "/pricing", "/about", "/contact", "/legal/privacy", "/legal/terms", "/legal/cookies", "/legal/refund",
    ...tools.map((t) => `/tools/${t.slug}`), "/blog", ...posts.map((p) => `/blog/${p.slug}`)];
  return paths.map((p) => ({ url: base + p, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 }));
}
