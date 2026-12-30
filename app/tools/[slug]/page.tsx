import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tools, toolBySlug } from "@/lib/tools";
import WordCounter from "@/components/tools/WordCounter";
import QrTool from "@/components/tools/QrTool";
import ImageTool from "@/components/tools/ImageTool";
import PdfTool from "@/components/tools/PdfTool";
import InvoiceTool from "@/components/tools/InvoiceTool";
import AiTool from "@/components/tools/AiTool";
export function generateStaticParams() { return tools.map((t) => ({ slug: t.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const tool = toolBySlug((await params).slug);
  return tool ? { title: tool.name, description: tool.desc } : {};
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
    <AiTool tool={tool} />;
  return <div className="max-w-3xl mx-auto px-4 py-14">
    <div className="text-center mb-8">
      <div className="text-5xl mb-3">{tool.icon}</div>
      <h1 className="text-4xl font-extrabold">{tool.name}</h1>
      <p className="muted mt-2">{tool.desc}</p>
      <p className="text-xs font-semibold mt-3" style={{ color: "#2563EB" }}>
        {tool.kind === "client" ? "FREE · RUNS IN YOUR BROWSER · FILES NEVER UPLOADED" : `AI TOOL · ${tool.credits} CREDITS PER USE`}
      </p>
    </div>
    {body}
  </div>;
}
