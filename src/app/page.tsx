'use client';

import React, { useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { loadStripe } from '@stripe/stripe-js';

const CONFIG = {
  SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL!,
  SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  STRIPE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_STRIPE_PK!,
  MOCK_PAYMENT: (process.env.NEXT_PUBLIC_MOCK_PAYMENT ?? 'true') === 'true',
};

const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
async function startStripeCheckout(sessionId: string) {
  const stripe = await loadStripe(CONFIG.STRIPE_PUBLISHABLE_KEY);
  if (!stripe) throw new Error('Stripe failed to load');
  await stripe.redirectToCheckout({ sessionId });
}

// --- Mock data（上线后换成 Supabase 查询） ---
type Photographer = {
  id: string; name: string; city: string; country: string;
  priceMin: number; priceMax: number; rating: number;
  styles: string[]; cover: string; slots: string[];
  connectedAccountId?: string; // Stripe Connect 账号（可选）
};
const PHOTOGRAPHERS: Photographer[] = [
  { id:'p1', name:'Camille Dupont', city:'Paris', country:'FR', priceMin:120, priceMax:260, rating:4.8, styles:['Street','Portrait','Lifestyle'], cover:'linear-gradient(135deg,#ffdee9 0%,#b5fffc 100%)', slots:['2025-10-28 10:00','2025-10-29 16:00']},
  { id:'p2', name:'Luca Romano',   city:'Rome',  country:'IT', priceMin:100, priceMax:220, rating:4.7, styles:['Editorial','Couple','Travel'], cover:'linear-gradient(135deg,#FAD0C4 0%,#FFD1FF 100%)', slots:['2025-10-30 09:00','2025-11-01 18:00']},
  { id:'p3', name:'Aiko Tanaka',    city:'Tokyo', country:'JP', priceMin:140, priceMax:300, rating:4.9, styles:['Night','Street','Fashion'], cover:'linear-gradient(135deg,#A1C4FD 0%,#C2E9FB 100%)', slots:['2025-10-31 19:00','2025-11-02 07:00']},
  { id:'p4', name:'Noah Smith',     city:'New York', country:'US', priceMin:150, priceMax:320, rating:4.6, styles:['Urban','Portrait','Proposal'], cover:'linear-gradient(135deg,#FBC2EB 0%,#A6C1EE 100%)', slots:['2025-10-28 17:30','2025-10-29 11:00']},
];
const ALL_CITIES = Array.from(new Set(PHOTOGRAPHERS.map(p => p.city)));
const ALL_STYLES = Array.from(new Set(PHOTOGRAPHERS.flatMap(p => p.styles))).sort();

const Badge: React.FC<React.PropsWithChildren> = ({ children }) => (
  <span className="inline-flex items-center rounded-full border border-black/10 px-2 py-0.5 text-xs text-black/70">{children}</span>
);
const SectionTitle: React.FC<{title: string; subtitle?: string}> = ({ title, subtitle }) => (
  <div className="mx-auto max-w-5xl text-center">
    <h2 className="text-2xl md:text-3xl font-semibold tracking-tight">{title}</h2>
    {subtitle && <p className="mt-2 text-sm md:text-base text-black/60">{subtitle}</p>}
  </div>
);
const Header: React.FC = () => (
  <header className="sticky top-0 z-30 w-full backdrop-blur supports-[backdrop-filter]:bg-white/60 bg-white/70 border-b border-black/10">
    <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-fuchsia-400 to-cyan-400" />
        <span className="font-bold tracking-tight text-lg">Memora</span>
        <Badge>AI Travel Photographers</Badge>
      </div>
      <nav className="hidden md:flex items-center gap-6 text-sm text-black/70">
        <a href="#explore" className="hover:text-black">Explore</a>
        <a href="#how" className="hover:text-black">How it works</a>
        <a href="#cities" className="hover:text-black">Cities</a>
      </nav>
      <button className="rounded-xl bg-black text-white text-sm px-3 py-1.5 hover:opacity-90">Sign in</button>
    </div>
  </header>
);

function PhotographerCard({ p, onBook }: { p: Photographer; onBook: (p: Photographer)=>void }) {
  return (
    <div className="rounded-2xl border border-black/10 overflow-hidden shadow-sm bg-white">
      <div className="h-40 w-full" style={{ background: p.cover }} />
      <div className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-lg">{p.name}</h3>
            <p className="text-sm text-black/60">{p.city}, {p.country}</p>
          </div>
          <div className="text-right">
            <div className="text-sm text-black/60">from</div>
            <div className="text-xl font-semibold">${p.priceMin}<span className="text-sm font-normal text-black/60">/hr</span></div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {p.styles.slice(0, 3).map(s => <Badge key={s}>{s}</Badge>)}
          <Badge>★ {p.rating}</Badge>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <button onClick={() => onBook(p)} className="rounded-xl bg-black text-white px-4 py-2 text-sm hover:opacity-90">Book</button>
          <a className="text-sm text-black/70 hover:text-black" href="#">View portfolio →</a>
        </div>
      </div>
    </div>
  );
}

function BookingModal({ open, onClose, photographer }: { open: boolean; onClose: ()=>void; photographer: Photographer | null }) {
  const [dateTime, setDateTime] = useState(photographer?.slots?.[0] ?? '');
  const [hours, setHours] = useState(2);
  const [loading, setLoading] = useState(false);
  if (!open || !photographer) return null;

  const base = Math.max(photographer.priceMin, 60);
  const total = base * hours;

  async function createBooking() {
    // TODO: 改成 supabase 或 /api/bookings
    return { id: `mock_${Date.now()}`, photographer_id: photographer.id, start_time: dateTime, hours, total, city: photographer.city };
  }

  async function handleConfirm() {
    try {
      setLoading(true);
      const booking = await createBooking();

      if (CONFIG.MOCK_PAYMENT) {
        alert(`Mock booking for ${photographer.name} at ${dateTime}, ${hours}h, total $${total}.`);
        onClose(); return;
      }

      // 真实支付：向后端请求 Stripe Checkout Session
      const res = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: booking.id,
          amount: total,
          currency: 'usd',
          photographerId: photographer.id,
          connectedAccountId: photographer.connectedAccountId || null, // 可选
          description: `Memora booking • ${photographer.name} • ${dateTime} • ${hours}h`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to create session');
      await startStripeCheckout(data.sessionId);
    } catch (e: any) {
      alert(`Failed: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-xl font-semibold">Book {photographer.name}</h3>
            <p className="text-sm text-black/60">{photographer.city} • Hourly ${base}</p>
          </div>
          <button onClick={onClose} className="text-black/60 hover:text-black">✕</button>
        </div>

        <div className="mt-4 grid gap-4">
          <label className="grid gap-1">
            <span className="text-sm text-black/70">Choose a slot</span>
            <select className="rounded-xl border border-black/15 px-3 py-2" value={dateTime} onChange={(e) => setDateTime(e.target.value)}>
              {photographer.slots.map(s => (<option key={s} value={s}>{s}</option>))}
            </select>
          </label>

          <label className="grid gap-1">
            <span className="text-sm text-black/70">Duration (hours)</span>
            <input type="number" min={1} max={8} value={hours} onChange={(e)=>setHours(Number(e.target.value) || 1)} className="rounded-xl border border-black/15 px-3 py-2" />
          </label>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <div className="text-black/70">Estimated total</div>
          <div className="text-2xl font-semibold">${total.toFixed(0)}</div>
        </div>

        <button onClick={handleConfirm} disabled={loading} className="mt-6 w-full rounded-xl bg-black text-white py-3 hover:opacity-90 disabled:opacity-50">
          {loading ? 'Processing...' : (CONFIG.MOCK_PAYMENT ? 'Confirm (Mock)' : 'Confirm & Pay')}
        </button>
      </div>
    </div>
  );
}

export default function Page() {
  const [city, setCity] = useState('');
  const [maxPrice, setMaxPrice] = useState(300);
  const [style, setStyle] = useState('');
  const [query, setQuery] = useState('');
  const [booking, setBooking] = useState<{open: boolean; photographer: Photographer | null}>({ open: false, photographer: null });

  const filtered = useMemo(() => {
    return PHOTOGRAPHERS.filter(p => {
      const q = query.trim().toLowerCase();
      const matchQ = !q || p.name.toLowerCase().includes(q) || p.styles.some(s => s.toLowerCase().includes(q));
      const matchCity = !city || p.city === city;
      const matchPrice = p.priceMin <= maxPrice;
      const matchStyle = !style || p.styles.includes(style);
      return matchQ && matchCity && matchPrice && matchStyle;
    });
  }, [city, maxPrice, style, query]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-slate-50 text-slate-900">
      <Header />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-black/10">
        <div className="mx-auto max-w-6xl px-4 py-16 md:py-24 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <h1 className="text-3xl md:text-5xl font-semibold leading-tight tracking-tight">
              Book the right <span className="bg-gradient-to-r from-fuchsia-500 to-cyan-500 bg-clip-text text-transparent">photographer</span>, powered by AI.
            </h1>
            <p className="mt-4 text-base md:text-lg text-black/70">
              Instantly discover local creators by city, style, date and budget. Compare portfolios and book in minutes.
            </p>
            <div className="mt-6 flex gap-3">
              <a href="#explore" className="rounded-xl bg-black text-white px-5 py-3 text-sm md:text-base hover:opacity-90">Find photographers</a>
              <a href="#how" className="rounded-xl border border-black/15 px-5 py-3 text-sm md:text-base hover:bg-black/5">How it works</a>
            </div>
          </div>
          <div className="relative h-64 md:h-80 rounded-3xl shadow-xl border border-black/10 overflow-hidden">
            <div className="absolute inset-0" style={{ background: 'linear-gradient(120deg,#e0c3fc 0%,#8ec5fc 100%)' }} />
            <div className="absolute bottom-0 right-0 m-6 rounded-2xl bg-white/80 backdrop-blur p-4 text-sm shadow">
              <div className="font-semibold">AI Match Preview</div>
              <div className="text-black/60">Top styles: Street • Portrait • Lifestyle</div>
            </div>
          </div>
        </div>
      </section>

      {/* Search */}
      <section id="explore" className="mx-auto max-w-6xl px-4 py-10">
        <SectionTitle title="Search & Filter" subtitle="Pick a city, style and budget to see best matches." />
        <div className="mt-6 grid md:grid-cols-5 gap-3">
          <select value={city} onChange={(e)=>setCity(e.target.value)} className="rounded-xl border border-black/15 px-3 py-2">
            <option value="">All cities</option>
            {ALL_CITIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={style} onChange={(e)=>setStyle(e.target.value)} className="rounded-xl border border-black/15 px-3 py-2">
            <option value="">All styles</option>
            {ALL_STYLES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <label className="flex items-center gap-3 rounded-xl border border-black/15 px-3 py-2">
            <span className="text-sm text-black/70">Max $/hr</span>
            <input type="range" min={80} max={350} step={10} value={maxPrice} onChange={(e)=>setMaxPrice(Number(e.target.value))} className="w-full" />
            <span className="w-12 text-right">{maxPrice}</span>
          </label>
          <input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search by name or style" className="rounded-xl border border-black/15 px-3 py-2" />
          <button className="rounded-xl bg-black text-white px-4 py-2 hover:opacity-90">Apply</button>
        </div>

        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(p => (
            <PhotographerCard key={p.id} p={p} onBook={(pp)=>setBooking({ open: true, photographer: pp })} />
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full text-center text-black/60 border border-dashed border-black/20 rounded-2xl p-10">
              No results. Try widening your filters.
            </div>
          )}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-4 py-16 border-t border-black/10">
        <SectionTitle title="How it works" />
        <div className="mt-8 grid md:grid-cols-3 gap-6">
          {[
            { t: 'Tell us what you want', d: 'City, date, budget and the vibe you love.' },
            { t: 'Get AI-curated matches', d: 'We compare your preferences with portfolios and availability.' },
            { t: 'Book & pay securely', d: 'Reserve a slot, pay online, receive confirmation in minutes.' },
          ].map((s, i) => (
            <div key={i} className="rounded-2xl border border-black/10 bg-white p-6 shadow-sm">
              <div className="text-3xl font-semibold">{i+1}</div>
              <div className="mt-2 text-lg font-semibold">{s.t}</div>
              <div className="mt-1 text-black/60">{s.d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Cities */}
      <section id="cities" className="mx-auto max-w-6xl px-4 py-16 border-t border-black/10">
        <SectionTitle title="Pilot cities" subtitle="Paris • Rome • Tokyo • New York (extensible)" />
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
          {['Paris','Rome','Tokyo','New York'].map((c) => (
            <div key={c} className="rounded-2xl border border-black/10 bg-white p-6 text-center shadow-sm">
              <div className="mx-auto h-16 w-full rounded-xl" style={{background:'linear-gradient(120deg,#f6d365 0%,#fda085 100%)'}} />
              <div className="mt-3 font-medium">{c}</div>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-black/10">
        <div className="mx-auto max-w-6xl px-4 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-sm text-black/60">© {new Date().getFullYear()} Memora. All rights reserved.</div>
          <div className="flex gap-5 text-sm text-black/60">
            <a href="#">Terms</a>
            <a href="#">Privacy</a>
            <a href="#">Support</a>
          </div>
        </div>
      </footer>

      {/* Dev checklist */}
      <section className="mx-auto max-w-6xl px-4 py-10 border-t border-black/10">
        <SectionTitle title="Integration checklist (dev)" />
        <ul className="mt-4 list-disc pl-6 text-sm text-black/70 space-y-1">
          <li>把 <code>.env.local</code> 改成你的 Supabase/Stripe。</li>
          <li>设置 <code>NEXT_PUBLIC_MOCK_PAYMENT=false</code> 走 Stripe 沙箱。</li>
          <li>上线前：把摄影师数据改为 Supabase 查询；配置 RLS + Storage 签名上传。</li>
        </ul>
      </section>

      <BookingModal open={booking.open} photographer={booking.photographer} onClose={() => setBooking({ open: false, photographer: null })} />
    </div>
  );
}
