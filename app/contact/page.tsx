import type { Metadata } from "next";
export const metadata: Metadata = { title: "Contact Us", description: "Contact SmartToolz AI support on WhatsApp or email. We reply within 1-2 business days." };
export default function Contact() {
  return <div className="max-w-3xl mx-auto px-4 py-14">
    <h1 className="text-4xl font-extrabold">Contact Us</h1>
    <p className="muted mt-3">Sawal, masla ya suggestion? Hum se rabta karo — aam tor par 1–2 business days mein jawab milta hai.</p>
    <div className="grid sm:grid-cols-2 gap-5 mt-10">
      <a href="https://wa.me/923098404808" target="_blank" rel="noopener noreferrer" className="card p-6 block hover:shadow-xl transition">
        <div className="text-4xl mb-3">📲</div>
        <h2 className="font-extrabold">WhatsApp</h2>
        <p className="muted text-sm mt-1">+92 309 8404808</p>
        <p className="text-sm font-semibold mt-3" style={{ color: "#7C3AED" }}>Chat Karo →</p>
      </a>
      <a href="mailto:Contact@ecomwithmujahid.info" className="card p-6 block hover:shadow-xl transition">
        <div className="text-4xl mb-3">✉️</div>
        <h2 className="font-extrabold">Email</h2>
        <p className="muted text-sm mt-1 break-all">Contact@ecomwithmujahid.info</p>
        <p className="text-sm font-semibold mt-3" style={{ color: "#7C3AED" }}>Email Bhejo →</p>
      </a>
    </div>
    <div className="card p-6 mt-6">
      <h2 className="font-extrabold mb-2">🏢 Company</h2>
      <p className="muted text-sm">ECOM WITH MUJAHID<br />Sahiwal, Punjab, Pakistan<br />
      <a href="https://ecomwithmujahid.info" target="_blank" rel="noopener noreferrer" className="font-semibold" style={{ color: "#7C3AED" }}>ecomwithmujahid.info</a></p>
    </div>
  </div>;
}
