import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, MapPin, ShieldCheck, ArrowUpRight, Home, Star, Scale } from 'lucide-react';
import type { Property } from '../types';
import { formatINR, formatAreaUnit, formatPurposeLabel, getCoverImage } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCompare } from '../context/CompareContext';

export function PropertyCard({ property }: { property: Property }) {
  const { user, favoriteIds, toggleFavorite } = useAuth();
  const { showToast } = useToast();
  const { isCompared, toggleCompare } = useCompare();
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);

  const isSaved = favoriteIds.includes(property._id);
  const compared = isCompared(property._id);
  const coverUrl = getCoverImage(property.media?.images);

  const handleSaveClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      showToast('Please log in to save properties to your shortlist.', 'info');
      navigate('/login');
      return;
    }
    try {
      const saved = await toggleFavorite(property._id);
      showToast(saved ? 'Property saved to favourites.' : 'Removed from favourites.', 'success');
    } catch {
      showToast('Could not update favourites.', 'error');
    }
  };

  const handleCompareClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleCompare(property);
  };

  return (
    <article className="group bg-white border border-neutral-200 rounded-xl overflow-hidden hover:border-[#123B2A]/40 transition-colors flex flex-col">
      <Link to={`/property/${property.slug}`} className="relative block aspect-[4/3] bg-[#F6F8F5] overflow-hidden">
        {!imgError ? (
          <img
            src={coverUrl}
            alt={property.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#F6F8F5] to-neutral-100">
            <Home className="w-8 h-8 text-[#123B2A]/50 mb-1" />
            <span className="text-xs font-medium text-[#123B2A]">{property.subcategory}</span>
          </div>
        )}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCompareClick}
            aria-pressed={compared}
            aria-label={compared ? 'Remove from comparison' : 'Add to comparison'}
            className={`h-9 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              compared
                ? 'bg-[#123B2A] border-[#123B2A] text-white'
                : 'bg-white/95 border-neutral-200 text-[#252B27] hover:border-[#123B2A]/40 hover:text-[#123B2A]'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>{compared ? 'Added' : 'Compare'}</span>
          </button>
          <button
            type="button"
            onClick={handleSaveClick}
            aria-label={isSaved ? 'Remove from favourites' : 'Save to favourites'}
            className="w-9 h-9 rounded-lg bg-white/95 border border-neutral-200 flex items-center justify-center text-[#252B27] hover:text-red-600 transition-colors"
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-red-600 text-red-600' : ''}`} />
          </button>
        </div>
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        {/* Clean unboxed metadata kicker */}
        <div className="flex items-center flex-wrap gap-1.5 text-xs text-neutral-500">
          <span className="font-medium text-[#123B2A]">{formatPurposeLabel(property.purpose)}</span>
          <span aria-hidden="true">·</span>
          <span>{property.subcategory}</span>
          {property.isFeatured && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#A98643] font-semibold">
                <Star className="w-3 h-3 fill-[#C6A15B] text-[#C6A15B]" />
                Featured
              </span>
            </>
          )}
          {property.isVerified && property.approvalStatus === 'APPROVED' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-emerald-800 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified
              </span>
            </>
          )}
          {property.isDemoData && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#A98643] font-medium">Demo Listing</span>
            </>
          )}
        </div>

        <Link to={`/property/${property.slug}`} className="mt-2 block">
          <h3 className="font-display text-base font-semibold text-[#252B27] group-hover:text-[#123B2A] transition-colors line-clamp-2 leading-snug">
            {property.title}
          </h3>
        </Link>

        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-neutral-600">
          <MapPin className="w-3.5 h-3.5 text-[#C6A15B] shrink-0" />
          <span className="truncate">
            {property.location.locality}, {property.location.city}
          </span>
        </p>

        <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center gap-2 text-xs text-neutral-600 tabular-nums flex-wrap">
          {property.configuration?.bhk ? (
            <>
              <span className="font-medium text-[#252B27]">{property.configuration.bhk} BHK</span>
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          <span>{formatAreaUnit(property.area.totalSize, property.area.sizeUnit)}</span>
          <span aria-hidden="true">·</span>
          <span>{property.status === 'under_construction' ? 'Under Construction' : 'Ready to Move'}</span>
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-display text-lg font-bold text-[#123B2A] tabular-nums">
              {formatINR(property.pricing.expectedPrice, property.purpose)}
            </p>
            <p className="text-[11px] text-neutral-500">
              {property.contact.posterType} · {property.propertyCode}
            </p>
          </div>
          <Link
            to={`/property/${property.slug}`}
            className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium text-[#123B2A] border border-[#123B2A]/25 rounded-lg hover:bg-[#123B2A] hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <span>Details</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
