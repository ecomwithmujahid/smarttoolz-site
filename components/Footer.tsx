import Link from "next/link";
export default function Footer() {
  return (
    <footer className="border-t mt-20" style={{ borderColor: "var(--border)" }}>
      <div className="max-w-7xl mx-auto px-4 py-12 grid gap-8 md:grid-cols-4 text-sm">
        <div>
          <p className="font-extrabold text-base mb-2">⚡ SmartToolz AI</p>
          <p className="muted">Every Tool You Need. One Smart Platform.</p>
        </div>
        <div><p className="font-bold mb-3">Tools</p><ul className="space-y-2 muted">
          <li><Link href="/tools">All Tools</Link></li><li><Link href="/tools?cat=AI%20Tools">AI Tools</Link></li>
          <li><Link href="/tools?cat=PDF%20Tools">PDF Tools</Link></li><li><Link href="/tools?cat=Image%20Tools">Image Tools</Link></li></ul></div>
        <div><p className="font-bold mb-3">Company</p><ul className="space-y-2 muted">
          <li><Link href="/pricing">Pricing</Link></li><li><Link href="/about">About Us</Link></li><li><Link href="/contact">Contact Us</Link></li><li><Link href="/blog">Blog</Link></li><li><Link href="/dashboard">Dashboard</Link></li>
</ul></div>
        <div><p className="font-bold mb-3">Legal</p><ul className="space-y-2 muted">
          <li><Link href="/legal/privacy">Privacy Policy</Link></li><li><Link href="/legal/terms">Terms of Service</Link></li>
          <li><Link href="/legal/cookies">Cookie Policy</Link></li><li><Link href="/legal/refund">Refund Policy</Link></li></ul></div>
      </div>
      <div className="max-w-7xl mx-auto px-4 pb-8 text-xs muted flex flex-wrap gap-2 justify-between">
        <span>© {new Date().getFullYear()} SmartToolz AI · smarttoolz.site</span>
        <span>Developed by <a href="https://ecomwithmujahid.info" target="_blank" rel="noopener noreferrer" className="font-bold" style={{ color: "#7C3AED" }}>ECOM WITH MUJAHID</a></span>
      </div>
    </footer>
  );
}
