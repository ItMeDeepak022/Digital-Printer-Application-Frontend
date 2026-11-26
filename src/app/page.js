'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Tag,
  Image as ImageIcon,
  LayoutGrid,
  Stamp,
  Trophy,
  Scissors,
  CheckCircle2,
  FileCheck2,
  Sparkles,
  ShieldCheck,
  UserCheck,
  Eye,
  X,
} from 'lucide-react';
import { apiFetch, getCachedData } from '../lib/api';
import { formatINR } from '../lib/format';
import InstantCalculator from '../components/InstantCalculator';

const DIVISION_ICONS = {
  'labels-stickers': Tag,
  'race-numbers': ImageIcon,
  'mtb-boards': LayoutGrid,
  'stamps': Stamp,
  'trophies': Trophy,
  'laser-cut': Scissors,
};

export default function HomePage() {
  const [divisions, setDivisions] = useState(() => getCachedData('/catalog/divisions')?.divisions || []);
  const [products, setProducts] = useState(() => getCachedData('/catalog/products')?.products || []);
  const [gallery, setGallery] = useState(() => getCachedData('/catalog/gallery')?.items || []);
  const [activeGalleryDiv, setActiveGalleryDiv] = useState('ALL');
  const [lightboxItem, setLightboxItem] = useState(null);

  useEffect(() => {
    Promise.all([
      apiFetch('/catalog/divisions'),
      apiFetch('/catalog/products'),
      apiFetch('/catalog/gallery'),
    ])
      .then(([dRes, pRes, gRes]) => {
        setDivisions(dRes.divisions || []);
        setProducts(pRes.products || []);
        setGallery(gRes.items || []);
      })
      .catch(() => {});
  }, []);

  const filteredGallery =
    activeGalleryDiv === 'ALL'
      ? gallery
      : gallery.filter((g) => g.division_slug === activeGalleryDiv);

  return (
    <div className="space-y-20 pb-16">
      {/* Boutique-Industrial Obsidian Hero (Echoes PRD Cover Page) */}
      <section className="relative overflow-hidden bg-obsidian text-stone-50 border-b border-white/10">
        {/* Smoothly animated geometric spheres matching PRD PDF cover */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-forest-dark/50 animate-orbFloat" />
        <div className="pointer-events-none absolute bottom-10 right-24 w-16 h-16 rounded-full bg-copper/85 hidden lg:block animate-ballFloat" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-forest-dark/40 animate-orbFloatReverse" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 animate-fadeUp">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/10 text-forest-bright text-xs font-mono tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              · SIX PRINT DIVISIONS · ONE OWNED PLATFORM
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-normal tracking-tight leading-[1.08]">
              Configure, design, proof &amp; ship{' '}
              <span className="text-forest-bright block sm:inline">
                real print work.
              </span>
            </h1>

            <p className="text-stone-300 text-base sm:text-lg max-w-2xl leading-relaxed">
              Subscription-free transactional web-to-print infrastructure. Parametric sizing without SKU bloat,
              safe-zone constrained editing, versioned proofs, and automated server-side 300 DPI PDF &amp; CSV merge output.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/studio"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-forest hover:bg-forest-bright hover:text-obsidian text-white font-semibold text-sm transition-all shadow-md"
              >
                Open Print Studio
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#calculator"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-white/25 hover:bg-white/10 text-stone-100 font-semibold text-sm transition-colors"
              >
                Instant Price Calculator
              </a>
              <Link
                href="/auth"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-copper-bright font-mono text-xs uppercase tracking-wider transition-colors"
              >
                Demo Portals →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
            {[
              { label: 'Product Divisions', value: '06', sub: 'Equal-weight print hub' },
              { label: 'Pricing Model', value: 'LIVE', sub: 'Per-order + volume tiers' },
              { label: 'Print Engine', value: '300 DPI', sub: 'PDF + PNG + CSV merge' },
              { label: 'Proof Control', value: 'v1 → vN', sub: 'Approval gate locked' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/15 bg-white/[0.04] backdrop-blur-sm p-5 hover:border-forest-bright/50 transition-colors"
              >
                <div className="font-mono text-2xl sm:text-3xl font-bold text-forest-bright">
                  {stat.value}
                </div>
                <div className="text-sm font-semibold mt-1.5 text-white">{stat.label}</div>
                <div className="text-xs text-stone-300/80 mt-0.5">{stat.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Six Product Divisions Equal-Weight Hub (§04 & §12) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-4 border-b border-stone-300">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-forest font-semibold">
            04 · Equal-Weight Product Hub
            </div>
            <h2 className="text-2xl sm:text-4xl font-normal tracking-tight mt-1">
              Six divisions{' '}
              <span className=" text-forest">without SKU bloat.</span>
            </h2>
          </div>
          <p className="text-sm text-ink-muted max-w-md">
            Each division runs on parameter-driven logic — configure exact millimetre dimensions, material, and orientation dynamically.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {divisions.map((div, idx) => {
            const Icon = DIVISION_ICONS[div.slug] || Tag;
            const prod = products.find((p) => p.division_slug === div.slug);
            return (
              <Link
                key={div.id}
                href={`/studio?division=${div.slug}`}
                className="group rounded-2xl border border-stone-300 bg-stone-50 p-6 hover:border-ink hover:-translate-y-0.5 hover:shadow-lg transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span
                      style={{ backgroundColor: `${div.accent_color}18`, color: div.accent_color }}
                      className="w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105"
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="flex items-center gap-1.5">
                      {div.supports_csv_merge === 1 && (
                        <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-copper-light text-copper font-semibold">
                          CSV Merge
                        </span>
                      )}
                      <span className="font-mono text-[11px] uppercase px-2.5 py-0.5 rounded-full bg-stone-200 text-ink-muted">
                        0{idx + 1}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-lg font-normal group-hover:text-forest transition-colors">
                    {div.name}
                  </h3>
                  <p className="text-xs font-semibold text-copper mt-1">{div.tagline}</p>
                  <p className="text-sm text-ink-muted mt-2.5 leading-relaxed">{div.description}</p>

                  {prod && (
                    <div className="mt-4 pt-3 border-t border-stone-200/80 flex flex-wrap gap-2 text-[11px] font-mono text-ink-muted">
                      <span>{prod.min_width_mm}–{prod.max_width_mm}mm W</span>
                      <span>•</span>
                      <span>{prod.dpi} DPI</span>
                      <span>•</span>
                      <span>From {formatINR(prod.min_unit_price)}/ea</span>
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-stone-200 flex items-center justify-between text-xs font-bold text-ink">
                  <span>Configure &amp; Design</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1 text-forest" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Live Instant Price Calculator (§05 & §12) */}
      <section id="calculator" className="max-w-7xl mx-auto px-4 sm:px-6">
        <InstantCalculator initialProducts={products} />
      </section>

      {/* Live Work Gallery Organized by Product Family (§12) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-copper font-semibold">
              § 12 · Live Work Gallery
            </div>
            <h2 className="text-2xl sm:text-4xl font-normal tracking-tight mt-1">
              Recent print runs{' '}
              <span className="editorial-accent text-forest">by division.</span>
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setActiveGalleryDiv('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-colors ${
                activeGalleryDiv === 'ALL'
                  ? 'bg-obsidian text-white'
                  : 'bg-stone-50 border border-stone-300 text-ink-muted hover:text-ink'
              }`}
            >
              ALL ({gallery.length})
            </button>
            {divisions.map((d) => (
              <button
                key={d.slug}
                onClick={() => setActiveGalleryDiv(d.slug)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-colors ${
                  activeGalleryDiv === d.slug
                    ? 'bg-obsidian text-white'
                    : 'bg-stone-50 border border-stone-300 text-ink-muted hover:text-ink'
                }`}
              >
                {d.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredGallery.map((item) => (
            <div
              key={item.id}
              onClick={() => setLightboxItem(item)}
              className="group cursor-pointer rounded-2xl border border-stone-300 bg-stone-50 overflow-hidden hover:border-ink hover:shadow-md transition-all"
            >
              <div
                className="w-full bg-white border-b border-stone-200 overflow-hidden"
                dangerouslySetInnerHTML={{ __html: item.preview_svg }}
              />
              <div className="p-4">
                <div className="flex items-center justify-between text-[11px] font-mono text-forest font-semibold">
                  <span>{item.division_name}</span>
                  <span>{item.client_label}</span>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <h4 className="font-normal text-base group-hover:text-forest transition-colors">
                    {item.title}
                  </h4>
                  <Eye className="w-4 h-4 text-ink-muted group-hover:text-forest" />
                </div>
                <p className="text-xs font-mono text-ink-muted mt-1">{item.specs_summary}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Platform Architecture & User Roles Summary (§03 & §06-§08) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="rounded-3xl border border-stone-300 bg-stone-50 p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <span className="w-10 h-10 rounded-xl bg-forest-light text-forest-dark flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </span>
            <h3 className="font-normal text-base">1. Design Inside the Lines</h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              Elements clamp strictly inside the safe printable zone with automatic shrink-to-fit text rules, or upload finished PDF/SVG/AI/PNG files.
            </p>
          </div>
          <div className="space-y-2">
            <span className="w-10 h-10 rounded-xl bg-copper-light text-copper flex items-center justify-center">
              <FileCheck2 className="w-5 h-5" />
            </span>
            <h3 className="font-normal text-base">2. Versioned Proof Gate</h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              Every revision (`v1`, `v2`...) is logged with timestamps. Print-ready files remain locked until the customer approves.
            </p>
          </div>
          <div className="space-y-2">
            <span className="w-10 h-10 rounded-xl bg-obsidian text-forest-bright flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </span>
            <h3 className="font-normal text-base">3. Server Print &amp; CSV Engine</h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              Generates 300 DPI PDFs with bleed &amp; crop marks, PNGs, and per-row CSV variable-data bundles in structured order folders.
            </p>
          </div>
        </div>

        {/* 3 User Roles Matrix (§03) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              role: 'Public Visitor',
              icon: Eye,
              accent: 'bg-stone-200 text-ink',
              bullets: [
                'Browse all 6 product divisions & gallery',
                'Use the live instant price calculator',
                'Configure specs & test the studio designer',
                'Register or sign in to place first order',
              ],
            },
            {
              role: 'Registered Customer',
              icon: UserCheck,
              accent: 'bg-forest-light text-forest-dark',
              bullets: [
                'Configure, design, save & order products',
                'Review proofs (v1..vN), approve or request edits',
                'Track 6-stage pipeline & download PDF invoices',
                '1-click reorder from saved designs or past jobs',
              ],
            },
            {
              role: 'Administrator',
              icon: ShieldCheck,
              accent: 'bg-copper-light text-copper',
              bullets: [
                'Run the quote-to-completed job pipeline',
                'Issue revised proof versions & download ZIPs',
                'Manage products, templates & user accounts',
                'View division reports & export Xero records',
              ],
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.role} className="rounded-2xl border border-stone-300 bg-white p-6 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${card.accent}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <h3 className="font-normal text-base">{card.role}</h3>
                </div>
                <ul className="space-y-1.5 text-xs text-ink-muted">
                  {card.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <span className="text-forest font-bold">—</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Gallery Lightbox Modal */}
      {lightboxItem && (
        <div
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 bg-obsidian/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-xl w-full rounded-3xl bg-stone-50 border border-stone-300 overflow-hidden shadow-2xl animate-fadeUp"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200">
              <div>
                <div className="text-[11px] font-mono uppercase text-forest font-semibold">
                  {lightboxItem.division_name} • {lightboxItem.client_label}
                </div>
                <h3 className="font-normal text-lg">{lightboxItem.title}</h3>
              </div>
              <button
                onClick={() => setLightboxItem(null)}
                className="p-2 rounded-xl hover:bg-stone-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              className="bg-white p-6 border-b border-stone-200"
              dangerouslySetInnerHTML={{ __html: lightboxItem.preview_svg }}
            />
            <div className="p-5 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-mono text-ink-muted">{lightboxItem.specs_summary}</span>
              <Link
                href={`/studio?division=${lightboxItem.division_slug}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-forest text-white text-xs font-semibold hover:bg-forest-dark"
              >
                Design Similar in Studio <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
