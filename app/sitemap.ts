import type { MetadataRoute } from "next";
import { tools } from "@/lib/tools";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://smarttoolz.site";
  const paths = ["", "/tools", "/pricing", "/legal/privacy", "/legal/terms", "/legal/cookies", "/legal/refund",
    ...tools.map((t) => `/tools/${t.slug}`)];
  return paths.map((p) => ({ url: base + p, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 }));
}
