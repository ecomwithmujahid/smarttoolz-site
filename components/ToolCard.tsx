import Link from "next/link";
import type { Tool } from "@/lib/tools";
export default function ToolCard({ tool }: { tool: Tool }) {
  return (
    <Link href={`/tools/${tool.slug}`} className="card p-5 block hover:shadow-xl hover:-translate-y-0.5 transition group">
      <div className="flex items-start justify-between">
        <span className="w-12 h-12 rounded-2xl grid place-items-center text-2xl shadow-sm" style={{ background: "linear-gradient(135deg,#EFF6FF,#F5F3FF)" }}>{tool.icon}</span>
        <span className="text-xs font-bold px-2 py-1 rounded-full text-white" style={{ background: tool.kind === "client" ? "#059669" : "linear-gradient(135deg,#2563EB,#7C3AED)" }}>
          {tool.kind === "client" ? "FREE" : `AI · ${tool.credits} cr`}
        </span>
      </div>
      <h3 className="font-bold mt-4">{tool.name}</h3>
      <p className="text-sm muted mt-1 line-clamp-2">{tool.desc}</p>
      <p className="text-sm mt-4 font-semibold" style={{ color: "#7C3AED" }}>Use Tool <span className="inline-block transition group-hover:translate-x-1">→</span></p>
    </Link>
  );
}
