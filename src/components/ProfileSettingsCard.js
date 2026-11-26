'use client';

import { useEffect, useState } from 'react';
import { Building2, Loader2, Mail, Pencil, Phone, Save, ShieldCheck, User, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../context/ToastContext';

/**
 * Reusable Profile & Contact Settings card with explicit Edit -> Save lock behavior.
 * Inputs and "Save Changes" remain disabled until the user clicks "Edit Profile".
 */
export default function ProfileSettingsCard({ user, onSaved, onError, subtitle }) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ fullName: '', companyName: '', phone: '' });

  useEffect(() => {
    if (user) {
      setForm({
        fullName: user.full_name || '',
        companyName: user.company_name || '',
        phone: user.phone || '',
      });
    }
  }, [user]);

  function handleCancelEdit() {
    setForm({
      fullName: user?.full_name || '',
      companyName: user?.company_name || '',
      phone: user?.phone || '',
    });
    setEditing(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!editing || saving) return;
    setSaving(true);
    const tid = toast.loading('Saving profile changes...', 'Updating Profile');
    try {
      await apiFetch('/auth/profile', { method: 'PATCH', body: form });
      await onSaved?.();
      toast.update(tid, { type: 'success', title: 'Profile Updated', message: 'Your contact details have been saved.' });
      setEditing(false);
    } catch (err) {
      toast.update(tid, { type: 'error', title: 'Update Failed', message: err.message });
      onError?.(err.message);
    } finally {
      setSaving(false);
    }
  }

  const isAdmin = user?.role === 'admin';

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-stone-300/90 bg-white p-6 sm:p-7 space-y-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-ink">
          <span
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
              isAdmin ? 'bg-copper-light text-copper-dark' : 'bg-forest-light text-forest-dark'
            }`}
          >
            {isAdmin ? <ShieldCheck className="w-5 h-5" /> : <User className="w-5 h-5" />}
          </span>
          <div>
            <h2 className="font-normal text-lg text-ink">Profile &amp; Account Settings</h2>
            <p className="text-xs text-ink-muted">
              {subtitle || 'Click Edit Profile to unlock fields and enable saving.'}
            </p>
          </div>
        </div>

        <span
          className={`px-3 py-1 rounded-full uppercase text-[11px] font-semibold border ${
            isAdmin
              ? 'bg-copper-light text-copper-dark border-copper/30'
              : 'bg-forest-light text-forest-dark border-forest/25'
          }`}
        >
          {user?.role || 'user'}
        </span>
      </div>

      <div className="space-y-4 text-sm">
        <div>
          <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1.5">
            Email Address
          </label>
          <div className="flex items-center gap-2.5 rounded-2xl border border-stone-200 bg-stone-100/80 px-3.5">
            <Mail className="w-4 h-4 text-ink-muted shrink-0" />
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="flex-1 min-w-0 bg-transparent py-2.5 text-sm text-ink-muted cursor-not-allowed focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1.5">
            Full Name
          </label>
          <div
            className={`flex items-center gap-2.5 rounded-2xl border px-3.5 transition-colors ${
              editing
                ? 'border-stone-300 bg-white focus-within:border-forest'
                : 'border-stone-200 bg-stone-100/80'
            }`}
          >
            <User className="w-4 h-4 text-ink-muted shrink-0" />
            <input
              required
              disabled={!editing}
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="flex-1 min-w-0 bg-transparent py-2.5 text-sm text-ink disabled:text-ink/80 disabled:cursor-not-allowed focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1.5">
              {isAdmin ? 'Organization / Studio' : 'Company Name'}
            </label>
            <div
              className={`flex items-center gap-2.5 rounded-2xl border px-3.5 transition-colors ${
                editing
                  ? 'border-stone-300 bg-white focus-within:border-forest'
                  : 'border-stone-200 bg-stone-100/80'
              }`}
            >
              <Building2 className="w-4 h-4 text-ink-muted shrink-0" />
              <input
                disabled={!editing}
                placeholder="Optional"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="flex-1 min-w-0 bg-transparent py-2.5 text-sm text-ink disabled:text-ink/80 disabled:cursor-not-allowed focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1.5">
              Phone
            </label>
            <div
              className={`flex items-center gap-2.5 rounded-2xl border px-3.5 transition-colors ${
                editing
                  ? 'border-stone-300 bg-white focus-within:border-forest'
                  : 'border-stone-200 bg-stone-100/80'
              }`}
            >
              <Phone className="w-4 h-4 text-ink-muted shrink-0" />
              <input
                disabled={!editing}
                placeholder="+91 98..."
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="flex-1 min-w-0 bg-transparent py-2.5 text-sm text-ink disabled:text-ink/80 disabled:cursor-not-allowed focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Action Bar: Edit unlocks inputs + enables Save */}
      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-stone-200">
        {!editing ? (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-obsidian hover:bg-obsidian-soft text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm"
          >
            <Pencil className="w-4 h-4" /> Edit Profile
          </button>
        ) : (
          <button
            type="button"
            onClick={handleCancelEdit}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-stone-300 bg-stone-50 hover:border-ink text-ink text-xs sm:text-sm font-semibold transition-colors"
          >
            <X className="w-4 h-4" /> Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={!editing || saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-forest hover:bg-forest-dark text-white disabled:bg-stone-200 disabled:text-ink-muted disabled:border disabled:border-stone-300 disabled:cursor-not-allowed text-xs sm:text-sm font-semibold transition-all shadow-sm disabled:shadow-none"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" /> Save Changes
            </>
          )}
        </button>
      </div>
    </form>
  );
}
