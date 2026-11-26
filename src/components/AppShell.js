'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Navbar from './Navbar';

/**
 * Wraps the app layout and hides the global Header (Navbar) and Footer
 * when viewing the Login / Sign Up page (/auth) for a clean full-screen experience.
 */
export default function AppShell({ children }) {
  const pathname = usePathname();
  const isAuthPage = pathname === '/auth' || pathname?.startsWith('/auth/');

  if (isAuthPage) {
    return <main className="flex-1 min-h-screen">{children}</main>;
  }

  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <footer className="bg-obsidian text-stone-200 border-t border-white/10 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
            <div className="md:col-span-6 space-y-3">
              <Link href="/" className="inline-block rounded-xl bg-stone-50 px-3 py-1.5">
                <img src="/log.svg" alt="Printer Sticker Hub" className="h-8 w-auto object-contain" />
              </Link>
              <div className="text-2xl font-normal text-white tracking-tight">
                Six print divisions,{' '}
                <span className="text-forest-bright">one owned platform.</span>
              </div>
              <p className="text-xs text-stone-300/80 max-w-md leading-relaxed">
                Boutique-industrial web-to-print infrastructure featuring parametric product sizing,
                safe-zone design editing, versioned proof control, and server-side CSV &amp; 300 DPI PDF generation.
              </p>
            </div>

            <div className="md:col-span-3 space-y-2 text-xs">
              <div className="uppercase tracking-wider text-stone-300/60 mb-2">Platform</div>
              <div className="flex flex-col gap-1.5">
                <Link href="/" className="hover:text-forest-bright transition-colors">6-Division Hub &amp; Gallery</Link>
                <Link href="/studio" className="hover:text-forest-bright transition-colors">Configure &amp; Design Studio</Link>
                <Link href="/dashboard" className="hover:text-forest-bright transition-colors">Customer Portal</Link>
                <Link href="/admin" className="hover:text-forest-bright transition-colors">Production Console</Link>
              </div>
            </div>

            <div className="md:col-span-3 space-y-2 text-xs">
              <div className="uppercase tracking-wider text-stone-300/60 mb-2">Engine Specs</div>
              <div className="text-[11px] text-stone-300/80 space-y-1">
                <div>• 300–600 DPI Print PDFs</div>
                <div>• Server-Side CSV Merge</div>
                <div>• Strict Proof Approval Gate</div>
                <div>• Xero Accounting Ready</div>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] text-stone-300/60">
            <span>© 2026 DIGITAL HEROES • WEB-TO-PRINT PRD LEVEL 2</span>
            <span>BOUTIQUE INDUSTRIAL • EDITION 2026</span>
          </div>
        </div>
      </footer>
    </>
  );
}
