'use client';

/**
 * Smooth page transition wrapper used automatically by Next.js App Router
 * whenever switching between tabs/routes (e.g. Product Hub <-> Print Studio).
 */
export default function Template({ children }) {
  return <div className="animate-pageEnter">{children}</div>;
}
