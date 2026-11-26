'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  Download,
  Eye,
  FileArchive,
  FileCheck2,
  FileSpreadsheet,
  IndianRupee,
  Layers,
  Loader2,
  Lock,
  Mail,
  PackagePlus,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  Unlock,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { apiFetch, getAuthorizedDownloadUrl } from '../../lib/api';
import { formatDateTime, formatINR } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import SlidingPillTabs from '../../components/SlidingPillTabs';
import ProfileSettingsCard from '../../components/ProfileSettingsCard';

const STAGES = ['QUOTE', 'ORDER', 'ARTWORK', 'PROOF', 'PRODUCTION', 'COMPLETED'];

const STAGE_LABELS = {
  QUOTE: 'Quote',
  ORDER: 'Order',
  ARTWORK: 'Artwork',
  PROOF: 'Proof',
  PRODUCTION: 'Production',
  COMPLETED: 'Completed',
};

/**
 * Internal Production Console (PRD §11 & §14).
 * Centered attractive sliding pill tabs, cascade user deletion, strict admin session isolation,
 * searchable job queue, Approval Gate enforcement, reports, Xero export, and catalog tools.
 */
export default function AdminDashboard() {
  const { user, loading, refreshUser } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('pipeline'); // 'pipeline' | 'reports' | 'users' | 'catalog' | 'settings'
  const [overview, setOverview] = useState(null);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [products, setProducts] = useState([]);
  const [templates, setTemplates] = useState([]);

  const [filterStage, setFilterStage] = useState('ALL');
  const [filterDiv, setFilterDiv] = useState('ALL');
  const [filterProduct, setFilterProduct] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [readyOnly, setReadyOnly] = useState(false);

  const [inspectOrder, setInspectOrder] = useState(null);
  const [proofNoteInput, setProofNoteInput] = useState('');
  const [deleteTargetUser, setDeleteTargetUser] = useState(null);
  const [deletingUser, setDeletingUser] = useState(false);
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    fullName: '',
    email: '',
    password: '',
    companyName: 'Digital Heroes Print House',
    phone: '',
    role: 'admin',
  });
  const [busyKey, setBusyKey] = useState('');

  const [newProduct, setNewProduct] = useState({
    divisionId: '',
    slug: '',
    name: '',
    summary: '',
    minWidthMm: 40,
    maxWidthMm: 300,
    minHeightMm: 40,
    maxHeightMm: 300,
  });

  const [newDivision, setNewDivision] = useState({
    slug: '',
    name: '',
    tagline: '',
    description: '',
  });

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadDashboard() {
    try {
      const qs = new URLSearchParams({
        status: filterStage,
        division: filterDiv,
        product: filterProduct,
        dateFrom,
        dateTo,
        q: searchQ,
        readyOnly: String(readyOnly),
      }).toString();

      const [ov, ord, usr, div, prod, tpl] = await Promise.all([
        apiFetch('/admin/overview'),
        apiFetch(`/admin/orders?${qs}`),
        apiFetch('/admin/users'),
        apiFetch('/catalog/divisions'),
        apiFetch('/catalog/products'),
        apiFetch('/admin/templates'),
      ]);
      setOverview(ov);
      setOrders(ord.orders || []);
      setUsers(usr.users || []);
      setDivisions(div.divisions || []);
      setProducts(prod.products || []);
      setTemplates(tpl.templates || []);
      if (!newProduct.divisionId && div.divisions?.[0]) {
        setNewProduct((p) => ({ ...p, divisionId: div.divisions[0].id }));
      }
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    if (user?.role === 'admin') {
      loadDashboard();
    }
  }, [user, filterStage, filterDiv, filterProduct, dateFrom, dateTo, readyOnly]);

  async function handleStageChange(orderId, stage) {
    setErr('');
    setMsg('');
    const tid = toast.loading(`Updating stage to ${stage}...`, 'Pipeline Update');
    try {
      await apiFetch(`/admin/orders/${orderId}/stage`, {
        method: 'PATCH',
        body: { stage },
      });
      const msgText = `Order pipeline updated to ${stage}.`;
      setMsg(msgText);
      toast.update(tid, { type: 'success', title: 'Stage Updated', message: msgText });
      loadDashboard();
    } catch (e) {
      setErr(e.message);
      toast.update(tid, { type: 'error', title: 'Update Blocked', message: e.message });
    }
  }

  async function handleGenerateFiles(orderId) {
    setErr('');
    setMsg('');
    setBusyKey(`gen-${orderId}`);
    const tid = toast.loading('Generating 300 DPI PDF, PNG & CSV press files...', 'Running Print Engine');
    try {
      const res = await apiFetch(`/admin/orders/${orderId}/generate-files`, { method: 'POST' });
      const msgText = `Generated ${res.files.length} production files in ${res.outputDirName}.`;
      setMsg(msgText);
      toast.update(tid, { type: 'success', title: 'Print Files Ready', message: msgText });
      loadDashboard();
    } catch (e) {
      setErr(e.message);
      toast.update(tid, { type: 'error', title: 'Generation Failed', message: e.message });
    } finally {
      setBusyKey('');
    }
  }

  async function handleIssueProofVersion(orderId, customNote = '') {
    setErr('');
    setMsg('');
    setBusyKey(`issue-${orderId}`);
    const tid = toast.loading('Generating new proof version & notifying customer...', 'Issuing Proof');
    try {
      const res = await apiFetch(`/admin/orders/${orderId}/proofs`, {
        method: 'POST',
        body: { adminNote: customNote || 'Updated proof issued by Pre-Press Console.' },
      });
      const msgText = `Issued Proof v${res.version} and notified customer.`;
      setMsg(msgText);
      toast.update(tid, { type: 'success', title: 'Proof Issued', message: msgText });
      setInspectOrder(null);
      setProofNoteInput('');
      loadDashboard();
    } catch (e) {
      setErr(e.message);
      toast.update(tid, { type: 'error', title: 'Issue Failed', message: e.message });
    } finally {
      setBusyKey('');
    }
  }

  async function handleToggleUser(u) {
    setErr('');
    setMsg('');
    try {
      await apiFetch(`/admin/users/${u.id}`, {
        method: 'PATCH',
        body: { isActive: !u.is_active },
      });
      const msgText = `User ${u.full_name} is now ${u.is_active ? 'disabled' : 'active'}.`;
      setMsg(msgText);
      toast.success(msgText, 'Account Updated');
      loadDashboard();
    } catch (e) {
      setErr(e.message);
      toast.error(e.message, 'Update Failed');
    }
  }

  async function handleConfirmDeleteUser() {
    if (!deleteTargetUser) return;
    setErr('');
    setMsg('');
    setDeletingUser(true);
    const tid = toast.loading(`Deleting ${deleteTargetUser.full_name} & linked orders...`, 'Deleting User');
    try {
      const summary = await apiFetch(`/admin/users/${deleteTargetUser.id}`, {
        method: 'DELETE',
      });
      const msgText = `Deleted ${deleteTargetUser.full_name} (${deleteTargetUser.email}) along with ${summary.removedOrders} order(s), ${summary.removedDesigns} design(s), and ${summary.removedNotifications} notification(s).`;
      setMsg(msgText);
      toast.update(tid, { type: 'success', title: 'User Deleted', message: msgText });
      setDeleteTargetUser(null);
      await loadDashboard();
    } catch (e) {
      setErr(e.message);
      toast.update(tid, { type: 'error', title: 'Delete Failed', message: e.message });
    } finally {
      setDeletingUser(false);
    }
  }

  async function handleCreateUserAccount(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    setCreatingUser(true);
    const tid = toast.loading(`Creating ${newUserForm.role} account...`, 'Creating Account');
    try {
      const res = await apiFetch('/admin/users', { method: 'POST', body: newUserForm });
      const msgText = `Created ${res.user.role} account for ${res.user.full_name} (${res.user.email}).`;
      setMsg(msgText);
      toast.update(tid, { type: 'success', message: msgText });
      setShowCreateUserModal(false);
      setNewUserForm({
        fullName: '',
        email: '',
        password: '',
        companyName: 'Digital Heroes Print House',
        phone: '',
        role: 'admin',
      });
      await loadDashboard();
    } catch (e2) {
      setErr(e2.message);
      toast.update(tid, { type: 'error', message: e2.message });
    } finally {
      setCreatingUser(false);
    }
  }

  async function handleCreateProduct(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiFetch('/admin/products', { method: 'POST', body: newProduct });
      const msgText = `Created parametric product "${newProduct.name}".`;
      setMsg(msgText);
      toast.success(msgText, 'Product Added');
      setNewProduct({ ...newProduct, slug: '', name: '', summary: '' });
      loadDashboard();
    } catch (e2) {
      setErr(e2.message);
      toast.error(e2.message, 'Create Failed');
    }
  }

  async function handleCreateDivision(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiFetch('/admin/divisions', { method: 'POST', body: newDivision });
      const msgText = `Created division "${newDivision.name}".`;
      setMsg(msgText);
      toast.success(msgText, 'Division Added');
      setNewDivision({ slug: '', name: '', tagline: '', description: '' });
      loadDashboard();
    } catch (e2) {
      setErr(e2.message);
      toast.error(e2.message, 'Create Failed');
    }
  }

  async function handleDeleteTemplate(id) {
    setErr('');
    try {
      await apiFetch(`/admin/templates/${id}`, { method: 'DELETE' });
      setMsg('Template deleted.');
      toast.success('Studio template deleted.', 'Template Removed');
      loadDashboard();
    } catch (e) {
      setErr(e.message);
      toast.error(e.message, 'Delete Failed');
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 min-h-[75vh]">
        <div className="h-32 rounded-3xl bg-obsidian/15 animate-pulse" />
        <div className="h-11 w-[28rem] max-w-full mx-auto rounded-full bg-stone-200 animate-pulse" />
        <div className="h-64 rounded-3xl bg-white border border-stone-200 animate-pulse" />
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="rounded-3xl border border-stone-300 bg-white p-8 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-copper-light text-copper-dark mx-auto flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-normal text-ink">Administrator Access Required</h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            Sign in with production admin credentials to manage the job pipeline, issue proofs, download press files, and export reports.
          </p>
          <Link
            href="/auth"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-obsidian hover:bg-obsidian-soft text-white text-sm font-semibold transition-colors shadow-sm"
          >
            Sign In as Admin
          </Link>
        </div>
      </div>
    );
  }

  const maxDivRevenue = Math.max(1, ...(overview?.byDivision?.map((d) => Number(d.revenue_gross)) || [1]));

  const tabsConfig = [
    { id: 'pipeline', label: 'Job Pipeline', icon: Layers, count: orders.length },
    { id: 'reports', label: 'Reports & Xero', icon: BarChart3 },
    { id: 'users', label: 'Users', icon: Users, count: users.length },
    { id: 'catalog', label: 'Catalog & Templates', icon: PackagePlus, count: products.length },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Boutique-Industrial Obsidian Console Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-obsidian obsidian-grid text-white p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-md">
        <div className="pointer-events-none -top-16 -right-16 absolute w-52 h-52 rounded-full bg-forest-dark/50 animate-orbFloat" />
        <div className="pointer-events-none bottom-4 right-48 absolute w-10 h-10 rounded-full bg-copper/80 hidden lg:block animate-ballFloat" />
        <div className="pointer-events-none -bottom-16 -left-12 absolute w-40 h-40 rounded-full bg-forest-dark/35 animate-orbFloatReverse" />

        <div className="relative space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-copper-bright font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>§ 11 · Internal Production Console</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-normal text-white tracking-tight">
            One Queue,{' '}
            <span className="editorial-accent text-forest-bright">Quote to Done.</span>
          </h1>
          <p className="text-xs sm:text-sm text-stone-200">
            Signed in as {user.full_name} • Pre-press, Approval Gate &amp; Xero Operations
          </p>
        </div>

        {/* High-Contrast Live KPI Chips */}
        <div className="relative flex flex-wrap items-center gap-2.5 text-xs">
          <div className="px-4 py-2 rounded-2xl bg-white/10 border border-white/15 text-stone-200">
            Total Jobs: <span className="font-semibold text-white">{overview?.totals?.total_orders ?? orders.length}</span>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-white/10 border border-white/15 text-stone-200">
            Unlocked: <span className="font-semibold text-forest-bright">{overview?.totals?.approved_count ?? 0}</span>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-forest-dark/80 border border-forest-bright/30 text-stone-100">
            Revenue: <span className="font-semibold text-white">{formatINR(overview?.totals?.total_revenue_gross ?? 0)}</span>
          </div>
        </div>
      </div>

      {msg && (
        <div className="rounded-2xl border border-forest/35 bg-forest-light px-4 py-3 text-sm text-forest-dark font-medium flex items-center gap-2 animate-pageEnter">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 font-medium flex items-center gap-2 animate-pageEnter">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* Centered Attractive Sliding Pill Tabs */}
      <SlidingPillTabs tabs={tabsConfig} activeTab={tab} onChange={setTab} centered />

      <div key={tab} className="animate-pageEnter">
        {/* PIPELINE TAB */}
        {tab === 'pipeline' && (
          <div className="space-y-5">
            {/* Search & Multi-Criteria Filters */}
            <div className="rounded-3xl border border-stone-300/90 bg-white p-4 sm:p-5 space-y-3 shadow-sm">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex-1 min-w-[230px] flex items-center gap-2 rounded-xl border border-stone-300 bg-stone-50/70 px-3 focus-within:border-forest focus-within:bg-white transition-colors">
                  <Search className="w-4 h-4 text-ink-muted shrink-0" />
                  <input
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && loadDashboard()}
                    placeholder="Search Order ID, customer, company, product..."
                    className="flex-1 min-w-0 bg-transparent py-2 text-xs text-ink placeholder:text-ink-muted focus:outline-none"
                  />
                </div>
                <select
                  value={filterStage}
                  onChange={(e) => setFilterStage(e.target.value)}
                  className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-ink font-medium focus:outline-none focus:border-forest"
                >
                  <option value="ALL">All Statuses</option>
                  {STAGES.map((s) => (
                    <option key={s} value={s}>{STAGE_LABELS[s] || s}</option>
                  ))}
                </select>
                <select
                  value={filterDiv}
                  onChange={(e) => setFilterDiv(e.target.value)}
                  className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-ink font-medium focus:outline-none focus:border-forest"
                >
                  <option value="ALL">All Categories</option>
                  {divisions.map((d) => (
                    <option key={d.slug} value={d.slug}>{d.name}</option>
                  ))}
                </select>
                <select
                  value={filterProduct}
                  onChange={(e) => setFilterProduct(e.target.value)}
                  className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-ink font-medium focus:outline-none focus:border-forest"
                >
                  <option value="ALL">All Products</option>
                  {products.map((p) => (
                    <option key={p.slug} value={p.slug}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-200 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-ink-muted font-medium">From:</span>
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-ink focus:outline-none focus:border-forest"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-ink-muted font-medium">To:</span>
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-ink focus:outline-none focus:border-forest"
                    />
                  </div>
                  <label className="inline-flex items-center gap-1.5 font-medium text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={readyOnly}
                      onChange={(e) => setReadyOnly(e.target.checked)}
                      className="accent-forest"
                    />
                    Files Unlocked Only
                  </label>
                  <button
                    type="button"
                    onClick={() => setFilterStage(filterStage === 'COMPLETED' ? 'ALL' : 'COMPLETED')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-semibold transition-colors ${
                      filterStage === 'COMPLETED'
                        ? 'bg-obsidian text-white border-obsidian'
                        : 'bg-stone-50 border-stone-300 text-ink hover:border-ink'
                    }`}
                  >
                    <Archive className="w-3.5 h-3.5" /> Archive (Completed)
                  </button>
                </div>
                <button
                  onClick={loadDashboard}
                  className="px-5 py-1.5 rounded-full bg-obsidian hover:bg-obsidian-soft text-white font-semibold transition-colors"
                >
                  Apply Filters
                </button>
              </div>
            </div>

            {/* Job Cards */}
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="rounded-3xl border border-stone-300 bg-white p-10 text-center text-sm text-ink-muted shadow-sm">
                  No jobs match your current filters.
                </div>
              ) : (
                orders.map((order) => {
                  const latestProof = order.proofs?.[0];
                  return (
                    <div
                      key={order.id}
                      className="rounded-3xl border border-stone-300/90 bg-white p-5 sm:p-6 space-y-4 shadow-sm"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-lg text-ink">{order.order_code}</span>
                            <span
                              className={`px-3 py-0.5 rounded-full text-[11px] font-semibold ${
                                order.pipeline_stage === 'COMPLETED'
                                  ? 'bg-forest text-white'
                                  : 'bg-obsidian text-white'
                              }`}
                            >
                              {order.pipeline_stage}
                            </span>
                            {order.proof_approved ? (
                              <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-forest-light text-forest-dark border border-forest/25 text-[11px] font-semibold">
                                <Unlock className="w-3 h-3" /> READY FOR PRODUCTION
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-copper-light text-copper-dark border border-copper/30 text-[11px] font-semibold">
                                <Lock className="w-3 h-3" /> APPROVAL GATE LOCKED
                              </span>
                            )}
                            {latestProof?.status === 'CHANGES_REQUESTED' && (
                              <span className="px-3 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-200 text-[11px] font-semibold">
                                REVISION REQUESTED
                              </span>
                            )}
                          </div>
                          <div className="text-sm font-semibold text-ink mt-2">
                            {order.customer_name} ({order.company_name || order.customer_email}) — {order.product_name}
                          </div>
                          <div className="text-xs text-ink-muted mt-0.5">
                            {order.division_name} • {order.config.widthMm}×{order.config.heightMm}mm • {order.quantity} pcs •{' '}
                            <span className="font-semibold text-ink">{formatINR(order.total_gross)}</span>
                            {order.csvRowCount > 0 ? ` • CSV Merge (${order.csvRowCount} rows)` : ''}
                          </div>
                          {latestProof?.status === 'CHANGES_REQUESTED' && latestProof.customer_comment && (
                            <div className="mt-2.5 px-3.5 py-2 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 font-medium">
                              Customer revision note: &ldquo;{latestProof.customer_comment}&rdquo;
                            </div>
                          )}
                        </div>

                        {/* Advance Pipeline & Proof Controls */}
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={order.pipeline_stage}
                            onChange={(e) => handleStageChange(order.id, e.target.value)}
                            className="rounded-full border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs text-ink font-semibold focus:outline-none focus:border-forest"
                          >
                            {STAGES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>

                          {latestProof && (
                            <button
                              type="button"
                              onClick={() => {
                                setInspectOrder(order);
                                setProofNoteInput(`Revised Proof v${(latestProof.version || 0) + 1} updated per customer feedback.`);
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-stone-300 bg-stone-50 text-ink text-xs font-semibold hover:border-ink transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" /> Inspect Proof
                            </button>
                          )}

                          {!order.proof_approved && (
                            <button
                              onClick={() => handleIssueProofVersion(order.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-copper/40 bg-copper-light/50 text-copper-dark text-xs font-semibold hover:bg-copper-light transition-colors"
                            >
                              <Send className="w-3.5 h-3.5" /> Issue Proof v{(latestProof?.version || 0) + 1}
                            </button>
                          )}

                          <button
                            onClick={() => handleGenerateFiles(order.id)}
                            disabled={!order.proof_approved || busyKey === `gen-${order.id}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-forest hover:bg-forest-dark text-white disabled:bg-stone-200 disabled:text-ink-muted disabled:border disabled:border-stone-300 disabled:cursor-not-allowed text-xs font-semibold transition-colors"
                          >
                            {busyKey === `gen-${order.id}` ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <RefreshCw className="w-3.5 h-3.5" />
                            )}
                            {busyKey === `gen-${order.id}`
                              ? 'Generating...'
                              : order.output_dir_name
                              ? 'Regenerate Files'
                              : 'Generate Print Files'}
                          </button>
                        </div>
                      </div>

                      {/* Production Files Output Strip */}
                      {Boolean(order.proof_approved) && order.productionFiles?.length > 0 && (
                        <div className="rounded-2xl border border-forest/30 bg-forest-light/30 p-4 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-forest-dark">
                              Output Folder: {order.output_dir_name}/ ({order.productionFiles.length} files)
                            </span>
                            <a
                              href={getAuthorizedDownloadUrl(`/admin/orders/${order.id}/download-bundle`)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-obsidian hover:bg-obsidian-soft text-white text-xs font-semibold transition-colors"
                            >
                              <FileArchive className="w-3.5 h-3.5" /> Download Full ZIP
                            </a>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {order.productionFiles.map((f, idx) => (
                              <a
                                key={idx}
                                href={getAuthorizedDownloadUrl(`/admin/orders/${order.id}/download/${encodeURIComponent(f.fileName)}`)}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-stone-300 bg-white text-ink hover:border-ink text-[11px] font-medium transition-colors"
                              >
                                <Download className="w-3 h-3 text-forest" />
                                {f.fileName}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* REPORTS & XERO ANALYTICS TAB */}
        {tab === 'reports' && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Orders', value: overview.totals.total_orders, icon: Layers, tone: 'bg-obsidian text-white' },
                { label: 'Gross Revenue (INR)', value: formatINR(overview.totals.total_revenue_gross), icon: IndianRupee, tone: 'bg-forest-light text-forest-dark' },
                { label: 'Net Revenue (INR)', value: formatINR(overview.totals.total_revenue_net), icon: BarChart3, tone: 'bg-copper-light text-copper-dark' },
                { label: 'Proofs Approved', value: `${overview.totals.approved_count} / ${overview.totals.total_orders}`, icon: FileCheck2, tone: 'bg-forest-light text-forest-dark' },
              ].map((k) => {
                const KIcon = k.icon;
                return (
                  <div key={k.label} className="rounded-3xl border border-stone-300/90 bg-white p-5 shadow-sm flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-ink-muted font-medium">{k.label}</div>
                      <div className="text-2xl font-bold text-ink mt-1.5">{k.value}</div>
                    </div>
                    <span className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${k.tone}`}>
                      <KIcon className="w-4 h-4" />
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="rounded-3xl border border-stone-300/90 bg-white p-6 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-normal text-xl text-ink">Division Throughput &amp; Accounting Export</h2>
                  <p className="text-xs text-ink-muted mt-0.5">Live INR revenue breakdown by print division with Xero GST-ready downloads.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={getAuthorizedDownloadUrl('/admin/xero-export')}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-obsidian hover:bg-obsidian-soft text-white text-xs font-semibold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Xero JSON
                  </a>
                  <a
                    href={getAuthorizedDownloadUrl('/admin/xero-export.csv')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-forest hover:bg-forest-dark text-white text-xs font-semibold transition-colors"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> Export Xero CSV
                  </a>
                </div>
              </div>

              <div className="space-y-3">
                {overview.byDivision.map((d) => {
                  const pct = Math.round((Number(d.revenue_gross) / maxDivRevenue) * 100);
                  return (
                    <div key={d.slug} className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <div>
                          <span className="font-semibold text-ink">{d.division_name}</span>
                          <span className="ml-2 text-xs text-ink-muted">{d.order_count} orders</span>
                        </div>
                        <span className="font-semibold text-ink">{formatINR(d.revenue_gross)}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-stone-200 overflow-hidden">
                        <div
                          style={{ width: `${Math.max(4, pct)}%`, backgroundColor: d.accent_color }}
                          className="h-full rounded-full transition-all"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {overview.recentNotifications?.length > 0 && (
              <div className="rounded-3xl border border-stone-300/90 bg-white p-6 space-y-3 shadow-sm">
                <h3 className="font-normal text-lg text-ink flex items-center gap-2">
                  <Bell className="w-4 h-4 text-forest" /> Recent Notification Events
                </h3>
                <div className="divide-y divide-stone-200">
                  {overview.recentNotifications.slice(0, 6).map((n) => (
                    <div key={n.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-semibold text-ink">{n.subject}</span>
                        <span className="ml-2 text-ink-muted">→ {n.recipient_email}</span>
                      </div>
                      <span className="text-ink-muted">{formatDateTime(n.sent_at)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* USERS TAB (Create Admin/User + Enable/Disable + Cascade Delete Customer) */}
        {tab === 'users' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-stone-300/90 bg-white px-5 py-4 shadow-sm">
              <div>
                <h2 className="text-lg font-normal text-ink">Users &amp; Administrators ({users.length})</h2>
                <p className="text-xs text-ink-muted">
                  Create new administrator accounts, toggle customer access, or permanently delete test users.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateUserModal(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-forest hover:bg-forest-dark text-white text-xs font-semibold transition-colors shadow-sm"
              >
                <UserPlus className="w-4 h-4" /> Create Admin
              </button>
            </div>

            <div className="rounded-3xl border border-stone-300/90 bg-white overflow-x-auto shadow-sm">
              <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-300 bg-stone-100 uppercase tracking-wider text-ink font-semibold">
                <tr>
                  <th className="p-4">User</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Orders</th>
                  <th className="p-4">Total Spent</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-stone-50/70 transition-colors">
                    <td className="p-4">
                      <div className="font-semibold text-ink">{u.full_name}</div>
                      <div className="text-ink-muted">{u.email}</div>
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full uppercase text-[11px] font-semibold border ${
                          u.role === 'admin'
                            ? 'bg-copper-light text-copper-dark border-copper/30'
                            : 'bg-stone-100 text-ink border-stone-300'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="p-4 font-semibold text-ink">{u.order_count}</td>
                    <td className="p-4 font-semibold text-ink">{formatINR(u.total_spent)}</td>
                    <td className="p-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          u.is_active
                            ? 'bg-forest-light text-forest-dark border-forest/25'
                            : 'bg-red-100 text-red-800 border-red-200'
                        }`}
                      >
                        {u.is_active ? 'ACTIVE' : 'DISABLED'}
                      </span>
                    </td>
                    <td className="p-4">
                      {u.role !== 'admin' ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => handleToggleUser(u)}
                            className="px-3.5 py-1.5 rounded-full border border-stone-300 bg-stone-50 text-ink hover:border-ink font-semibold transition-colors"
                          >
                            {u.is_active ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTargetUser(u)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-red-200 bg-red-50 text-red-800 hover:bg-red-600 hover:text-white font-semibold transition-colors"
                            title="Delete user and all their orders"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        </div>
                      ) : (
                        <span className="text-ink-muted text-[11px]">Protected</span>
                      )}
                    </td>
                  </tr>
                ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* EXTENSIBLE CATALOG & TEMPLATES TAB (§14) */}
        {tab === 'catalog' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleCreateProduct} className="rounded-3xl border border-stone-300/90 bg-white p-6 space-y-4 shadow-sm">
              <h2 className="font-normal text-lg text-ink flex items-center gap-2">
                <Plus className="w-4 h-4 text-forest" /> Add Parametric Product
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1">Division</label>
                  <select
                    value={newProduct.divisionId}
                    onChange={(e) => setNewProduct({ ...newProduct, divisionId: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-3 py-2 text-ink focus:outline-none focus:border-forest focus:bg-white"
                  >
                    {divisions.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1">Slug</label>
                  <input
                    required
                    placeholder="e.g. waterproof-bottle-label"
                    value={newProduct.slug}
                    onChange={(e) => setNewProduct({ ...newProduct, slug: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-3 py-2 text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:bg-white"
                  />
                </div>
              </div>
              <div className="text-sm space-y-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1">Product Name</label>
                  <input
                    required
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-3 py-2 text-ink focus:outline-none focus:border-forest focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1">Summary</label>
                  <input
                    required
                    value={newProduct.summary}
                    onChange={(e) => setNewProduct({ ...newProduct, summary: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-3 py-2 text-ink focus:outline-none focus:border-forest focus:bg-white"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div>
                    <label className="block text-[11px] uppercase text-ink-muted mb-1">Min W (mm)</label>
                    <input
                      type="number"
                      min={10}
                      value={newProduct.minWidthMm}
                      onChange={(e) => setNewProduct({ ...newProduct, minWidthMm: Number(e.target.value) })}
                      className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-2.5 py-1.5 text-ink focus:outline-none focus:border-forest focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase text-ink-muted mb-1">Max W (mm)</label>
                    <input
                      type="number"
                      min={20}
                      value={newProduct.maxWidthMm}
                      onChange={(e) => setNewProduct({ ...newProduct, maxWidthMm: Number(e.target.value) })}
                      className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-2.5 py-1.5 text-ink focus:outline-none focus:border-forest focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase text-ink-muted mb-1">Min H (mm)</label>
                    <input
                      type="number"
                      min={10}
                      value={newProduct.minHeightMm}
                      onChange={(e) => setNewProduct({ ...newProduct, minHeightMm: Number(e.target.value) })}
                      className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-2.5 py-1.5 text-ink focus:outline-none focus:border-forest focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase text-ink-muted mb-1">Max H (mm)</label>
                    <input
                      type="number"
                      min={20}
                      value={newProduct.maxHeightMm}
                      onChange={(e) => setNewProduct({ ...newProduct, maxHeightMm: Number(e.target.value) })}
                      className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-2.5 py-1.5 text-ink focus:outline-none focus:border-forest focus:bg-white"
                    />
                  </div>
                </div>
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-forest hover:bg-forest-dark text-white text-sm font-semibold transition-colors"
              >
                Create Parametric Product
              </button>
            </form>

            <form onSubmit={handleCreateDivision} className="rounded-3xl border border-stone-300/90 bg-white p-6 space-y-4 shadow-sm">
              <h2 className="font-normal text-lg text-ink flex items-center gap-2">
                <Plus className="w-4 h-4 text-copper-dark" /> Add New Division (Zero Rework)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1">Slug</label>
                  <input
                    required
                    placeholder="e.g. woven-patches"
                    value={newDivision.slug}
                    onChange={(e) => setNewDivision({ ...newDivision, slug: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-3 py-2 text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1">Division Name</label>
                  <input
                    required
                    placeholder="e.g. Woven Patches"
                    value={newDivision.name}
                    onChange={(e) => setNewDivision({ ...newDivision, name: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-3 py-2 text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:bg-white"
                  />
                </div>
              </div>
              <div className="text-sm space-y-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1">Tagline</label>
                  <input
                    required
                    value={newDivision.tagline}
                    onChange={(e) => setNewDivision({ ...newDivision, tagline: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-3 py-2 text-ink focus:outline-none focus:border-forest focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1">Description</label>
                  <input
                    required
                    value={newDivision.description}
                    onChange={(e) => setNewDivision({ ...newDivision, description: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-3 py-2 text-ink focus:outline-none focus:border-forest focus:bg-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-obsidian hover:bg-obsidian-soft text-white text-sm font-semibold transition-colors"
              >
                Create Print Division
              </button>
            </form>

            {/* Starter Templates List */}
            <div className="lg:col-span-2 rounded-3xl border border-stone-300/90 bg-white p-6 space-y-4 shadow-sm">
              <h2 className="font-normal text-lg text-ink">Starter Studio Templates ({templates.length})</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {templates.map((t) => (
                  <div
                    key={t.id}
                    className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-ink">{t.name}</div>
                      <div className="text-ink-muted mt-0.5">
                        {t.product_name} • {t.elements.length} layers
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteTemplate(t.id)}
                      className="p-2 rounded-full text-red-700 hover:bg-red-100 transition-colors"
                      title="Delete template"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SETTINGS TAB (Profile UI with Edit -> Save lock) */}
        {tab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              <ProfileSettingsCard
                user={user}
                subtitle="Production Administrator profile details. Click Edit Profile to unlock changes."
                onSaved={async () => {
                  setErr('');
                  await refreshUser();
                  setMsg('Administrator profile updated.');
                }}
                onError={(message) => {
                  setMsg('');
                  setErr(message);
                }}
              />
            </div>

            <div className="lg:col-span-5 rounded-3xl border border-stone-300/90 bg-white p-6 sm:p-7 space-y-4 shadow-sm">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full bg-obsidian text-forest-bright flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-normal text-lg text-ink">Production Access &amp; Console</h2>
                  <p className="text-xs text-ink-muted">Administrator workspace overview</p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between rounded-2xl bg-stone-50 border border-stone-200 px-4 py-2.5">
                  <span className="text-ink-muted">Role Scope</span>
                  <span className="font-semibold text-copper-dark">Admin Console Only</span>
                </div>
                <div className="flex items-center justify-between rounded-2xl bg-stone-50 border border-stone-200 px-4 py-2.5">
                  <span className="text-ink-muted">Approval Gate Enforcement</span>
                  <span className="font-semibold text-forest-dark">Active</span>
                </div>
                <div className="flex items-center justify-between rounded-2xl bg-stone-50 border border-stone-200 px-4 py-2.5">
                  <span className="text-ink-muted">Tab Session Isolation</span>
                  <span className="font-semibold text-ink">Per-Tab Token</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create Admin / User Modal */}
      {showCreateUserModal && (
        <div
          onClick={() => !creatingUser && setShowCreateUserModal(false)}
          className="fixed inset-0 z-50 bg-obsidian/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleCreateUserAccount}
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full rounded-3xl bg-white border border-stone-300 overflow-hidden shadow-2xl animate-fadeUp p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-copper-light text-copper-dark flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-normal text-lg text-ink">Create Admin / Staff Account</h3>
                  <p className="text-xs text-ink-muted">Add a new Administrator or Customer directly.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !creatingUser && setShowCreateUserModal(false)}
                className="p-1.5 rounded-full hover:bg-stone-100 text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1">
                    Full Name
                  </label>
                  <div className="flex items-center gap-2 rounded-xl border border-stone-300 bg-stone-50/70 px-3 focus-within:border-forest focus-within:bg-white">
                    <User className="w-4 h-4 text-ink-muted shrink-0" />
                    <input
                      required
                      placeholder="e.g. Vikram Rao"
                      value={newUserForm.fullName}
                      onChange={(e) => setNewUserForm({ ...newUserForm, fullName: e.target.value })}
                      className="flex-1 min-w-0 bg-transparent py-2 text-xs text-ink focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1">
                    Account Role
                  </label>
                  <select
                    value={newUserForm.role}
                    onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-3 py-2 text-xs text-ink font-semibold focus:outline-none focus:border-forest focus:bg-white"
                  >
                    <option value="admin">Administrator (Production Console)</option>
                    <option value="customer">Customer (Customer Portal)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1">
                  Email Address
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-stone-300 bg-stone-50/70 px-3 focus-within:border-forest focus-within:bg-white">
                  <Mail className="w-4 h-4 text-ink-muted shrink-0" />
                  <input
                    type="email"
                    required
                    placeholder="admin2@digitalheroes.in"
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    className="flex-1 min-w-0 bg-transparent py-2 text-xs text-ink focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1">
                  Password
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-stone-300 bg-stone-50/70 px-3 focus-within:border-forest focus-within:bg-white">
                  <Lock className="w-4 h-4 text-ink-muted shrink-0" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Minimum 6 characters"
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    className="flex-1 min-w-0 bg-transparent py-2 text-xs text-ink focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1">
                    Company / Studio
                  </label>
                  <div className="flex items-center gap-2 rounded-xl border border-stone-300 bg-stone-50/70 px-3 focus-within:border-forest focus-within:bg-white">
                    <Building2 className="w-4 h-4 text-ink-muted shrink-0" />
                    <input
                      value={newUserForm.companyName}
                      onChange={(e) => setNewUserForm({ ...newUserForm, companyName: e.target.value })}
                      className="flex-1 min-w-0 bg-transparent py-2 text-xs text-ink focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1">
                    Phone
                  </label>
                  <div className="flex items-center gap-2 rounded-xl border border-stone-300 bg-stone-50/70 px-3 focus-within:border-forest focus-within:bg-white">
                    <Phone className="w-4 h-4 text-ink-muted shrink-0" />
                    <input
                      placeholder="+91 98..."
                      value={newUserForm.phone}
                      onChange={(e) => setNewUserForm({ ...newUserForm, phone: e.target.value })}
                      className="flex-1 min-w-0 bg-transparent py-2 text-xs text-ink focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-stone-200">
              <button
                type="button"
                disabled={creatingUser}
                onClick={() => setShowCreateUserModal(false)}
                className="px-4 py-2 rounded-full border border-stone-300 bg-stone-50 text-ink text-xs font-semibold hover:border-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingUser}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-forest hover:bg-forest-dark disabled:opacity-60 text-white text-xs font-semibold transition-colors"
              >
                {creatingUser ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
                {creatingUser ? 'Creating...' : `Create ${newUserForm.role === 'admin' ? 'Admin' : 'Customer'}`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete User Confirmation Modal */}
      {deleteTargetUser && (
        <div
          onClick={() => !deletingUser && setDeleteTargetUser(null)}
          className="fixed inset-0 z-50 bg-obsidian/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full rounded-3xl bg-white border border-stone-300 overflow-hidden shadow-2xl animate-fadeUp p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-red-100 text-red-800 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-normal text-lg text-ink">Delete Customer Account?</h3>
                  <p className="text-xs text-ink-muted">{deleteTargetUser.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !deletingUser && setDeleteTargetUser(null)}
                className="p-1.5 rounded-full hover:bg-stone-100 text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-ink-muted leading-relaxed">
              This will permanently remove <span className="font-semibold text-ink">{deleteTargetUser.full_name}</span> along with{' '}
              <span className="font-semibold text-ink">{deleteTargetUser.order_count} order(s)</span>, all versioned proofs,
              approval logs, saved designs, generated print files, and alerts.
            </p>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deletingUser}
                onClick={() => setDeleteTargetUser(null)}
                className="px-4 py-2 rounded-full border border-stone-300 bg-stone-50 text-ink text-xs font-semibold hover:border-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingUser}
                onClick={handleConfirmDeleteUser}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deletingUser ? 'Deleting...' : 'Permanently Delete User'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Proof Inspection & Revision Modal */}
      {inspectOrder && (
        <div
          onClick={() => setInspectOrder(null)}
          className="fixed inset-0 z-50 bg-obsidian/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-2xl w-full rounded-3xl bg-white border border-stone-300 overflow-hidden shadow-2xl animate-fadeUp"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 bg-stone-50">
              <div>
                <div className="text-xs uppercase tracking-wider text-copper-dark font-semibold">
                  {inspectOrder.order_code} · Proof v{inspectOrder.proofs?.[0]?.version}
                </div>
                <h3 className="font-normal text-lg text-ink">{inspectOrder.product_name}</h3>
              </div>
              <button
                onClick={() => setInspectOrder(null)}
                className="p-2 rounded-full hover:bg-stone-200 text-ink transition-colors"
                aria-label="Close proof modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {inspectOrder.proofs?.[0]?.preview_svg && (
                <div
                  className="bg-stone-50 rounded-2xl border border-stone-200 p-4 max-w-md mx-auto"
                  dangerouslySetInnerHTML={{ __html: inspectOrder.proofs[0].preview_svg }}
                />
              )}
              {inspectOrder.proofs?.[0]?.customer_comment && (
                <div className="rounded-2xl bg-copper-light/70 border border-copper/30 px-4 py-2.5 text-xs text-copper-dark font-medium">
                  Customer note: &ldquo;{inspectOrder.proofs[0].customer_comment}&rdquo;
                </div>
              )}
              {!inspectOrder.proof_approved && (
                <div className="space-y-3 pt-3 border-t border-stone-200">
                  <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-semibold">
                    Pre-Press Note for Next Proof Version
                  </label>
                  <input
                    value={proofNoteInput}
                    onChange={(e) => setProofNoteInput(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs text-ink focus:outline-none focus:border-forest"
                  />
                  <button
                    type="button"
                    onClick={() => handleIssueProofVersion(inspectOrder.id, proofNoteInput)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-copper-deep hover:bg-copper-dark text-white text-xs font-semibold transition-colors shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Issue Proof v{(inspectOrder.proofs?.[0]?.version || 0) + 1} to Customer
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
