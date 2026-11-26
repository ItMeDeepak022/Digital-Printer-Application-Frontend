'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Menu, X, User, ShieldCheck, LogOut, Sparkles, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch } from '../lib/api';

export default function Navbar() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const navRef = useRef(null);
  const itemRefs = useRef({});
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0, ready: false });

  const navLinks = [
    { href: '/', label: 'Product Hub' },
    { href: '/studio', label: 'Print Studio' },
  ];

  // Show strictly the signed-in role's own portal link
  if (user?.role === 'customer') {
    navLinks.push({ href: '/dashboard', label: 'Customer Portal' });
  }
  if (user?.role === 'admin') {
    navLinks.push({ href: '/admin', label: 'Production Console' });
  }

  // Smoothly animate the dark active pill between tabs without snapping
  useLayoutEffect(() => {
    function measure() {
      const activeEl = itemRefs.current[pathname];
      if (activeEl) {
        setPillStyle({
          left: activeEl.offsetLeft,
          width: activeEl.offsetWidth,
          ready: true,
        });
      } else {
        setPillStyle((prev) => ({ ...prev, ready: false }));
      }
    }
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [pathname, user?.role]);

  // Warm catalog cache on idle so Product Hub <-> Print Studio switches instantly
  useEffect(() => {
    apiFetch('/catalog/divisions').catch(() => {});
    apiFetch('/catalog/products').catch(() => {});
    apiFetch('/catalog/gallery').catch(() => {});
  }, []);

  function handleLogout() {
    logout();
    setOpen(false);
    toast.info('You have been signed out.', 'Signed Out');
    router.push('/');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-stone-300/90 bg-stone-50/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo from public/log.svg */}
        <Link href="/" className="flex items-center gap-2 group shrink-0">
          <img
            src="/log.svg"
            alt="Printer Sticker Hub"
            className="h-9 sm:h-10 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]"
          />
        </Link>

        {/* Desktop Nav - Animated Sliding Rounded Pill Toggle */}
        <nav
          ref={navRef}
          className="hidden md:flex relative items-center gap-1 bg-stone-100/95 p-1 rounded-full border border-stone-300/90 shadow-inner"
        >
          {pillStyle.ready && (
            <span
              aria-hidden="true"
              style={{
                width: `${pillStyle.width}px`,
                backgroundColor: '#11131A',
                transform: `translate3d(${pillStyle.left - 4}px, 0, 0)`,
              }}
              className="absolute top-1 bottom-1 left-1 rounded-full shadow-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
            />
          )}

          {navLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                ref={(el) => {
                  if (el) itemRefs.current[item.href] = el;
                }}
                className={`relative z-10 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors duration-200 ${
                  active ? 'text-stone-50' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          {user ? (
            <>
              <Link
                href={user.role === 'admin' ? '/admin' : '/dashboard'}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-stone-300 bg-white text-xs text-ink font-semibold hover:border-ink transition-colors shadow-sm"
              >
                {user.role === 'admin' ? (
                  <ShieldCheck className="w-4 h-4 text-copper-dark" />
                ) : (
                  <User className="w-4 h-4 text-forest" />
                )}
                <span>{user.full_name}</span>
                <span
                  className={`uppercase text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                    user.role === 'admin'
                      ? 'bg-copper-light text-copper-dark'
                      : 'bg-forest-light text-forest-dark'
                  }`}
                >
                  {user.role}
                </span>
              </Link>
              <button
                onClick={handleLogout}
                className="p-2 rounded-full border border-stone-300 bg-white text-ink-muted hover:text-ink hover:border-ink transition-colors"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/auth"
                className="px-3.5 py-2 rounded-full text-xs font-semibold text-ink hover:bg-stone-200/70 transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/studio"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-forest text-white text-xs font-semibold hover:bg-forest-dark transition-colors shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Start Designing
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setOpen((v) => !v)}
          className="md:hidden p-2 rounded-xl border border-stone-300 bg-white text-ink"
          aria-label="Toggle Menu"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="md:hidden border-t border-stone-300 bg-stone-50 px-4 py-4 space-y-2 animate-fadeUp">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`block px-4 py-2.5 rounded-full text-sm font-semibold transition-colors ${
                pathname === item.href ? 'bg-obsidian text-white' : 'text-ink hover:bg-stone-200'
              }`}
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-3 border-t border-stone-200 flex items-center justify-between gap-2">
            {user ? (
              <>
                <span className="text-xs text-ink-muted">
                  {user.full_name} ({user.role})
                </span>
                <button
                  onClick={handleLogout}
                  className="px-3.5 py-1.5 rounded-full bg-stone-200 text-xs text-ink font-semibold"
                >
                  Sign out
                </button>
              </>
            ) : (
              <Link
                href="/auth"
                onClick={() => setOpen(false)}
                className="w-full text-center px-4 py-2.5 rounded-full bg-forest text-white text-sm font-semibold"
              >
                Sign In / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
