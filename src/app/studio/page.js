'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Check,
  CreditCard,
  Eye,
  FileSpreadsheet,
  Loader2,
  Save,
  Sliders,
  Sparkles,
  Lock,
  Upload,
  ShieldCheck,
  Ruler,
  Percent,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { apiFetch, getBackendFileUrl, getCachedData } from '../../lib/api';
import { formatINR } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import PrintDesigner from '../../components/PrintDesigner';

const SAMPLE_CSV = `code,name,title
201,PRIYA SHARMA,VIP GUEST
202,ROHAN VERMA,SPEAKER
203,ANANYA PATEL,EXHIBITOR`;

function StudioInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const toast = useToast();

  const cachedProds = getCachedData('/catalog/products')?.products || [];
  const initialMatched =
    cachedProds.find((p) => p.slug === searchParams.get('product')) ||
    cachedProds.find((p) => p.division_slug === searchParams.get('division')) ||
    cachedProds[0] ||
    null;

  const [products, setProducts] = useState(cachedProds);
  const [selectedProduct, setSelectedProduct] = useState(initialMatched);
  const [templates, setTemplates] = useState([]);

  const [step, setStep] = useState(1);
  const [config, setConfig] = useState(() => ({
    widthMm: Number(searchParams.get('w')) || initialMatched?.default_width_mm || 90,
    heightMm: Number(searchParams.get('h')) || initialMatched?.default_height_mm || 55,
    orientation: searchParams.get('ori') || 'landscape',
    materialId: searchParams.get('mat') || initialMatched?.materials?.[0]?.id || '',
    quantity: Number(searchParams.get('qty')) || 100,
  }));
  const [pricing, setPricing] = useState(null);
  const [design, setDesign] = useState({
    backgroundColor: '#FFFFFF',
    elements: [
      {
        id: 'init-1',
        type: 'text',
        text: 'DIGITAL HEROES PRINT',
        xPct: 12,
        yPct: 35,
        widthPct: 76,
        heightPct: 26,
        fontSize: 22,
        color: '#141619',
        fontWeight: '800',
        align: 'center',
      },
    ],
  });

  const [csvText, setCsvText] = useState('');
  const [csvRows, setCsvRows] = useState([]);
  const [previewRowIdx, setPreviewRowIdx] = useState(0);
  const [uploadedArtwork, setUploadedArtwork] = useState(null);
  const [proofSvg, setProofSvg] = useState('');

  const [saveTitle, setSaveTitle] = useState('');
  const [shipping, setShipping] = useState({
    line1: '42 MG Road',
    city: 'Bengaluru',
    postcode: '560001',
  });
  const [cardLabel] = useState('Razorpay / Stripe UPI & Card (Test Mode)');
  const [notes, setNotes] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [savingDesign, setSavingDesign] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiFetch('/catalog/products')
      .then(async (pRes) => {
        const prods = pRes.products || [];
        setProducts(prods);

        const qDesignId = searchParams.get('designId');
        if (qDesignId && user) {
          try {
            const savedRes = await apiFetch(`/customer/designs/${qDesignId}`);
            const sd = savedRes.design;
            const prod = prods.find((p) => p.id === sd.product_id) || prods[0];
            if (prod) {
              setSelectedProduct(prod);
              setConfig(sd.config);
              setDesign(sd.design);
              if (sd.csvRows?.length) {
                setCsvRows(sd.csvRows);
              }
              setSaveTitle(sd.title);
              setStep(2);
              const tRes = await apiFetch(`/catalog/products/${prod.slug}`);
              setTemplates(tRes.templates || []);
              return;
            }
          } catch {}
        }

        const qProduct = searchParams.get('product');
        const qDiv = searchParams.get('division');
        const matched =
          prods.find((p) => p.slug === qProduct) ||
          prods.find((p) => p.division_slug === qDiv) ||
          prods[0];

        if (matched) {
          selectProduct(matched, {
            widthMm: Number(searchParams.get('w')) || matched.default_width_mm,
            heightMm: Number(searchParams.get('h')) || matched.default_height_mm,
            orientation: searchParams.get('ori') || 'landscape',
            quantity: Number(searchParams.get('qty')) || 100,
            materialId: searchParams.get('mat') || matched.materials[0]?.id,
          });
        }
      })
      .catch((e) => setErrorMsg(e.message));
  }, [user]);

  function selectProduct(prod, overrides = {}) {
    setSelectedProduct(prod);
    setConfig({
      widthMm: overrides.widthMm || prod.default_width_mm,
      heightMm: overrides.heightMm || prod.default_height_mm,
      orientation: overrides.orientation || 'landscape',
      materialId: overrides.materialId || prod.materials?.[0]?.id || '',
      quantity: overrides.quantity || 100,
    });
    setCsvRows([]);
    setCsvText('');
    setUploadedArtwork(null);

    apiFetch(`/catalog/products/${prod.slug}`)
      .then((res) => {
        const tpls = res.templates || [];
        setTemplates(tpls);
        if (tpls[0]) {
          setDesign({
            backgroundColor: tpls[0].background_color || '#FFFFFF',
            elements: tpls[0].elements,
          });
        }
      })
      .catch(() => {});
  }

  function handleOrientationChange(nextOri) {
    let w = config.widthMm;
    let h = config.heightMm;
    if (nextOri === 'portrait' && w > h) {
      [w, h] = [h, w];
    } else if (nextOri === 'landscape' && h > w) {
      [w, h] = [h, w];
    } else if (nextOri === 'square') {
      const side = Math.round((w + h) / 2);
      w = side;
      h = side;
    }
    setConfig({ ...config, orientation: nextOri, widthMm: w, heightMm: h });
  }

  useEffect(() => {
    if (!selectedProduct) return;
    const t = setTimeout(() => {
      apiFetch('/catalog/price', {
        method: 'POST',
        body: {
          productId: selectedProduct.id,
          ...config,
        },
      })
        .then((d) => setPricing(d.pricing))
        .catch(() => {});
    }, 100);
    return () => clearTimeout(t);
  }, [selectedProduct, config]);

  async function generateProofPreview() {
    if (!selectedProduct) return;
    setErrorMsg('');
    try {
      const rowData = csvRows.length > 0 ? csvRows[previewRowIdx] || csvRows[0] : null;
      const res = await apiFetch('/catalog/preview-svg', {
        method: 'POST',
        body: {
          productId: selectedProduct.id,
          config,
          design,
          rowData,
          uploadedArtworkPath: uploadedArtwork?.storedPath || null,
          includeGuides: true,
        },
      });
      setProofSvg(res.svg);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  useEffect(() => {
    if (step === 3) {
      generateProofPreview();
    }
  }, [step, previewRowIdx, uploadedArtwork]);

  async function handleParseCsv(text) {
    setCsvText(text);
    if (!text.trim()) {
      setCsvRows([]);
      return;
    }
    try {
      const res = await apiFetch('/catalog/parse-csv', {
        method: 'POST',
        body: { csvText: text },
      });
      setCsvRows(res.rows || []);
      setPreviewRowIdx(0);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleCsvFileUpload(file) {
    const text = await file.text();
    handleParseCsv(text);
    const msgText = `Loaded CSV file "${file.name}".`;
    setStatusMsg(msgText);
    toast.success(msgText, 'CSV Imported');
  }

  async function handleUploadFile(file, onLogoReady = null) {
    if (!user) {
      const msgText = 'Please sign in first to upload files.';
      setErrorMsg(msgText);
      toast.error(msgText, 'Sign In Required');
      return;
    }
    const fd = new FormData();
    fd.append('artwork', file);
    const tid = toast.loading(`Uploading "${file.name}"...`, 'Uploading Artwork');
    try {
      const res = await apiFetch('/customer/upload-artwork', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      if (onLogoReady) {
        const logoSrc = res.dataUri || getBackendFileUrl(res.storedPath);
        if (logoSrc) {
          onLogoReady(logoSrc);
          const msgText = `Logo "${res.fileName}" added inside safe printable zone.`;
          setStatusMsg(msgText);
          toast.update(tid, { type: 'success', title: 'Logo Added', message: msgText });
        }
      } else {
        setUploadedArtwork(res);
        const msgText = `Finished artwork "${res.fileName}" attached for press.`;
        setStatusMsg(msgText);
        toast.update(tid, { type: 'success', title: 'Artwork Attached', message: msgText });
      }
    } catch (err) {
      setErrorMsg(err.message);
      toast.update(tid, { type: 'error', title: 'Upload Failed', message: err.message });
    }
  }

  async function handleSaveDesign() {
    if (!user) {
      toast.info('Please sign in to save your design to Customer Portal.', 'Sign In Required');
      router.push('/auth');
      return;
    }
    if (savingDesign) return;
    const title = saveTitle.trim() || `${selectedProduct.name} (${config.widthMm}x${config.heightMm}mm)`;
    setErrorMsg('');
    setStatusMsg('');
    setSavingDesign(true);
    const tid = toast.loading(`Saving "${title}" to your saved designs...`, 'Saving Design');
    try {
      const saved = await apiFetch('/customer/designs', {
        method: 'POST',
        body: {
          productId: selectedProduct.id,
          title,
          config,
          design,
          csvRows: csvRows.length > 0 ? csvRows : null,
        },
      });
      const scoreText = saved?.score ? ` (Print Score: ${saved.score}/100)` : '';
      const msgText = `Design "${title}" saved to your Customer Portal${scoreText}.`;
      setStatusMsg(msgText);
      toast.update(tid, { type: 'success', title: 'Design Saved', message: msgText });
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 3000);
    } catch (err) {
      setErrorMsg(err.message);
      toast.update(tid, { type: 'error', title: 'Save Failed', message: err.message });
    } finally {
      setSavingDesign(false);
    }
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();
    if (!user) {
      toast.info('Sign in to complete payment and generate Proof v1.', 'Sign In Required');
      router.push('/auth');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    const tid = toast.loading('Processing order & generating Proof v1...', 'Submitting Order');
    try {
      const created = await apiFetch('/customer/orders', {
        method: 'POST',
        body: {
          productId: selectedProduct.id,
          config,
          design,
          csvRows: csvRows.length > 0 ? csvRows : null,
          uploadedArtworkPath: uploadedArtwork?.storedPath || null,
          shippingAddress: shipping,
          notes,
          saveDesignTitle: saveTitle.trim(),
        },
      });
      const msgText = `Order ${created.orderCode} confirmed! Redirecting to Customer Portal...`;
      setStatusMsg(msgText);
      toast.update(tid, { type: 'success', title: 'Order Placed', message: msgText });
      setTimeout(() => router.push('/dashboard'), 900);
    } catch (err) {
      setErrorMsg(err.message);
      toast.update(tid, { type: 'error', title: 'Checkout Failed', message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  if (!selectedProduct) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 min-h-[75vh]">
        <div className="h-16 rounded-2xl bg-stone-200/70 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-[540px] rounded-3xl bg-stone-200/70 animate-pulse" />
          <div className="lg:col-span-4 h-[460px] rounded-3xl bg-obsidian/15 animate-pulse" />
        </div>
      </div>
    );
  }

  const visW = pricing?.widthMm || config.widthMm;
  const visH = pricing?.heightMm || config.heightMm;
  const selectedMat = selectedProduct.materials?.find((m) => m.id === config.materialId) || selectedProduct.materials?.[0];
  const savingsInr = pricing && pricing.discountPct > 0
    ? Math.max(0, (pricing.baseUnitPrice - pricing.unitPriceNet) * pricing.quantity)
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Studio Stepper Header with Rounded Pill Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-stone-300">
        <div>
          <div className="text-xs uppercase tracking-widest text-forest font-semibold">
            {selectedProduct.division_name} · Studio
          </div>
          <h1 className="text-2xl sm:text-3xl font-normal tracking-tight mt-0.5">
            {selectedProduct.name}
          </h1>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-stone-200/80 border border-stone-300 p-1">
          {[
            { num: 1, label: '1. Configure Specs', icon: Sliders },
            { num: 2, label: '2. Design & CSV', icon: Sparkles },
            { num: 3, label: '3. Proof & Pay', icon: Eye },
          ].map((s) => {
            const Icon = s.icon;
            const active = step === s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num)}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                  active
                    ? 'bg-obsidian text-white shadow-sm'
                    : step > s.num
                    ? 'bg-forest-light text-forest-dark'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {step > s.num ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="rounded-xl border border-forest/40 bg-forest-light/60 px-4 py-3 text-sm text-forest-dark font-medium">
          {statusMsg}
        </div>
      )}

      {/* STEP 1: Parameter-Driven Configuration & Sticky Right INR Spec Summary */}
      {step === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-fadeUp">
          {/* Left Panel */}
          <div className="lg:col-span-8 rounded-3xl border border-stone-300 bg-stone-50 p-6 sm:p-7 space-y-7 shadow-sm">
            {/* 6 Division Cards */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  1. Select Division &amp; Parametric Product
                </label>
                <span className="text-[11px] text-ink-muted">6 Print Divisions</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {products.map((p, idx) => {
                  const isActive = p.id === selectedProduct.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => selectProduct(p)}
                      className={`text-left p-3.5 rounded-2xl border transition-all flex flex-col justify-between ${
                        isActive
                          ? 'border-obsidian bg-white shadow-md ring-1 ring-obsidian'
                          : 'border-stone-300 bg-white/75 hover:border-ink/60 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span
                          style={{ color: p.accent_color || '#2D6A4F' }}
                          className="text-[10px] font-semibold uppercase tracking-wider"
                        >
                          0{idx + 1} · {p.division_name}
                        </span>
                        {isActive && (
                          <span className="w-4 h-4 rounded-full bg-obsidian text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-semibold leading-snug text-ink">{p.name}</div>
                      <div className="text-[11px] text-ink-muted mt-1.5">
                        From {formatINR(p.min_unit_price)} • {p.dpi} DPI
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dimensions + Orientation Rounded Toggle */}
            <div className="pt-5 border-t border-stone-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  2. Dimensions &amp; Orientation
                </label>

                <div className="inline-flex rounded-full bg-stone-200/80 border border-stone-300 p-1 text-xs font-semibold">
                  {[
                    { id: 'landscape', label: 'Landscape' },
                    { id: 'portrait', label: 'Portrait' },
                    { id: 'square', label: 'Square' },
                  ].map((ori) => (
                    <button
                      key={ori.id}
                      type="button"
                      onClick={() => handleOrientationChange(ori.id)}
                      className={`px-3.5 py-1.5 rounded-full transition-all ${
                        config.orientation === ori.id
                          ? 'bg-obsidian text-white shadow-sm'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {ori.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-muted font-medium">
                      Width ({selectedProduct.min_width_mm}–{selectedProduct.max_width_mm} mm)
                    </span>
                    <input
                      type="number"
                      min={selectedProduct.min_width_mm}
                      max={selectedProduct.max_width_mm}
                      value={config.widthMm}
                      onChange={(e) => setConfig({ ...config, widthMm: Number(e.target.value) })}
                      className="w-20 text-right rounded-lg border border-stone-300 px-2.5 py-1 text-sm font-semibold focus:outline-none focus:border-forest"
                    />
                  </div>
                  <input
                    type="range"
                    min={selectedProduct.min_width_mm}
                    max={selectedProduct.max_width_mm}
                    value={config.widthMm}
                    onChange={(e) => setConfig({ ...config, widthMm: Number(e.target.value) })}
                    className="w-full accent-forest cursor-pointer"
                  />
                </div>

                <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-muted font-medium">
                      Height ({selectedProduct.min_height_mm}–{selectedProduct.max_height_mm} mm)
                    </span>
                    <input
                      type="number"
                      min={selectedProduct.min_height_mm}
                      max={selectedProduct.max_height_mm}
                      value={config.heightMm}
                      onChange={(e) => setConfig({ ...config, heightMm: Number(e.target.value) })}
                      className="w-20 text-right rounded-lg border border-stone-300 px-2.5 py-1 text-sm font-semibold focus:outline-none focus:border-forest"
                    />
                  </div>
                  <input
                    type="range"
                    min={selectedProduct.min_height_mm}
                    max={selectedProduct.max_height_mm}
                    value={config.heightMm}
                    onChange={(e) => setConfig({ ...config, heightMm: Number(e.target.value) })}
                    className="w-full accent-forest cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Balanced Material & Finish Cards */}
            <div className="pt-5 border-t border-stone-200">
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-3">
                3. Material &amp; Finish
              </label>
              <div
                className={`grid grid-cols-1 gap-2.5 ${
                  (selectedProduct.materials?.length || 0) === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                }`}
              >
                {selectedProduct.materials?.map((m) => {
                  const selected = config.materialId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setConfig({ ...config, materialId: m.id })}
                      className={`p-4 rounded-2xl border text-left flex flex-col justify-between gap-2 transition-all ${
                        selected
                          ? 'bg-white border-forest ring-1 ring-forest shadow-sm'
                          : 'bg-white/70 border-stone-300 hover:border-ink'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-semibold text-ink leading-snug">{m.name}</div>
                        {selected && (
                          <span className="w-4 h-4 rounded-full bg-forest text-white flex items-center justify-center shrink-0">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-ink-muted">
                        <span>{m.finish}</span>
                        <span className="px-2 py-0.5 rounded-full bg-stone-100 font-medium">
                          {m.multiplier}×
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Volume Discount Pills */}
            <div className="pt-5 border-t border-stone-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    4. Quantity &amp; Automatic Volume Discounts
                  </label>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Pick a quick tier below or type any exact print quantity.
                  </p>
                </div>
                <div className="inline-flex items-center rounded-full border border-stone-300 bg-white px-2 py-1 shadow-sm">
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, quantity: Math.max(1, config.quantity - 25) })}
                    className="w-7 h-7 rounded-full hover:bg-stone-100 text-sm font-semibold"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={50000}
                    value={config.quantity}
                    onChange={(e) => setConfig({ ...config, quantity: Math.max(1, Number(e.target.value)) })}
                    className="w-20 text-center text-sm font-semibold focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, quantity: config.quantity + 25 })}
                    className="w-7 h-7 rounded-full hover:bg-stone-100 text-sm font-semibold"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {selectedProduct.discountTiers?.map((tier) => {
                  const unlocked = config.quantity >= tier.minQty;
                  return (
                    <button
                      key={tier.minQty}
                      type="button"
                      onClick={() => setConfig({ ...config, quantity: tier.minQty })}
                      className={`px-3.5 py-2.5 rounded-full text-xs border transition-all flex items-center justify-center gap-1.5 ${
                        unlocked
                          ? 'bg-forest-light border-forest text-forest-dark font-semibold shadow-sm'
                          : 'bg-white border-stone-300 text-ink-muted hover:border-ink'
                      }`}
                    >
                      {unlocked && <Check className="w-3.5 h-3.5 text-forest" />}
                      <span>{tier.minQty}+ · {tier.discountPct}% OFF</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Live Spec Summary Card (Sticky, Balanced, Indian Rupees INR) */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 rounded-3xl bg-obsidian text-stone-50 p-6 space-y-5 shadow-xl border border-white/10">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <span className="text-[11px] uppercase tracking-widest text-forest-bright font-semibold">
                Live Spec Summary
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] text-stone-200 font-medium">
                INR (₹) • GST 18%
              </span>
            </div>

            {/* Active Selection Pill */}
            <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-3.5 space-y-1">
              <div className="text-xs font-semibold text-white">{selectedProduct.name}</div>
              <div className="text-[11px] text-stone-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-copper-bright shrink-0" />
                <span>{selectedMat?.name}</span>
              </div>
            </div>

            {/* Live Proportional Scale Visualizer */}
            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 flex items-center justify-between gap-4">
              <div className="flex-1 flex items-center justify-center h-20">
                <div
                  style={{
                    aspectRatio: `${visW} / ${visH}`,
                    height: visH >= visW ? '64px' : 'auto',
                    width: visW > visH ? '104px' : 'auto',
                    maxWidth: '112px',
                    maxHeight: '64px',
                  }}
                  className="rounded border-2 border-dashed border-forest-bright bg-white/10 flex items-center justify-center relative transition-all duration-200"
                >
                  <div className="inset-1.5 absolute border border-dashed border-copper-bright/75 rounded-sm" />
                  <span className="text-[10px] text-stone-100 z-10">
                    {visW}×{visH}
                  </span>
                </div>
              </div>
              <div className="text-[11px] text-stone-300 space-y-1">
                <div className="flex items-center gap-1 text-white font-medium">
                  <Ruler className="w-3 h-3 text-copper-bright" />
                  {visW} × {visH} mm
                </div>
                <div>Area: {pricing?.areaSqCm ?? '—'} cm²</div>
                <div>Bleed: {selectedProduct.bleed_mm}mm • {selectedProduct.dpi} DPI</div>
              </div>
            </div>

            {/* INR Pricing Breakdown */}
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-stone-300">
                <span>Quantity</span>
                <span className="text-white font-medium">{config.quantity} units</span>
              </div>
              <div className="flex justify-between items-center text-stone-300">
                <span>Volume Discount</span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-forest/30 text-forest-bright font-semibold">
                  <Percent className="w-3 h-3" />
                  {pricing?.discountPct ?? 0}% OFF
                </span>
              </div>
              <div className="flex justify-between items-center text-stone-300">
                <span>Unit Price (Tax incl.)</span>
                <span className="text-forest-bright font-semibold text-sm">
                  {pricing ? formatINR(pricing.unitPriceVatIncl) : '—'}
                </span>
              </div>
              <div className="flex justify-between items-center text-stone-300">
                <span>Subtotal (Net)</span>
                <span className="text-white">{pricing ? formatINR(pricing.subtotalNet) : '—'}</span>
              </div>
              <div className="flex justify-between items-center text-stone-300">
                <span>GST (18%)</span>
                <span className="text-white">{pricing ? formatINR(pricing.vatAmount) : '—'}</span>
              </div>
            </div>

            {/* Total INR + Savings */}
            <div className="pt-4 border-t border-white/15 space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-stone-200">Total (INR)</span>
                <span className="text-3xl font-semibold text-white tracking-tight">
                  {pricing ? formatINR(pricing.totalGross) : '—'}
                </span>
              </div>
              {savingsInr > 0 && (
                <div className="text-[11px] text-forest-bright bg-forest/20 border border-forest/40 rounded-full px-3 py-1 text-center">
                  You save {formatINR(savingsInr)} with {pricing.discountPct}% volume pricing
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="w-full py-3.5 px-5 rounded-full bg-forest hover:bg-forest-bright hover:text-obsidian text-white font-semibold text-sm transition-all inline-flex items-center justify-center gap-2 shadow-md"
            >
              Continue to Artwork Designer
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Constrained Print Designer & CSV Variable-Data Merge */}
      {step === 2 && (
        <div className="space-y-6 animate-fadeUp">
          {csvRows.length > 0 && (
            <div className="rounded-2xl border border-copper/40 bg-copper-light/50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-ink">
                Live CSV Row Preview Active ({csvRows.length} rows loaded)
              </span>
              <div className="flex items-center gap-2">
                <span>Previewing Row:</span>
                <select
                  value={previewRowIdx}
                  onChange={(e) => setPreviewRowIdx(Number(e.target.value))}
                  className="rounded-full border border-stone-300 bg-white px-3 py-1"
                >
                  {csvRows.map((_, i) => (
                    <option key={i} value={i}>Row {i + 1}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <PrintDesigner
            product={selectedProduct}
            config={config}
            design={design}
            onChange={setDesign}
            templates={templates}
            onApplyTemplate={(tpl) =>
              setDesign({
                backgroundColor: tpl.background_color || '#FFFFFF',
                elements: tpl.elements,
              })
            }
            onUploadLogo={(file, cb) => handleUploadFile(file, cb)}
            onUploadFinishedArtwork={(file) => handleUploadFile(file)}
            uploadedArtwork={uploadedArtwork}
            onClearUploadedArtwork={() => setUploadedArtwork(null)}
            previewRow={csvRows[previewRowIdx] || null}
          />

          {selectedProduct.supports_csv_merge === 1 && (
            <div className="rounded-2xl border border-stone-300 bg-stone-50 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet className="w-5 h-5 text-copper" />
                  <div>
                    <h3 className="font-normal text-sm">CSV Variable-Data Merge (Server-Side)</h3>
                    <p className="text-xs text-ink-muted">
                      Generates one print-ready PDF &amp; PNG per row with automatic shrink-to-fit text rules.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-stone-300 bg-white text-xs font-semibold hover:border-ink cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-forest" /> Upload .CSV File
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleCsvFileUpload(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => handleParseCsv(SAMPLE_CSV)}
                    className="px-3.5 py-1.5 rounded-full border border-stone-300 bg-white text-xs font-semibold hover:border-ink"
                  >
                    Load Sample CSV (3 Rows)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <textarea
                  rows={4}
                  value={csvText}
                  onChange={(e) => handleParseCsv(e.target.value)}
                  placeholder="Paste CSV with headers, e.g.:&#10;code,name,title&#10;101,RAHUL SHARMA,GUEST"
                  className="w-full rounded-xl border border-stone-300 bg-white p-3 text-xs"
                />
                <div className="rounded-xl border border-stone-200 bg-white p-3 text-xs">
                  <div className="font-semibold text-ink-muted mb-2">
                    Parsed Variable Rows ({csvRows.length})
                  </div>
                  {csvRows.length === 0 ? (
                    <p className="text-ink-muted">No CSV rows loaded. Optional for standard non-variable runs.</p>
                  ) : (
                    <div className="space-y-1 max-h-28 overflow-auto">
                      {csvRows.map((r, i) => (
                        <div key={i} className="px-2 py-1 rounded bg-stone-100">
                          #{i + 1}: {JSON.stringify(r)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-5 py-2.5 rounded-full border border-stone-300 bg-white text-sm font-semibold hover:border-ink"
            >
              ← Back to Specs
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={saveTitle}
                onChange={(e) => setSaveTitle(e.target.value)}
                placeholder="Save design name..."
                className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm"
              />
              <button
                type="button"
                onClick={handleSaveDesign}
                disabled={savingDesign}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border text-sm font-semibold transition-all disabled:opacity-70 disabled:cursor-wait ${
                  justSaved
                    ? 'border-forest bg-forest-light text-forest-dark'
                    : 'border-stone-300 bg-stone-50 text-ink hover:border-ink'
                }`}
              >
                {savingDesign ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-forest" />
                    <span>Saving...</span>
                  </>
                ) : justSaved ? (
                  <>
                    <Check className="w-4 h-4 text-forest-dark" />
                    <span>Saved!</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Design</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-6 py-2.5 rounded-full bg-forest hover:bg-forest-dark text-white text-sm font-semibold shadow-sm"
              >
                Review Proof &amp; Checkout →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: Real-Time Proof Preview & Transactional Checkout (INR) */}
      {step === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-fadeUp">
          <div className="lg:col-span-7 rounded-3xl border border-stone-300 bg-stone-50 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-normal text-lg">Real-Time Server Proof Preview (v1)</h2>
                <p className="text-xs text-ink-muted">
                  Rendered server-side with shrink-to-fit rules, trim line (green), and safe printable zone (copper).
                </p>
              </div>
              {csvRows.length > 0 && (
                <div className="flex items-center gap-1.5 text-xs">
                  <span>CSV Row:</span>
                  <select
                    value={previewRowIdx}
                    onChange={(e) => setPreviewRowIdx(Number(e.target.value))}
                    className="rounded-full border border-stone-300 bg-white px-3 py-1"
                  >
                    {csvRows.map((_, idx) => (
                      <option key={idx} value={idx}>
                        Row {idx + 1}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-stone-300 bg-white p-5 flex items-center justify-center min-h-[280px] industrial-grid">
              {proofSvg ? (
                <div className="w-full max-w-lg shadow-md" dangerouslySetInnerHTML={{ __html: proofSvg }} />
              ) : (
                <span className="text-xs text-ink-muted">Rendering server proof...</span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="text-sm font-semibold text-forest hover:underline"
            >
              ← Edit Artwork in Designer
            </button>
          </div>

          <form onSubmit={handlePlaceOrder} className="lg:col-span-5 rounded-3xl border border-stone-300 bg-white p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2 font-semibold">
                <CreditCard className="w-5 h-5 text-forest" />
                Per-Order Checkout (INR)
              </div>
              <span className="text-[11px] text-forest-dark bg-forest-light px-2.5 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                <Lock className="w-3 h-3" /> PCI-Ready
              </span>
            </div>

            {!user && (
              <div className="rounded-xl bg-copper-light border border-copper/40 p-3.5 text-xs space-y-2">
                <p className="font-semibold text-ink">Sign in or create an account to complete payment &amp; approve proofs.</p>
                <Link
                  href="/auth"
                  className="inline-block px-4 py-1.5 rounded-full bg-obsidian text-white font-semibold"
                >
                  Go to Sign In / Register
                </Link>
              </div>
            )}

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-[11px] uppercase text-ink-muted mb-1">Delivery Street</label>
                <input
                  required
                  value={shipping.line1}
                  onChange={(e) => setShipping({ ...shipping, line1: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase text-ink-muted mb-1">City</label>
                  <input
                    required
                    value={shipping.city}
                    onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase text-ink-muted mb-1">PIN Code</label>
                  <input
                    required
                    value={shipping.postcode}
                    onChange={(e) => setShipping({ ...shipping, postcode: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase text-ink-muted mb-1">
                  Payment Method (Integrated Gateway)
                </label>
                <div className="flex items-center justify-between rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 text-xs">
                  <span>{cardLabel}</span>
                  <ShieldCheck className="w-4 h-4 text-forest" />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase text-ink-muted mb-1">Production Notes</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional pre-press or dispatch instructions"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2"
                />
              </div>
            </div>

            <div className="rounded-2xl bg-stone-100 p-4 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span>{selectedProduct.name} × {config.quantity}</span>
                <span>{pricing ? formatINR(pricing.subtotalNet) : '—'}</span>
              </div>
              <div className="flex justify-between text-ink-muted">
                <span>Volume Discount ({pricing?.discountPct}%) + GST (18%)</span>
                <span>{pricing ? formatINR(pricing.vatAmount) : '—'}</span>
              </div>
              <div className="pt-2 border-t border-stone-300 flex justify-between font-semibold text-base">
                <span>Total (Tax Inclusive)</span>
                <span className="text-forest-dark">{pricing ? formatINR(pricing.totalGross) : '—'}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={!user || submitting}
              className="w-full py-3.5 rounded-full bg-forest hover:bg-forest-dark disabled:opacity-50 text-white font-semibold text-sm transition-colors shadow-sm inline-flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing Payment &amp; Proof v1...</span>
                </>
              ) : (
                <span>{`Pay ${pricing ? formatINR(pricing.totalGross) : '₹0.00'} & Generate Proof v1`}</span>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 min-h-[75vh]">
          <div className="h-16 rounded-2xl bg-stone-200/70 animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 h-[540px] rounded-3xl bg-stone-200/70 animate-pulse" />
            <div className="lg:col-span-4 h-[460px] rounded-3xl bg-obsidian/15 animate-pulse" />
          </div>
        </div>
      }
    >
      <StudioInner />
    </Suspense>
  );
}
