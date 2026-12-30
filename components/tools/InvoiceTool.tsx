"use client";
import { useMemo, useState } from "react";
interface Item { name: string; qty: number; price: number; }
export default function InvoiceTool() {
  const [from, setFrom] = useState("Your Business"); const [to, setTo] = useState("Client Name");
  const [num, setNum] = useState("INV-001"); const [tax, setTax] = useState(0);
  const [items, setItems] = useState<Item[]>([{ name: "Service", qty: 1, price: 100 }]);
  const sub = useMemo(() => items.reduce((s, i) => s + i.qty * i.price, 0), [items]);
  const total = sub + sub * tax / 100;
  const set = (i: number, k: keyof Item, v: string) => setItems(items.map((it, j) => j === i ? { ...it, [k]: k === "name" ? v : +v || 0 } : it));
  return <div>
    <div className="card p-6 no-print">
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-medium">From<input className="input mt-1" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="text-sm font-medium">Bill to<input className="input mt-1" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <label className="text-sm font-medium">Invoice #<input className="input mt-1" value={num} onChange={(e) => setNum(e.target.value)} /></label>
        <label className="text-sm font-medium">Tax %<input type="number" className="input mt-1" value={tax} onChange={(e) => setTax(+e.target.value || 0)} /></label>
      </div>
      {items.map((it, i) => <div key={i} className="grid grid-cols-[1fr_80px_110px] gap-2 mt-3">
        <input className="input" value={it.name} onChange={(e) => set(i, "name", e.target.value)} placeholder="Item" />
        <input type="number" className="input" value={it.qty} onChange={(e) => set(i, "qty", e.target.value)} />
        <input type="number" className="input" value={it.price} onChange={(e) => set(i, "price", e.target.value)} /></div>)}
      <div className="flex gap-2 mt-4">
        <button className="btn-ghost" onClick={() => setItems([...items, { name: "", qty: 1, price: 0 }])}>+ Add item</button>
        <button className="btn" onClick={() => window.print()}>Print / Save as PDF</button>
      </div>
    </div>
    <div className="card p-8 mt-6 bg-white text-slate-900">
      <div className="flex justify-between"><div><h2 className="text-2xl font-extrabold">INVOICE</h2><p className="text-sm text-slate-500">{num}</p></div>
        <p className="font-bold">{from}</p></div>
      <p className="mt-6 text-sm text-slate-500">Bill to</p><p className="font-semibold">{to}</p>
      <table className="w-full mt-6 text-sm"><thead><tr className="border-b text-left"><th className="py-2">Item</th><th>Qty</th><th>Price</th><th className="text-right">Amount</th></tr></thead>
        <tbody>{items.map((it, i) => <tr key={i} className="border-b"><td className="py-2">{it.name}</td><td>{it.qty}</td><td>${it.price.toFixed(2)}</td><td className="text-right">${(it.qty * it.price).toFixed(2)}</td></tr>)}</tbody></table>
      <div className="text-right mt-4 text-sm space-y-1">
        <p>Subtotal: ${sub.toFixed(2)}</p><p>Tax ({tax}%): ${(sub * tax / 100).toFixed(2)}</p>
        <p className="text-lg font-extrabold">Total: ${total.toFixed(2)}</p></div>
    </div>
  </div>;
}
