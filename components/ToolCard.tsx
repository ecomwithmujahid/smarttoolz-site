import Link from "next/link";
import type { Tool } from "@/lib/tools";
export default function ToolCard({ tool }: { tool: Tool }) {
  return (
    <Link href={`/tools/${tool.slug}`} className="card p-5 block hover:shadow-lg transition">
      <div className="text-3xl mb-3">{tool.icon}</div>
      <h3 className="font-bold">{tool.name}</h3>
      <p className="text-sm muted mt-1">{tool.desc}</p>
      <p className="text-xs mt-3 font-semibold" style={{ color: "#2563EB" }}>
        {tool.kind === "client" ? "Free · runs in your browser" : `AI · ${tool.credits} credits`}
      </p>
    </Link>
  );
}
