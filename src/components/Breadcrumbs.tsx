import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface Crumb {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-xs text-neutral-500">
      <Link to="/" className="hover:text-[#123B2A] transition-colors">
        Home
      </Link>
      {items.map((item, idx) => (
        <React.Fragment key={idx}>
          <ChevronRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          {item.to && idx < items.length - 1 ? (
            <Link to={item.to} className="hover:text-[#123B2A] transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="text-[#252B27] font-medium truncate max-w-[260px]">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}
