import type { Metadata } from "next";
import ToolSearch from "@/components/ToolSearch";
export const metadata: Metadata = { title: "All Tools", description: "Browse all 27 SmartToolz AI tools: AI, PDF, image, text and business tools." };
export default async function ToolsPage({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const { cat } = await searchParams;
  return <div className="max-w-7xl mx-auto px-4 py-14">
    <h1 className="text-4xl font-extrabold text-center">All Tools</h1>
    <p className="muted text-center mt-2 mb-8">Free browser tools and AI tools in one place.</p>
    <ToolSearch initialCat={cat || "All"} />
  </div>;
}
