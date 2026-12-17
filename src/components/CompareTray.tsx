import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Scale, X, ArrowRight, Trash2 } from 'lucide-react';
import { useCompare } from '../context/CompareContext';
import { formatINR, getCoverImage } from '../lib/format';

export function CompareTray() {
  const { items, maxItems, removeFromCompare, clearCompare } = useCompare();
  const location = useLocation();

  if (items.length === 0 || location.pathname === '/compare') {
    return null;
  }

  const compareHref = `/compare?ids=${items.map((p) => p._id).join(',')}`;
  const emptySlots = Math.max(0, maxItems - items.length);

  return (
    <>
      <div className="h-20 lg:h-[76px]" aria-hidden="true" />
      <div
        className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-neutral-200 shadow-[0_-8px_30px_rgba(18,59,42,0.12)]"
        role="region"
        aria-label="Property comparison tray"
      >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 overflow-x-auto pb-1 lg:pb-0">
          <div className="hidden sm:flex items-center gap-2 pr-3 border-r border-neutral-200 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-[#123B2A] text-white flex items-center justify-center">
              <Scale className="w-4 h-4 text-[#C6A15B]" />
            </div>
            <div>
              <p className="font-display text-xs font-semibold text-[#123B2A]">Compare</p>
              <p className="text-[11px] text-neutral-500 tabular-nums">
                {items.length} of {maxItems} selected
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {items.map((property) => (
              <div
                key={property._id}
                className="flex items-center gap-2.5 bg-[#F6F8F5] border border-neutral-200 rounded-lg p-1.5 pr-2 min-w-[200px] max-w-[235px] shrink-0"
              >
                <img
                  src={getCoverImage(property.media?.images)}
                  alt={property.title}
                  referrerPolicy="no-referrer"
                  className="w-11 h-10 rounded object-cover shrink-0 bg-neutral-200"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/property/${property.slug}`}
                    className="block text-xs font-semibold text-[#252B27] hover:text-[#123B2A] truncate"
                  >
                    {property.title}
                  </Link>
                  <p className="text-[11px] font-semibold text-[#123B2A] tabular-nums">
                    {formatINR(property.pricing.expectedPrice, property.purpose)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromCompare(property._id)}
                  aria-label={`Remove ${property.title} from comparison`}
                  className="p-1 text-neutral-500 hover:text-red-700 hover:bg-white rounded transition-colors shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {Array.from({ length: emptySlots }).map((_, idx) => (
              <div
                key={`slot-${idx}`}
                className="hidden xl:flex items-center justify-center h-[54px] w-[150px] border border-dashed border-neutral-300 rounded-lg text-[11px] text-neutral-400 shrink-0"
              >
                + Add property
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={clearCompare}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-neutral-600 border border-neutral-200 rounded-lg hover:bg-[#F6F8F5] transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>

          <Link
            to={compareHref}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold bg-[#123B2A] text-white rounded-lg hover:bg-[#0B261B] transition-colors whitespace-nowrap"
          >
            <span>Compare Now ({items.length})</span>
            <ArrowRight className="w-4 h-4 text-[#C6A15B]" />
          </Link>
        </div>
      </div>
      </div>
    </>
  );
}
