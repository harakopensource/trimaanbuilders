import React from 'react';

export function PropertyCardSkeleton() {
  return (
    <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-neutral-200" />
      <div className="p-5 space-y-3">
        <div className="h-3 w-32 bg-neutral-200 rounded" />
        <div className="h-5 w-full bg-neutral-200 rounded" />
        <div className="h-3 w-44 bg-neutral-200 rounded" />
        <div className="pt-3 border-t border-neutral-100 flex items-center justify-between">
          <div className="h-6 w-24 bg-neutral-200 rounded" />
          <div className="h-8 w-20 bg-neutral-200 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
