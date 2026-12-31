import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "About Us", description: "SmartToolz AI is a free online tools platform by ECOM WITH MUJAHID — image, PDF, AI writing and utility tools in one place." };
export default function About() {
  return <div className="max-w-3xl mx-auto px-4 py-14">
    <h1 className="text-4xl font-extrabold">About SmartToolz AI</h1>
    <div className="mt-8 space-y-5 leading-relaxed">
      <p><b>SmartToolz AI</b> (smarttoolz.site) is a free online tools platform where anyone can convert files, edit images, work with PDFs, generate documents and create content with AI — all in one place, without installing software.</p>
      <p>Our file tools (image compressor, PDF merger, QR generator and more) run directly in your browser, so your files never leave your device. Our AI tools help students, freelancers, shop owners and professionals write, summarize, translate and create faster.</p>
      <p>SmartToolz AI is built and maintained by <a href="https://ecomwithmujahid.info" target="_blank" rel="noopener noreferrer" className="font-bold" style={{ color: "#7C3AED" }}>ECOM WITH MUJAHID</a>, a software company based in Sahiwal, Punjab, Pakistan, offering web development, Shopify, design, WordPress, SEO and marketing services.</p>
      <p>Every Tool You Need. One Smart Platform.</p>
    </div>
    <div className="flex flex-wrap gap-3 mt-10">
      <Link href="/tools" className="btn">Explore Free Tools</Link>
      <Link href="/contact" className="btn-ghost">Contact Us</Link>
    </div>
  </div>;
}
