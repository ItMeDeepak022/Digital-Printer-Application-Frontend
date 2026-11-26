'use client';

import { useLayoutEffect, useRef, useState } from 'react';

const ACTIVE_PILL_GRADIENT = 'linear-gradient(135deg, #2D6A4F 0%, #1B4332 100%)';

/**
 * Reusable centered & smooth sliding rounded pill tab bar with an emerald pill indicator.
 */
export default function SlidingPillTabs({ tabs, activeTab, onChange, centered = true }) {
  const itemRefs = useRef({});
  const [pill, setPill] = useState({ left: 0, width: 0, ready: false });

  useLayoutEffect(() => {
    function measure() {
      const el = itemRefs.current[activeTab];
      if (el) {
        setPill({
          left: el.offsetLeft,
          width: el.offsetWidth,
          ready: true,
        });
      }
    }
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [activeTab, tabs]);

  return (
    <div className={centered ? 'w-full flex justify-center' : 'w-full'}>
      <div
        role="tablist"
        className="relative inline-flex flex-wrap justify-center items-center gap-1 rounded-3xl sm:rounded-full bg-white border border-stone-300/90 p-1.5 shadow-sm"
      >
        {pill.ready && (
          <span
            aria-hidden="true"
            style={{
              width: `${pill.width}px`,
              background: ACTIVE_PILL_GRADIENT,
              boxShadow: '0 4px 14px rgba(45, 106, 79, 0.28)',
              transform: `translate3d(${pill.left - 6}px, 0, 0)`,
              transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1), width 320ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="hidden sm:block absolute top-1.5 bottom-1.5 left-1.5 rounded-full pointer-events-none"
          />
        )}

        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              ref={(el) => {
                if (el) itemRefs.current[t.id] = el;
              }}
              onClick={() => onChange(t.id)}
              style={active ? { background: ACTIVE_PILL_GRADIENT } : undefined}
              className={`relative z-10 inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors duration-200 ${
                active
                  ? 'sm:!bg-none sm:!bg-transparent text-white shadow-sm sm:shadow-none'
                  : 'text-ink-muted hover:text-ink hover:bg-stone-100/70'
              }`}
            >
              {Icon && (
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-forest-light' : 'text-forest'}`} />
              )}
              <span>{t.label}</span>
              {typeof t.count === 'number' && (
                <span
                  className={`ml-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold transition-colors ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-stone-100 text-ink border border-stone-200'
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
