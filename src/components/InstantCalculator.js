'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calculator, ArrowRight, Percent, Ruler, TrendingDown, Check } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatINR } from '../lib/format';

/**
 * Live Instant Price Calculator (PRD §05 & §12).
 * Real-time Indian Rupee (₹) pricing, proportional dimension preview,
 * and automatic volume-discount tiers without quote forms.
 */
export default function InstantCalculator({ initialProducts = [] }) {
  const [products, setProducts] = useState(initialProducts);
  const [selectedSlug, setSelectedSlug] = useState(initialProducts[0]?.slug || 'custom-vinyl-sticker');
  const [widthMm, setWidthMm] = useState(90);
  const [heightMm, setHeightMm] = useState(55);
  const [orientation, setOrientation] = useState('landscape');
  const [materialId, setMaterialId] = useState('');
  const [quantity, setQuantity] = useState(100);
  const [pricing, setPricing] = useState(null);

  useEffect(() => {
    if (initialProducts.length > 0) {
      setProducts(initialProducts);
      if (!materialId && initialProducts[0]) {
        const p = initialProducts[0];
        setSelectedSlug(p.slug);
        setWidthMm(p.default_width_mm);
        setHeightMm(p.default_height_mm);
        setMaterialId(p.materials?.[0]?.id || '');
      }
      return;
    }

    apiFetch('/catalog/products')
      .then((d) => {
        const list = d.products || [];
        setProducts(list);
        if (list.length > 0) {
          const p = list[0];
          setSelectedSlug(p.slug);
          setWidthMm(p.default_width_mm);
          setHeightMm(p.default_height_mm);
          setMaterialId(p.materials?.[0]?.id || '');
        }
      })
      .catch(() => {});
  }, [initialProducts]);

  const activeProduct = products.find((p) => p.slug === selectedSlug) || products[0];

  useEffect(() => {
    if (!activeProduct) return;
    setWidthMm(activeProduct.default_width_mm);
    setHeightMm(activeProduct.default_height_mm);
    setOrientation('landscape');
    setMaterialId(activeProduct.materials?.[0]?.id || '');
  }, [selectedSlug]);

  function handleOrientationSwitch(nextOri) {
    setOrientation(nextOri);
    if (!activeProduct) return;
    if (nextOri === 'portrait' && widthMm > heightMm) {
      setWidthMm(heightMm);
      setHeightMm(widthMm);
    } else if (nextOri === 'landscape' && heightMm > widthMm) {
      setWidthMm(heightMm);
      setHeightMm(widthMm);
    } else if (nextOri === 'square') {
      const side = Math.round((widthMm + heightMm) / 2);
      setWidthMm(side);
      setHeightMm(side);
    }
  }

  useEffect(() => {
    if (!activeProduct) return;
    const timer = setTimeout(() => {
      apiFetch('/catalog/price', {
        method: 'POST',
        body: {
          productId: activeProduct.id,
          widthMm,
          heightMm,
          orientation,
          materialId,
          quantity,
        },
      })
        .then((d) => setPricing(d.pricing))
        .catch(() => {});
    }, 100);
    return () => clearTimeout(timer);
  }, [activeProduct, widthMm, heightMm, orientation, materialId, quantity]);

  if (!activeProduct) return null;

  const visW = pricing?.widthMm || widthMm;
  const visH = pricing?.heightMm || heightMm;
  const tiers = activeProduct.discountTiers || [];

  return (
    <div className="rounded-3xl border border-stone-300 bg-stone-50 p-6 sm:p-8 shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-stone-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-forest text-white flex items-center justify-center shadow-sm">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-widest text-forest font-semibold">
              § 05 · Instant Pricing Engine
            </div>
            <h3 className="font-normal text-xl leading-tight">
              Configure size &amp; quantity —{' '}
              <span className="editorial-accent text-forest text-xl">zero quote forms.</span>
            </h3>
          </div>
        </div>
        <span className="text-[11px] px-3 py-1 rounded-full bg-copper-light text-copper font-semibold border border-copper/20">
          INR (₹) • GST INCLUSIVE
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 mt-6 items-start">
        {/* Left Controls */}
        <div className="lg:col-span-7 space-y-5">
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-ink-muted mb-1.5">
              1. Select Parametric Product Family
            </label>
            <select
              value={selectedSlug}
              onChange={(e) => setSelectedSlug(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-forest transition-colors"
            >
              {products.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.division_name} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] uppercase text-ink-muted mb-1">
                Width ({activeProduct.min_width_mm}–{activeProduct.max_width_mm}mm)
              </label>
              <input
                type="number"
                min={activeProduct.min_width_mm}
                max={activeProduct.max_width_mm}
                value={widthMm}
                onChange={(e) => setWidthMm(Number(e.target.value))}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-forest"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase text-ink-muted mb-1">
                Height ({activeProduct.min_height_mm}–{activeProduct.max_height_mm}mm)
              </label>
              <input
                type="number"
                min={activeProduct.min_height_mm}
                max={activeProduct.max_height_mm}
                value={heightMm}
                onChange={(e) => setHeightMm(Number(e.target.value))}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-forest"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-[11px] uppercase text-ink-muted mb-1">
                Orientation
              </label>
              <div className="grid grid-cols-3 rounded-full border border-stone-300 bg-stone-200/70 p-1 text-xs font-semibold">
                {['landscape', 'portrait', 'square'].map((ori) => (
                  <button
                    key={ori}
                    type="button"
                    onClick={() => handleOrientationSwitch(ori)}
                    className={`py-1.5 rounded-full capitalize transition-all ${
                      orientation === ori
                        ? 'bg-obsidian text-white shadow-sm'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {ori === 'landscape' ? 'Land' : ori === 'portrait' ? 'Port' : 'Sq'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] uppercase text-ink-muted mb-1">
                Material &amp; Finish
              </label>
              <select
                value={materialId}
                onChange={(e) => setMaterialId(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm font-medium focus:outline-none focus:border-forest"
              >
                {activeProduct.materials?.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.finish})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] uppercase text-ink-muted mb-1">
                Quantity
              </label>
              <input
                type="number"
                min={1}
                max={50000}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-forest"
              />
            </div>
          </div>

          {/* Volume Discount Tier Strip */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-ink-muted">
              <span className="uppercase">Automatic Volume Discount Tiers</span>
              {pricing?.nextTier && (
                <span className="text-copper font-semibold flex items-center gap-1">
                  <TrendingDown className="w-3.5 h-3.5" />
                  Add {pricing.nextTier.unitsNeeded} units for {pricing.nextTier.discountPct}% OFF
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {tiers.map((tier) => {
                const unlocked = quantity >= tier.minQty;
                return (
                  <button
                    key={tier.minQty}
                    type="button"
                    onClick={() => setQuantity(tier.minQty)}
                    className={`p-2.5 rounded-full border text-center transition-all ${
                      unlocked
                        ? 'bg-forest-light/80 border-forest text-forest-dark shadow-sm'
                        : 'bg-white border-stone-300 text-ink-muted hover:border-ink'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1 text-xs font-semibold">
                      <span>{tier.minQty}+</span>
                      {unlocked && <Check className="w-3.5 h-3.5 text-forest" />}
                    </div>
                    <div className="text-[11px]">{tier.discountPct}% OFF</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Live Spec & Output Card */}
        <div className="lg:col-span-5 rounded-3xl bg-obsidian text-stone-50 p-6 flex flex-col justify-between shadow-lg">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-stone-300 pb-3 border-b border-white/10">
              <span className="flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5 text-copper-bright" />
                {visW} × {visH} mm
              </span>
              <span>
                {activeProduct.dpi} DPI • {activeProduct.bleed_mm}mm Bleed
              </span>
            </div>

            {/* Live Proportional Scale Preview */}
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 flex items-center justify-between gap-4">
              <div className="flex-1 flex items-center justify-center h-20">
                <div
                  style={{
                    aspectRatio: `${visW} / ${visH}`,
                    height: visH >= visW ? '68px' : 'auto',
                    width: visW > visH ? '110px' : 'auto',
                    maxWidth: '120px',
                    maxHeight: '68px',
                  }}
                  className="rounded border-2 border-dashed border-forest-bright bg-white/10 flex items-center justify-center relative transition-all duration-200"
                >
                  <div className="inset-1.5 absolute border border-dashed border-copper-bright/70 rounded-sm" />
                  <span className="text-[10px] text-stone-200 z-10">
                    {visW}×{visH}
                  </span>
                </div>
              </div>
              <div className="text-[11px] text-stone-300 space-y-1">
                <div>Area: <span className="text-white font-semibold">{pricing?.areaSqCm ?? '—'} cm²</span></div>
                <div>Safe Margin: <span className="text-copper-bright">{activeProduct.safe_margin_mm}mm</span></div>
                <div>CSV Merge: <span className="text-forest-bright">{activeProduct.supports_csv_merge ? 'Supported' : 'Standard'}</span></div>
              </div>
            </div>

            {pricing ? (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-stone-300">Per Unit (Tax incl.)</span>
                  <span className="text-2xl font-semibold text-forest-bright">
                    {formatINR(pricing.unitPriceVatIncl)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-stone-300">
                  <span>Volume Discount Applied</span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-forest text-white text-[11px]">
                    <Percent className="w-3 h-3" />
                    {pricing.discountPct}% OFF
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-stone-300">
                  <span>Subtotal (Net)</span>
                  <span>{formatINR(pricing.subtotalNet)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-stone-300">
                  <span>GST (18%)</span>
                  <span>{formatINR(pricing.vatAmount)}</span>
                </div>
                <div className="pt-3 border-t border-white/15 flex items-baseline justify-between">
                  <span className="text-sm font-semibold">Total (INR)</span>
                  <span className="text-3xl font-semibold text-white">
                    {formatINR(pricing.totalGross)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-stone-300">Calculating...</div>
            )}
          </div>

          <Link
            href={`/studio?product=${activeProduct.slug}&w=${visW}&h=${visH}&qty=${quantity}&mat=${materialId}&ori=${orientation}`}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-full bg-copper hover:bg-copper-bright text-white font-semibold text-sm py-3.5 px-4 transition-colors shadow-sm"
          >
            Open in Designer Studio
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
