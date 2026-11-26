'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AuthPage() {
  const { login, register } = useAuth();
  const toast = useToast();
  const router = useRouter();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const tid = toast.loading(mode === 'login' ? 'Signing into workspace...' : 'Creating your account...', 'Authenticating');
    try {
      let loggedUser;
      if (mode === 'login') {
        loggedUser = await login(email, password);
      } else {
        loggedUser = await register({ email, password, fullName, companyName, phone });
      }
      toast.update(tid, {
        type: 'success',
        title: mode === 'login' ? 'Welcome Back' : 'Account Created',
        message: `Signed in as ${loggedUser.full_name} (${loggedUser.role}).`,
      });
      router.push(loggedUser.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.message);
      toast.update(tid, { type: 'error', title: 'Authentication Failed', message: err.message });
    } finally {
      setBusy(false);
    }
  }

  function fillDemo(type) {
    setMode('login');
    setError('');
    if (type === 'customer') {
      setEmail('rahul@example.com');
      setPassword('Customer@2026!');
    } else {
      setEmail('admin@digitalheroes.co.uk');
      setPassword('Admin@2026!');
    }
  }

  return (
    <div className="min-h-screen bg-stone-100 industrial-grid flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-[2rem] border border-stone-300 overflow-hidden shadow-2xl bg-stone-50">
        {/* Left Boutique-Industrial Obsidian Panel */}
        <div className="lg:col-span-5 bg-obsidian text-stone-50 p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="pointer-events-none -top-20 -right-20 absolute w-64 h-64 rounded-full bg-forest-dark/55 animate-orbFloat" />
          <div className="pointer-events-none bottom-10 right-10 absolute w-14 h-14 rounded-full bg-copper/85 animate-ballFloat" />
          <div className="pointer-events-none -bottom-24 -left-24 absolute w-60 h-60 rounded-full bg-forest-dark/40 animate-orbFloatReverse" />

          <div className="relative space-y-6">
            <div className="flex items-center justify-between gap-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium text-stone-200 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Hub
              </Link>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-forest-bright font-medium">
                <Sparkles className="w-3.5 h-3.5" />
                6 Print Divisions
              </span>
            </div>

            <div className="inline-block rounded-2xl bg-stone-50 px-3.5 py-2 shadow-sm">
              <img src="/log.svg" alt="Printer Sticker Hub" className="h-8 w-auto object-contain" />
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl font-normal leading-tight text-white">
                One workspace for{' '}
                <span className="text-forest-bright block">every print job.</span>
              </h1>
              <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                Sign in to approve versioned proofs, download GST tax invoices, reorder saved designs in one click,
                or run the internal production pipeline.
              </p>
            </div>
          </div>

          <div className="relative space-y-3 text-xs text-stone-300 mt-10 pt-6 border-t border-white/10">
            {[
              { icon: ShieldCheck, text: 'JWT-secured customer & admin sessions' },
              { icon: Lock, text: 'Customers never see internal press files' },
              { icon: Layers, text: 'Full proof version trail (v1 → vN) & 1-click reorder' },
            ].map(({ icon: ItemIcon, text }) => (
              <div key={text} className="flex items-center gap-2.5">
                <ItemIcon className="w-4 h-4 text-forest-bright shrink-0" />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Sign In / Sign Up Panel */}
        <div className="lg:col-span-7 p-7 sm:p-10 space-y-6 bg-stone-50 flex flex-col justify-center">
          <div key={mode} className="space-y-1 animate-pageEnter">
            <h2 className="text-2xl sm:text-3xl font-normal text-ink tracking-tight">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted">
              {mode === 'login'
                ? 'Sign in to continue to your Customer Portal or Production Console.'
                : 'Register in seconds to design, proof, and order custom print runs.'}
            </p>
          </div>

          {/* Sliding Rounded Pill Toggle */}
          <div className="relative flex items-center rounded-full bg-stone-200 border border-stone-300 p-1 shadow-inner">
            <span
              aria-hidden="true"
              style={{
                width: 'calc(50% - 4px)',
                backgroundColor: '#11131A',
                transform: mode === 'login' ? 'translate3d(0%, 0, 0)' : 'translate3d(100%, 0, 0)',
                transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="absolute top-1 bottom-1 left-1 rounded-full shadow-sm pointer-events-none"
            />
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`relative z-10 flex-1 py-2.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors duration-200 ${
                mode === 'login' ? 'text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <LogIn className="w-4 h-4" />
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`relative z-10 flex-1 py-2.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors duration-200 ${
                mode === 'register' ? 'text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              Sign Up
            </button>
          </div>

          {error && (
            <div className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800 animate-pageEnter">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-sm">
            {/* Smooth Animated Expand / Collapse Container for Sign Up Fields */}
            <div
              style={{
                display: 'grid',
                gridTemplateRows: mode === 'register' ? '1fr' : '0fr',
                opacity: mode === 'register' ? 1 : 0,
                marginBottom: mode === 'register' ? '16px' : '0px',
                transition:
                  'grid-template-rows 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease, margin-bottom 300ms ease',
              }}
              className="!mt-0"
              aria-hidden={mode !== 'register'}
            >
              <div className="overflow-hidden">
                <div className="space-y-3.5 pt-0.5">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1.5">
                      Full Name
                    </label>
                    <div className="flex items-center gap-2.5 rounded-2xl border border-stone-300 bg-white px-3.5 focus-within:border-forest transition-colors">
                      <User className="w-4 h-4 text-ink-muted shrink-0" />
                      <input
                        required={mode === 'register'}
                        tabIndex={mode === 'register' ? 0 : -1}
                        placeholder="e.g. Aarav Sharma"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="flex-1 min-w-0 bg-transparent py-2.5 text-sm text-ink focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1.5">
                        Company / Club
                      </label>
                      <div className="flex items-center gap-2.5 rounded-2xl border border-stone-300 bg-white px-3.5 focus-within:border-forest transition-colors">
                        <Building2 className="w-4 h-4 text-ink-muted shrink-0" />
                        <input
                          tabIndex={mode === 'register' ? 0 : -1}
                          placeholder="Optional"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          className="flex-1 min-w-0 bg-transparent py-2.5 text-sm text-ink focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1.5">
                        Phone
                      </label>
                      <div className="flex items-center gap-2.5 rounded-2xl border border-stone-300 bg-white px-3.5 focus-within:border-forest transition-colors">
                        <Phone className="w-4 h-4 text-ink-muted shrink-0" />
                        <input
                          tabIndex={mode === 'register' ? 0 : -1}
                          placeholder="+91 98..."
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="flex-1 min-w-0 bg-transparent py-2.5 text-sm text-ink focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1.5">
                Email Address
              </label>
              <div className="flex items-center gap-2.5 rounded-2xl border border-stone-300 bg-white px-3.5 focus-within:border-forest transition-colors">
                <Mail className="w-4 h-4 text-ink-muted shrink-0" />
                <input
                  type="email"
                  required
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 min-w-0 bg-transparent py-2.5 text-sm text-ink focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1.5">
                Password
              </label>
              <div className="flex items-center gap-2.5 rounded-2xl border border-stone-300 bg-white px-3.5 focus-within:border-forest transition-colors">
                <Lock className="w-4 h-4 text-ink-muted shrink-0" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="flex-1 min-w-0 bg-transparent py-2.5 text-sm text-ink focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="p-1 text-ink-muted hover:text-ink transition-colors shrink-0"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-full bg-forest hover:bg-forest-dark disabled:opacity-60 text-white font-semibold transition-all shadow-md inline-flex items-center justify-center gap-2"
            >
              {busy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* 1-Click Demo Credentials */}
          <div className="rounded-3xl border border-stone-300 bg-white p-4 space-y-3">
            <div className="flex items-center justify-center gap-1.5 text-[11px] uppercase tracking-wider text-ink-muted font-semibold">
              <KeyRound className="w-3.5 h-3.5 text-copper" />
              <span>Quick 1-Click Demo Autofill</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo('customer')}
                className="flex items-center gap-3 px-4 py-2.5 rounded-full border border-stone-300 hover:border-forest hover:bg-forest-light/25 text-left text-xs transition-all"
              >
                <span className="w-8 h-8 rounded-full bg-forest-light text-forest-dark flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="font-semibold text-ink">Test Customer</div>
                  <div className="text-[11px] text-ink-muted truncate">rahul@example.com</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => fillDemo('admin')}
                className="flex items-center gap-3 px-4 py-2.5 rounded-full border border-stone-300 hover:border-copper hover:bg-copper-light/25 text-left text-xs transition-all"
              >
                <span className="w-8 h-8 rounded-full bg-copper-light text-copper flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="font-semibold text-ink">Admin Console</div>
                  <div className="text-[11px] text-ink-muted truncate">admin@digitalheroes.co.uk</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
