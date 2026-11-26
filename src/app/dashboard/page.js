'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  FileDown,
  Loader2,
  Lock,
  MessageSquareWarning,
  Package,
  Paintbrush,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { apiFetch, getAuthorizedDownloadUrl } from '../../lib/api';
import { formatDateTime, formatINR } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import SlidingPillTabs from '../../components/SlidingPillTabs';
import ProfileSettingsCard from '../../components/ProfileSettingsCard';

const PIPELINE = ['QUOTE', 'ORDER', 'ARTWORK', 'PROOF', 'PRODUCTION', 'COMPLETED'];

/**
 * Customer Dashboard (PRD §09 & §10).
 * Centered attractive sliding pill tabs, clearable notifications, cascade account deletion,
 * 6-stage pipeline progress, versioned proofs (v1..vN), saved designs, and PDF invoices.
 */
export default function CustomerDashboard() {
  const { user, loading, refreshUser, deleteAccount } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [designs, setDesigns] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [tab, setTab] = useState('orders');
  const [selectedProofIdx, setSelectedProofIdx] = useState({});
  const [revisionText, setRevisionText] = useState({});
  const [reorderQty, setReorderQty] = useState({});
  const [busyKey, setBusyKey] = useState('');
  const [deleteModalTarget, setDeleteModalTarget] = useState(null); // { type: 'order', order } | { type: 'proof', order, proof }
  const [deletingItem, setDeletingItem] = useState(false);
  const [confirmDeleteSelf, setConfirmDeleteSelf] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  async function loadAll() {
    try {
      const [oRes, dRes, nRes] = await Promise.all([
        apiFetch('/customer/orders'),
        apiFetch('/customer/designs'),
        apiFetch('/customer/notifications'),
      ]);
      setOrders(oRes.orders || []);
      setDesigns(dRes.designs || []);
      setNotifications(nRes.notifications || []);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  useEffect(() => {
    if (user?.role === 'customer') {
      loadAll();
    }
  }, [user]);

  async function handleApproveProof(orderId, proofId) {
    setErrorMsg('');
    setStatusMsg('');
    setBusyKey(`approve-${proofId}`);
    const tid = toast.loading('Approving proof & unlocking press files...', 'Approving Proof');
    try {
      await apiFetch(`/customer/orders/${orderId}/proofs/${proofId}/approve`, {
        method: 'POST',
        body: { comment: 'Approved via Customer Portal' },
      });
      const msgText = 'Proof approved! Production files are now unlocked and sent to press.';
      setStatusMsg(msgText);
      toast.update(tid, { type: 'success', title: 'Proof Approved', message: msgText });
      loadAll();
    } catch (err) {
      setErrorMsg(err.message);
      toast.update(tid, { type: 'error', title: 'Approval Failed', message: err.message });
    } finally {
      setBusyKey('');
    }
  }

  async function handleRequestChanges(orderId, proofId) {
    const comment = (revisionText[proofId] || '').trim();
    if (!comment) {
      const msgText = 'Please enter revision notes before requesting changes.';
      setErrorMsg(msgText);
      toast.error(msgText, 'Revision Note Needed');
      return;
    }
    setErrorMsg('');
    setStatusMsg('');
    setBusyKey(`rev-${proofId}`);
    const tid = toast.loading('Sending revision request to pre-press...', 'Requesting Changes');
    try {
      await apiFetch(`/customer/orders/${orderId}/proofs/${proofId}/request-changes`, {
        method: 'POST',
        body: { comment },
      });
      const msgText = 'Change request logged. Pre-press will issue a revised proof version.';
      setStatusMsg(msgText);
      toast.update(tid, { type: 'success', title: 'Revision Requested', message: msgText });
      setRevisionText({ ...revisionText, [proofId]: '' });
      loadAll();
    } catch (err) {
      setErrorMsg(err.message);
      toast.update(tid, { type: 'error', title: 'Request Failed', message: err.message });
    } finally {
      setBusyKey('');
    }
  }

  async function handleReorderOrder(orderId, defaultQty) {
    setErrorMsg('');
    setStatusMsg('');
    setBusyKey(`reorder-${orderId}`);
    const tid = toast.loading('Placing 1-click reorder & generating Proof v1...', 'Reordering');
    try {
      const qty = reorderQty[orderId] || defaultQty;
      const res = await apiFetch(`/customer/orders/${orderId}/reorder`, {
        method: 'POST',
        body: { quantity: Number(qty) },
      });
      const msgText = `1-Click Reorder placed: ${res.orderCode} (Proof v1 ready).`;
      setStatusMsg(msgText);
      toast.update(tid, { type: 'success', title: 'Reorder Placed', message: msgText });
      loadAll();
    } catch (err) {
      setErrorMsg(err.message);
      toast.update(tid, { type: 'error', title: 'Reorder Failed', message: err.message });
    } finally {
      setBusyKey('');
    }
  }

  async function handleReorderDesign(designId, defaultQty) {
    setErrorMsg('');
    setStatusMsg('');
    setBusyKey(`reorder-d-${designId}`);
    const tid = toast.loading('Creating order from saved design...', 'Placing Reorder');
    try {
      const qty = reorderQty[`d-${designId}`] || defaultQty;
      const res = await apiFetch(`/customer/designs/${designId}/reorder`, {
        method: 'POST',
        body: { quantity: Number(qty) },
      });
      const msgText = `1-Click Reorder from saved design placed: ${res.orderCode}`;
      setStatusMsg(msgText);
      toast.update(tid, { type: 'success', title: 'Order Placed', message: msgText });
      setTab('orders');
      loadAll();
    } catch (err) {
      setErrorMsg(err.message);
      toast.update(tid, { type: 'error', title: 'Reorder Failed', message: err.message });
    } finally {
      setBusyKey('');
    }
  }

  async function handleDeleteDesign(id) {
    setErrorMsg('');
    setBusyKey(`del-d-${id}`);
    try {
      await apiFetch(`/customer/designs/${id}`, { method: 'DELETE' });
      setStatusMsg('Saved design removed.');
      toast.success('Saved design deleted.', 'Design Removed');
      loadAll();
    } catch (err) {
      setErrorMsg(err.message);
      toast.error(err.message, 'Delete Failed');
    } finally {
      setBusyKey('');
    }
  }

  async function handleClearAllNotifications() {
    setErrorMsg('');
    setStatusMsg('');
    setBusyKey('clear-notifs');
    try {
      const res = await apiFetch('/customer/notifications', { method: 'DELETE' });
      setNotifications([]);
      const msgText = `Cleared ${res.deletedCount || 0} notification(s).`;
      setStatusMsg(msgText);
      toast.success(msgText, 'Alerts Cleared');
    } catch (err) {
      setErrorMsg(err.message);
      toast.error(err.message, 'Clear Failed');
    } finally {
      setBusyKey('');
    }
  }

  async function handleDeleteOneNotification(id) {
    setErrorMsg('');
    try {
      await apiFetch(`/customer/notifications/${id}`, { method: 'DELETE' });
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      toast.info('Alert dismissed.', 'Dismissed');
    } catch (err) {
      setErrorMsg(err.message);
      toast.error(err.message, 'Failed');
    }
  }

  async function handleConfirmDeleteTarget() {
    if (!deleteModalTarget || deletingItem) return;
    setErrorMsg('');
    setStatusMsg('');
    setDeletingItem(true);

    if (deleteModalTarget.type === 'order') {
      const targetOrder = deleteModalTarget.order;
      const tid = toast.loading(`Deleting order ${targetOrder.order_code}...`);
      try {
        await apiFetch(`/customer/orders/${targetOrder.id}`, { method: 'DELETE' });
        const msgText = `Order ${targetOrder.order_code} and all its proofs were deleted.`;
        setStatusMsg(msgText);
        toast.update(tid, { type: 'success', message: msgText });
        setDeleteModalTarget(null);
        await loadAll();
      } catch (err) {
        setErrorMsg(err.message);
        toast.update(tid, { type: 'error', message: err.message });
      } finally {
        setDeletingItem(false);
      }
      return;
    }

    const { order: targetOrder, proof: targetProof } = deleteModalTarget;
    const tid = toast.loading(`Deleting Proof v${targetProof.version}...`);
    try {
      await apiFetch(`/customer/orders/${targetOrder.id}/proofs/${targetProof.id}`, { method: 'DELETE' });
      const msgText = `Proof v${targetProof.version} on ${targetOrder.order_code} deleted.`;
      setStatusMsg(msgText);
      toast.update(tid, { type: 'success', message: msgText });
      setSelectedProofIdx((prev) => ({ ...prev, [targetOrder.id]: 0 }));
      setDeleteModalTarget(null);
      await loadAll();
    } catch (err) {
      setErrorMsg(err.message);
      toast.update(tid, { type: 'error', message: err.message });
    } finally {
      setDeletingItem(false);
    }
  }

  async function handleDeleteOwnAccount() {
    setErrorMsg('');
    setDeletingAccount(true);
    const tid = toast.loading('Deleting account and all linked print orders...', 'Deleting Account');
    try {
      await deleteAccount();
      toast.update(tid, { type: 'success', title: 'Account Deleted', message: 'Your account and order history were permanently deleted.' });
      router.push('/auth');
    } catch (err) {
      setErrorMsg(err.message);
      toast.update(tid, { type: 'error', title: 'Deletion Failed', message: err.message });
      setDeletingAccount(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 min-h-[75vh]">
        <div className="h-32 rounded-3xl bg-obsidian/15 animate-pulse" />
        <div className="h-11 w-96 mx-auto rounded-full bg-stone-200 animate-pulse" />
        <div className="h-64 rounded-3xl bg-white border border-stone-200 animate-pulse" />
      </div>
    );
  }

  if (!user || user.role !== 'customer') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="rounded-3xl border border-stone-300 bg-white p-8 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-forest-light text-forest-dark mx-auto flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-normal text-ink">
            {user?.role === 'admin' ? 'Customer Portal Only' : 'Customer Portal'}
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            {user?.role === 'admin'
              ? 'Administrator accounts manage jobs and users in the Production Console, not the Customer Portal.'
              : 'Sign in with a customer account to view orders, approve versioned proofs, download GST tax invoices, and reorder saved designs.'}
          </p>
          <Link
            href={user?.role === 'admin' ? '/admin' : '/auth'}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-forest hover:bg-forest-dark text-white text-sm font-semibold transition-colors shadow-sm"
          >
            {user?.role === 'admin' ? 'Go to Production Console' : 'Sign In as Customer'}
          </Link>
        </div>
      </div>
    );
  }

  const pendingProofsCount = orders.filter((o) => o.proofs?.[0]?.status === 'PENDING').length;

  const tabsConfig = [
    { id: 'orders', label: 'Orders & Proofs', icon: Package, count: orders.length },
    { id: 'designs', label: 'Saved Designs', icon: Paintbrush, count: designs.length },
    { id: 'notifications', label: 'Alerts', icon: Bell, count: notifications.length },
    { id: 'profile', label: 'Account Settings', icon: User },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Boutique-Industrial Obsidian Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-obsidian obsidian-grid text-white p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-md">
        <div className="pointer-events-none -top-16 -right-16 absolute w-52 h-52 rounded-full bg-forest-dark/50 animate-orbFloat" />
        <div className="pointer-events-none -bottom-16 -left-12 absolute w-40 h-40 rounded-full bg-forest-dark/35 animate-orbFloatReverse" />

        <div className="relative space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-forest-bright font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>§ 10 · Customer Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-normal text-white">{user.full_name}</h1>
          <p className="text-xs sm:text-sm text-stone-200">
            {user.company_name || 'Personal Account'} • {user.email}
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-2.5 text-xs">
          <div className="px-4 py-2 rounded-2xl bg-white/10 border border-white/15 text-stone-200">
            Orders: <span className="font-semibold text-white">{orders.length}</span>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-white/10 border border-white/15 text-stone-200">
            Saved Designs: <span className="font-semibold text-white">{designs.length}</span>
          </div>
          <div
            className={`px-4 py-2 rounded-2xl font-semibold border ${
              pendingProofsCount > 0
                ? 'bg-copper-deep text-white border-copper-bright/40'
                : 'bg-forest-dark/80 text-forest-light border-forest-bright/30'
            }`}
          >
            Proofs Pending: {pendingProofsCount}
          </div>
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-forest hover:bg-forest-dark text-white font-semibold transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Print Order</span>
          </Link>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-2xl border border-forest/35 bg-forest-light px-4 py-3 text-sm text-forest-dark font-medium flex items-center gap-2 animate-pageEnter">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 font-medium flex items-center gap-2 animate-pageEnter">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Centered Attractive Sliding Pill Tabs */}
      <SlidingPillTabs tabs={tabsConfig} activeTab={tab} onChange={setTab} centered />

      {/* Smooth Animated Tab Content */}
      <div key={tab} className="animate-pageEnter">
        {/* TAB 1: Orders & Versioned Proofs */}
        {tab === 'orders' && (
          <div className="space-y-5">
            {orders.length === 0 ? (
              <div className="rounded-3xl border border-stone-300 bg-white p-10 text-center space-y-3 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-forest-light text-forest-dark mx-auto flex items-center justify-center">
                  <Package className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-normal text-ink">No print orders placed yet</h2>
                <p className="text-sm text-ink-muted max-w-md mx-auto">
                  Configure exact dimensions in the Print Studio, customize your artwork inside safe lines, and place your first run.
                </p>
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-forest hover:bg-forest-dark text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-4 h-4" /> Open Print Studio
                </Link>
              </div>
            ) : (
              orders.map((order) => {
                const proofs = order.proofs || [];
                const activeIdx = selectedProofIdx[order.id] ?? 0;
                const viewedProof = proofs[activeIdx] || proofs[0];
                const latestProof = proofs[0];
                const stageIdx = PIPELINE.indexOf(order.pipeline_stage);

                return (
                  <div
                    key={order.id}
                    className="rounded-3xl border border-stone-300/90 bg-white p-5 sm:p-6 space-y-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-stone-200">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-lg text-ink">{order.order_code}</span>
                          <span className="px-3 py-0.5 rounded-full text-[11px] font-semibold bg-obsidian text-white">
                            {order.pipeline_stage}
                          </span>
                          {order.proof_approved ? (
                            <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-[11px] bg-forest-light text-forest-dark font-semibold border border-forest/25">
                              <CheckCircle2 className="w-3 h-3" /> Proof Approved
                            </span>
                          ) : latestProof?.status === 'CHANGES_REQUESTED' ? (
                            <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-[11px] bg-red-100 text-red-800 border border-red-200 font-semibold">
                              <MessageSquareWarning className="w-3 h-3" /> Revision Requested
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-[11px] bg-copper-light text-copper-dark border border-copper/30 font-semibold">
                              <Clock className="w-3 h-3" /> Proof Action Needed
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-semibold text-ink mt-2">
                          {order.division_name} — {order.product_name}
                        </div>
                        <div className="text-xs text-ink-muted mt-0.5">
                          {order.config.widthMm}×{order.config.heightMm}mm • {order.config.materialName} • {order.quantity} units ({order.discount_pct}% vol discount)
                          {order.csvRowCount > 0 ? ` • ${order.csvRowCount} CSV Rows` : ''}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="text-right mr-1">
                          <div className="text-[11px] text-ink-muted">Total Paid (GST Incl.)</div>
                          <div className="font-semibold text-xl text-ink">{formatINR(order.total_gross)}</div>
                        </div>
                        <a
                          href={getAuthorizedDownloadUrl(`/customer/orders/${order.id}/invoice`)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-300 bg-stone-50 text-ink text-xs font-semibold hover:border-ink hover:bg-stone-100 transition-colors"
                        >
                          <FileDown className="w-3.5 h-3.5 text-forest" /> Invoice PDF
                        </a>
                        <div className="inline-flex items-center rounded-full border border-stone-300 bg-stone-50 overflow-hidden shadow-xs">
                          <span className="pl-3 pr-1 text-[11px] text-ink-muted font-medium">Qty</span>
                          <input
                            type="number"
                            min={1}
                            value={reorderQty[order.id] ?? order.quantity}
                            onChange={(e) => setReorderQty({ ...reorderQty, [order.id]: e.target.value })}
                            className="w-14 px-1.5 py-1.5 text-xs font-semibold text-ink bg-transparent text-center focus:outline-none"
                            title="Quantity for reorder"
                          />
                          <button
                            onClick={() => handleReorderOrder(order.id, order.quantity)}
                            disabled={busyKey === `reorder-${order.id}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-forest hover:bg-forest-dark disabled:opacity-70 text-white text-xs font-semibold transition-colors"
                          >
                            {busyKey === `reorder-${order.id}` ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <RefreshCw className="w-3.5 h-3.5" />
                            )}{' '}
                            {busyKey === `reorder-${order.id}` ? 'Placing...' : '1-Click Reorder'}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDeleteModalTarget({ type: 'order', order })}
                          className="p-2 rounded-full border border-red-200 bg-red-50 text-red-700 hover:bg-red-600 hover:text-white transition-colors"
                          title="Delete order"
                          aria-label={`Delete order ${order.order_code}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Visual 6-Stage Pipeline Progress */}
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {PIPELINE.map((stage, i) => {
                        const done = i < stageIdx;
                        const current = i === stageIdx;
                        return (
                          <div
                            key={stage}
                            className={`px-2.5 py-2 rounded-xl text-center text-[11px] font-semibold border flex items-center justify-center gap-1 transition-colors ${
                              current
                                ? 'bg-obsidian text-forest-bright border-obsidian shadow-sm'
                                : done
                                ? 'bg-forest-light text-forest-dark border-forest/30'
                                : 'bg-stone-50 text-ink-muted border-stone-200'
                            }`}
                          >
                            {done && <Check className="w-3 h-3 shrink-0" />}
                            <span>{stage}</span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Versioned Proof Box */}
                    {!viewedProof ? (
                      <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs text-ink-muted flex items-center justify-between gap-2">
                        <span>No proof versions available on this order. Pre-press can issue a fresh proof version.</span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                        <div className="lg:col-span-5 rounded-2xl border border-stone-300 bg-stone-50 p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <div className="flex items-center gap-1.5">
                              {proofs.map((p, idx) => (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => setSelectedProofIdx({ ...selectedProofIdx, [order.id]: idx })}
                                  className={`px-2.5 py-0.5 rounded-full font-semibold transition-colors ${
                                    idx === activeIdx
                                      ? 'bg-obsidian text-white'
                                      : 'bg-white border border-stone-300 text-ink-muted hover:text-ink'
                                  }`}
                                >
                                  v{p.version}
                                </button>
                              ))}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`font-semibold px-2.5 py-0.5 rounded-full border ${
                                  viewedProof.status === 'APPROVED'
                                    ? 'bg-forest-light text-forest-dark border-forest/25'
                                    : viewedProof.status === 'CHANGES_REQUESTED'
                                    ? 'bg-red-100 text-red-800 border-red-200'
                                    : 'bg-copper-light text-copper-dark border-copper/30'
                                }`}
                              >
                                {viewedProof.status}
                              </span>
                              <button
                                type="button"
                                onClick={() => setDeleteModalTarget({ type: 'proof', order, proof: viewedProof })}
                                className="p-1 rounded-full border border-red-200 bg-red-50 text-red-700 hover:bg-red-600 hover:text-white transition-colors"
                                title={`Delete Proof v${viewedProof.version}`}
                                aria-label={`Delete Proof v${viewedProof.version}`}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div
                            className="w-full max-w-sm mx-auto rounded-xl bg-white border border-stone-200 p-3"
                            dangerouslySetInnerHTML={{ __html: viewedProof.preview_svg }}
                          />
                        </div>

                        <div className="lg:col-span-7 space-y-3">
                          <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 text-xs text-ink-muted leading-relaxed">
                            <span className="font-semibold text-ink">Pre-Press Note (v{viewedProof.version}):</span>{' '}
                            {viewedProof.admin_note}
                            {viewedProof.customer_comment && (
                              <div className="mt-2 px-3 py-1.5 rounded-xl bg-copper-light/70 border border-copper/25 text-copper-dark font-medium">
                                Your note: &ldquo;{viewedProof.customer_comment}&rdquo;
                              </div>
                            )}
                          </div>

                          {latestProof?.status === 'PENDING' && activeIdx === 0 && (
                            <div className="space-y-3 p-4 rounded-2xl bg-stone-50 border border-stone-300">
                              <button
                                onClick={() => handleApproveProof(order.id, latestProof.id)}
                                disabled={busyKey === `approve-${latestProof.id}`}
                                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-forest hover:bg-forest-dark disabled:opacity-70 text-white text-xs font-semibold shadow-sm transition-colors"
                              >
                                {busyKey === `approve-${latestProof.id}` ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-4 h-4" />
                                )}
                                {busyKey === `approve-${latestProof.id}`
                                  ? 'Approving Proof...'
                                  : `Approve Proof v${latestProof.version} & Send to Press`}
                              </button>
                              <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-stone-200">
                                <input
                                  type="text"
                                  value={revisionText[latestProof.id] || ''}
                                  onChange={(e) => setRevisionText({ ...revisionText, [latestProof.id]: e.target.value })}
                                  placeholder="Need edits? Describe revision (e.g. enlarge runner name)..."
                                  className="flex-1 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest"
                                />
                                <button
                                  onClick={() => handleRequestChanges(order.id, latestProof.id)}
                                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full border border-copper bg-white text-copper-dark text-xs font-semibold hover:bg-copper-light transition-colors"
                                >
                                  <MessageSquareWarning className="w-3.5 h-3.5" /> Request Revision
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Approval History Trail */}
                          <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 text-xs text-ink-muted space-y-1.5">
                            <div className="text-[11px] font-semibold text-ink uppercase tracking-wider">
                              Approval &amp; Version Audit Log
                            </div>
                            {order.approvalLogs?.map((log) => (
                              <div key={log.id} className="leading-relaxed">
                                <span className="font-semibold text-ink">
                                  v{log.version} [{log.action}]
                                </span>{' '}
                                by <span className="text-ink font-medium">{log.actor_name}</span> — {log.comment}{' '}
                                <span className="text-[11px] text-ink-muted">({formatDateTime(log.created_at)})</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: Saved Designs with Live Visual Thumbnails & Print Score */}
        {tab === 'designs' && (
          <div>
            {designs.length === 0 ? (
              <div className="rounded-3xl border border-stone-300 bg-white p-10 text-center space-y-3 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-copper-light text-copper-dark mx-auto flex items-center justify-center">
                  <Paintbrush className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-normal text-ink">No saved studio designs yet</h2>
                <p className="text-sm text-ink-muted max-w-md mx-auto">
                  Save any custom artwork directly in the Print Studio to edit later or reorder in one click.
                </p>
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-forest hover:bg-forest-dark text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-4 h-4" /> Create a Design
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {designs.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-3xl border border-stone-300/90 bg-white overflow-hidden flex flex-col justify-between shadow-sm"
                  >
                    <div>
                      {d.previewSvg && (
                        <div
                          className="bg-stone-50 p-4 border-b border-stone-200 flex items-center justify-center h-44 overflow-hidden"
                          dangerouslySetInnerHTML={{ __html: d.previewSvg }}
                        />
                      )}
                      <div className="p-5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-forest font-semibold">{d.division_name}</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-forest-light text-forest-dark font-semibold border border-forest/25">
                            Score: {d.design_score}/100
                          </span>
                        </div>
                        <h3 className="font-normal text-base text-ink mt-2">{d.title}</h3>
                        <p className="text-xs text-ink-muted mt-1">
                          {d.product_name} • {d.config.widthMm}×{d.config.heightMm}mm • {d.config.quantity} units
                        </p>
                      </div>
                    </div>

                    <div className="px-5 pb-5 flex flex-wrap items-center gap-2">
                      <Link
                        href={`/studio?designId=${d.id}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-stone-300 bg-stone-50 text-ink text-xs font-semibold hover:border-ink transition-colors"
                      >
                        <Paintbrush className="w-3.5 h-3.5" /> Edit
                      </Link>
                      <button
                        onClick={() => handleReorderDesign(d.id, d.config.quantity)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-full bg-forest text-white text-xs font-semibold hover:bg-forest-dark transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> 1-Click Reorder
                      </button>
                      <button
                        onClick={() => handleDeleteDesign(d.id)}
                        className="p-2 rounded-full border border-stone-300 bg-stone-50 text-red-700 hover:bg-red-50 transition-colors"
                        title="Delete saved design"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Notifications Log with Clear All + Individual Dismiss */}
        {tab === 'notifications' && (
          <div className="rounded-3xl border border-stone-300/90 bg-white shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-200 bg-stone-50 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-forest-light text-forest-dark flex items-center justify-center">
                  <Bell className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-base font-normal text-ink">Notifications &amp; Order Alerts</h2>
                  <p className="text-[11px] text-ink-muted">{notifications.length} alert(s) in your inbox</p>
                </div>
              </div>
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllNotifications}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-red-200 bg-red-50 text-red-800 hover:bg-red-600 hover:text-white text-xs font-semibold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear All Alerts
                </button>
              )}
            </div>

            <div className="divide-y divide-stone-200">
              {notifications.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <Bell className="w-6 h-6 text-ink-muted mx-auto" />
                  <div className="text-sm text-ink font-medium">All caught up — no alerts</div>
                  <div className="text-xs text-ink-muted">
                    Order confirmations, proof alerts, and production updates appear here.
                  </div>
                </div>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="p-5 flex items-start justify-between gap-3.5 hover:bg-stone-50/70 transition-colors">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-forest-light text-forest-dark flex items-center justify-center shrink-0">
                        <Bell className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-ink">{n.subject}</div>
                        <div className="text-xs text-ink-muted mt-0.5 leading-relaxed">{n.body}</div>
                        <div className="text-[11px] text-ink-muted mt-1">{formatDateTime(n.sent_at)}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteOneNotification(n.id)}
                      className="p-1.5 rounded-full text-ink-muted hover:text-red-700 hover:bg-red-50 transition-colors shrink-0"
                      title="Clear this alert"
                      aria-label="Clear alert"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 4: Account Settings (Edit -> Save lock + Cascade Delete Account) */}
        {tab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              <ProfileSettingsCard
                user={user}
                subtitle="Keep your billing and dispatch contact details up to date."
                onSaved={async () => {
                  setErrorMsg('');
                  await refreshUser();
                  setStatusMsg('Account profile updated.');
                }}
                onError={(message) => {
                  setStatusMsg('');
                  setErrorMsg(message);
                }}
              />
            </div>

            {/* Danger Zone: Cascade Self-Delete Account */}
            <div className="lg:col-span-5 rounded-3xl border border-red-200 bg-white p-6 sm:p-7 space-y-4 shadow-sm">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full bg-red-100 text-red-800 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-normal text-lg text-ink">Delete Account</h2>
                  <p className="text-xs text-ink-muted">Permanent account &amp; order removal</p>
                </div>
              </div>

              <p className="text-xs text-ink-muted leading-relaxed">
                Deleting your customer account permanently removes your profile, all <span className="font-semibold text-ink">{orders.length} order(s)</span>,
                versioned proofs, approval audit logs, <span className="font-semibold text-ink">{designs.length} saved design(s)</span>, and notifications.
                This cannot be undone.
              </p>

              {!confirmDeleteSelf ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteSelf(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-red-300 bg-red-50 text-red-800 hover:bg-red-600 hover:text-white text-xs font-semibold transition-colors"
                >
                  <Trash2 className="w-4 h-4" /> Delete My Account
                </button>
              ) : (
                <div className="rounded-2xl bg-red-50 border border-red-200 p-4 space-y-3 animate-pageEnter">
                  <div className="text-xs font-semibold text-red-900">
                    Confirm permanent deletion of {user.email} and all its orders?
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={deletingAccount}
                      onClick={handleDeleteOwnAccount}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {deletingAccount ? 'Deleting everything...' : 'Yes, Delete Everything'}
                    </button>
                    <button
                      type="button"
                      disabled={deletingAccount}
                      onClick={() => setConfirmDeleteSelf(false)}
                      className="px-4 py-2 rounded-full border border-stone-300 bg-white text-ink text-xs font-semibold hover:border-ink transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Delete Order / Proof Confirmation Modal */}
      {deleteModalTarget && (
        <div
          onClick={() => !deletingItem && setDeleteModalTarget(null)}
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
                  <h3 className="font-normal text-lg text-ink">
                    {deleteModalTarget.type === 'order'
                      ? `Delete Order ${deleteModalTarget.order.order_code}?`
                      : `Delete Proof v${deleteModalTarget.proof.version}?`}
                  </h3>
                  <p className="text-xs text-ink-muted">
                    {deleteModalTarget.order.product_name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !deletingItem && setDeleteModalTarget(null)}
                className="p-1.5 rounded-full hover:bg-stone-100 text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-ink-muted leading-relaxed">
              {deleteModalTarget.type === 'order'
                ? 'This will permanently delete this order along with all its proofs, approval audit trail, notifications, and uploaded press files.'
                : 'This will permanently remove this proof version and its approval log from this order.'}
            </p>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deletingItem}
                onClick={() => setDeleteModalTarget(null)}
                className="px-4 py-2 rounded-full border border-stone-300 bg-stone-50 text-ink text-xs font-semibold hover:border-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingItem}
                onClick={handleConfirmDeleteTarget}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
              >
                {deletingItem ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                {deletingItem
                  ? 'Deleting...'
                  : deleteModalTarget.type === 'order'
                  ? 'Delete Order'
                  : `Delete Proof v${deleteModalTarget.proof.version}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
