import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useParams } from 'react-router-dom';
import { SlidersHorizontal, X, Map as MapIcon, LayoutGrid, Search as SearchIcon } from 'lucide-react';
import api from '../lib/api';
import type { Property } from '../types';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyCardSkeleton } from '../components/PropertyCardSkeleton';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { SeoHead } from '../components/SeoHead';
import { PropertyMap } from '../components/MapsView';

interface PresetProps {
  presetPurpose?: 'sell' | 'rent' | 'lease';
  presetCategory?: 'Residential' | 'Commercial' | 'Agricultural' | 'Other';
  presetSubcategory?: string;
  pageTitle?: string;
  pageDescription?: string;
}

const AMENITY_OPTIONS = [
  'Swimming Pool',
  'Gym',
  'Lift',
  'Security',
  'CCTV',
  'Power Backup',
  'Garden',
  'Clubhouse',
  'Parking',
  "Children's Play Area",
  'Water Supply',
  'Gated Community',
  'Rainwater Harvesting',
];

export function SearchListingsPage({
  presetPurpose,
  presetCategory,
  presetSubcategory,
  pageTitle,
  pageDescription,
}: PresetProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const routeParams = useParams<{ city?: string }>();

  const [items, setItems] = useState<Property[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const cityFromRoute = routeParams.city
    ? routeParams.city.charAt(0).toUpperCase() + routeParams.city.slice(1)
    : '';

  const getParam = (key: string, fallback = '') => searchParams.get(key) ?? fallback;

  const [q, setQ] = useState(getParam('q'));
  const [purpose, setPurpose] = useState(presetPurpose || getParam('purpose'));
  const [category, setCategory] = useState(presetCategory || getParam('category'));
  const [subcategory, setSubcategory] = useState(presetSubcategory || getParam('subcategory'));
  const [city, setCity] = useState(cityFromRoute || getParam('city'));
  const [stateFilter, setStateFilter] = useState(getParam('state'));
  const [locality, setLocality] = useState(getParam('locality'));
  const [sector, setSector] = useState(getParam('sector'));
  const [pincode, setPincode] = useState(getParam('pincode'));
  const [status, setStatus] = useState(getParam('status'));
  const [transactionType, setTransactionType] = useState(getParam('transactionType'));
  const [minPrice, setMinPrice] = useState(getParam('minPrice'));
  const [maxPrice, setMaxPrice] = useState(getParam('maxPrice'));
  const [bhk, setBhk] = useState(getParam('bhk'));
  const [minArea, setMinArea] = useState(getParam('minArea'));
  const [maxArea, setMaxArea] = useState(getParam('maxArea'));
  const [furnishing, setFurnishing] = useState(getParam('furnishing'));
  const [facing, setFacing] = useState(getParam('facing'));
  const [bathrooms, setBathrooms] = useState(getParam('bathrooms'));
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
    getParam('amenities') ? getParam('amenities').split(',').filter(Boolean) : []
  );
  const [featuredOnly, setFeaturedOnly] = useState(getParam('featured') === 'true');
  const [sort, setSort] = useState(getParam('sort', 'latest'));
  const [page, setPage] = useState(Number(getParam('page', '1')) || 1);

  useEffect(() => {
    if (presetPurpose) setPurpose(presetPurpose);
    if (presetCategory) setCategory(presetCategory);
    if (presetSubcategory) setSubcategory(presetSubcategory);
    if (cityFromRoute) setCity(cityFromRoute);
    setFeaturedOnly(searchParams.get('featured') === 'true');
  }, [presetPurpose, presetCategory, presetSubcategory, cityFromRoute, searchParams]);

  const fetchResults = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (purpose) params.set('purpose', purpose);
      if (category) params.set('category', category);
      if (subcategory) params.set('subcategory', subcategory);
      if (city) params.set('city', city);
      if (stateFilter) params.set('state', stateFilter);
      if (locality) params.set('locality', locality);
      if (sector) params.set('sector', sector);
      if (pincode) params.set('pincode', pincode);
      if (status) params.set('status', status);
      if (transactionType) params.set('transactionType', transactionType);
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (bhk) params.set('bhk', bhk);
      if (minArea) params.set('minArea', minArea);
      if (maxArea) params.set('maxArea', maxArea);
      if (furnishing) params.set('furnishing', furnishing);
      if (facing) params.set('facing', facing);
      if (bathrooms) params.set('bathrooms', bathrooms);
      if (selectedAmenities.length > 0) params.set('amenities', selectedAmenities.join(','));
      if (featuredOnly) params.set('featured', 'true');
      if (sort) params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '12');

      const res = await api.get(`/properties?${params.toString()}`);
      setItems(res.data.items || []);
      setTotal(res.data.total || 0);
      setTotalPages(res.data.totalPages || 1);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  }, [
    q,
    purpose,
    category,
    subcategory,
    city,
    stateFilter,
    locality,
    sector,
    pincode,
    status,
    transactionType,
    minPrice,
    maxPrice,
    bhk,
    minArea,
    maxArea,
    furnishing,
    facing,
    bathrooms,
    selectedAmenities,
    featuredOnly,
    sort,
    page,
  ]);

  useEffect(() => {
    void fetchResults();
  }, [fetchResults]);

  const clearFilters = () => {
    setQ('');
    setPurpose(presetPurpose || '');
    setCategory(presetCategory || '');
    setSubcategory(presetSubcategory || '');
    setCity(cityFromRoute || '');
    setStateFilter('');
    setLocality('');
    setSector('');
    setPincode('');
    setStatus('');
    setTransactionType('');
    setMinPrice('');
    setMaxPrice('');
    setBhk('');
    setMinArea('');
    setMaxArea('');
    setFurnishing('');
    setFacing('');
    setBathrooms('');
    setSelectedAmenities([]);
    setFeaturedOnly(false);
    setSort('latest');
    setPage(1);
    setSearchParams({});
  };

  const toggleAmenity = (am: string) => {
    setPage(1);
    setSelectedAmenities((prev) =>
      prev.includes(am) ? prev.filter((item) => item !== am) : [...prev, am]
    );
  };

  const activeChips: Array<{ label: string; clear: () => void }> = [];
  if (featuredOnly)
    activeChips.push({
      label: 'Featured Only',
      clear: () => {
        setFeaturedOnly(false);
        const next = new URLSearchParams(searchParams);
        next.delete('featured');
        setSearchParams(next);
      },
    });
  if (city) activeChips.push({ label: `City: ${city}`, clear: () => setCity('') });
  if (locality) activeChips.push({ label: `Locality: ${locality}`, clear: () => setLocality('') });
  if (purpose && !presetPurpose)
    activeChips.push({ label: `Purpose: ${purpose}`, clear: () => setPurpose('') });
  if (category && !presetCategory)
    activeChips.push({ label: `Category: ${category}`, clear: () => setCategory('') });
  if (subcategory && !presetSubcategory)
    activeChips.push({ label: `Type: ${subcategory}`, clear: () => setSubcategory('') });
  if (bhk) activeChips.push({ label: `${bhk} BHK`, clear: () => setBhk('') });
  if (status) activeChips.push({ label: status.replace('_', ' '), clear: () => setStatus('') });
  if (furnishing) activeChips.push({ label: furnishing, clear: () => setFurnishing('') });

  const resolvedTitle =
    pageTitle ||
    (cityFromRoute
      ? `Properties ${presetPurpose === 'rent' ? 'for Rent' : 'for Sale'} in ${cityFromRoute} | Trimaan`
      : 'Search Properties | Trimaan Real Estate And Developer');

  const resolvedDescription =
    pageDescription ||
    'Filter verified residential, commercial, plot, and agricultural real estate listings across Mohali, Chandigarh, Zirakpur, Panchkula, Kharar, and Patiala.';

  const filterSidebar = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-semibold text-[#123B2A]">Refine Search</h2>
        <button
          type="button"
          onClick={clearFilters}
          className="text-xs font-medium text-[#A98643] hover:underline"
        >
          Clear All
        </button>
      </div>

      <div>
        <label className="block text-xs font-medium text-neutral-600 mb-1">Keyword / Code</label>
        <div className="relative">
          <SearchIcon className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Search title, TRM code..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#123B2A]"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs font-medium text-neutral-600 mb-1">Purpose</label>
          <select
            value={purpose}
            onChange={(e) => {
              setPage(1);
              setPurpose(e.target.value);
            }}
            className="w-full px-2.5 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
          >
            <option value="">All</option>
            <option value="sell">Buy</option>
            <option value="rent">Rent</option>
            <option value="lease">Lease</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-neutral-600 mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => {
              setPage(1);
              setCategory(e.target.value);
            }}
            className="w-full px-2.5 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
          >
            <option value="">All</option>
            <option value="Residential">Residential</option>
            <option value="Commercial">Commercial</option>
            <option value="Agricultural">Agricultural</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-neutral-600 mb-1">Subcategory</label>
        <input
          type="text"
          value={subcategory}
          onChange={(e) => {
            setPage(1);
            setSubcategory(e.target.value);
          }}
          placeholder="Flat, Villa, Office Space..."
          className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
        />
      </div>

      <div className="space-y-2.5 pt-2 border-t border-neutral-100">
        <p className="text-xs font-semibold text-[#123B2A]">Location</p>
        <input
          type="text"
          value={city}
          onChange={(e) => {
            setPage(1);
            setCity(e.target.value);
          }}
          placeholder="City (Mohali, Chandigarh, Dubai...)"
          className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
        />
        <input
          type="text"
          value={locality}
          onChange={(e) => {
            setPage(1);
            setLocality(e.target.value);
          }}
          placeholder="Locality (Aerocity, VIP Road...)"
          className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={sector}
            onChange={(e) => {
              setPage(1);
              setSector(e.target.value);
            }}
            placeholder="Sector"
            className="w-full px-2.5 py-2 text-sm border border-neutral-300 rounded-lg"
          />
          <input
            type="text"
            value={pincode}
            onChange={(e) => {
              setPage(1);
              setPincode(e.target.value);
            }}
            placeholder="Pincode"
            className="w-full px-2.5 py-2 text-sm border border-neutral-300 rounded-lg"
          />
        </div>
      </div>

      <div className="space-y-2.5 pt-2 border-t border-neutral-100">
        <p className="text-xs font-semibold text-[#123B2A]">Budget (INR ₹)</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            value={minPrice}
            onChange={(e) => {
              setPage(1);
              setMinPrice(e.target.value);
            }}
            placeholder="Min ₹"
            className="w-full px-2.5 py-2 text-sm border border-neutral-300 rounded-lg tabular-nums"
          />
          <input
            type="number"
            value={maxPrice}
            onChange={(e) => {
              setPage(1);
              setMaxPrice(e.target.value);
            }}
            placeholder="Max ₹"
            className="w-full px-2.5 py-2 text-sm border border-neutral-300 rounded-lg tabular-nums"
          />
        </div>
      </div>

      <div className="space-y-2.5 pt-2 border-t border-neutral-100">
        <p className="text-xs font-semibold text-[#123B2A]">Configuration &amp; Area</p>
        <div className="flex flex-wrap gap-1.5">
          {['1', '2', '3', '4', '5+'].map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                setPage(1);
                setBhk(bhk === opt ? '' : opt);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                bhk === opt
                  ? 'bg-[#123B2A] text-white border-[#123B2A]'
                  : 'bg-white text-[#252B27] border-neutral-300 hover:bg-[#F6F8F5]'
              }`}
            >
              {opt} BHK
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            value={minArea}
            onChange={(e) => {
              setPage(1);
              setMinArea(e.target.value);
            }}
            placeholder="Min Area"
            className="w-full px-2.5 py-2 text-sm border border-neutral-300 rounded-lg tabular-nums"
          />
          <input
            type="number"
            value={maxArea}
            onChange={(e) => {
              setPage(1);
              setMaxArea(e.target.value);
            }}
            placeholder="Max Area"
            className="w-full px-2.5 py-2 text-sm border border-neutral-300 rounded-lg tabular-nums"
          />
        </div>
      </div>

      <div className="space-y-2.5 pt-2 border-t border-neutral-100">
        <p className="text-xs font-semibold text-[#123B2A]">Status &amp; Specifications</p>
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
        >
          <option value="">Any Possession Status</option>
          <option value="ready_to_move">Ready to Move</option>
          <option value="under_construction">Under Construction</option>
        </select>

        <select
          value={transactionType}
          onChange={(e) => {
            setPage(1);
            setTransactionType(e.target.value);
          }}
          className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
        >
          <option value="">New / Resale (Any)</option>
          <option value="new">New Property</option>
          <option value="resale">Resale</option>
        </select>

        <select
          value={furnishing}
          onChange={(e) => {
            setPage(1);
            setFurnishing(e.target.value);
          }}
          className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
        >
          <option value="">Any Furnishing</option>
          <option value="Unfurnished">Unfurnished</option>
          <option value="Semi-Furnished">Semi-Furnished</option>
          <option value="Fully Furnished">Fully Furnished</option>
        </select>

        <select
          value={facing}
          onChange={(e) => {
            setPage(1);
            setFacing(e.target.value);
          }}
          className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
        >
          <option value="">Any Facing</option>
          {['North', 'East', 'North-East', 'South', 'West', 'South-East', 'North-West'].map((dir) => (
            <option key={dir} value={dir}>
              {dir}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2 pt-2 border-t border-neutral-100">
        <p className="text-xs font-semibold text-[#123B2A]">Amenities</p>
        <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
          {AMENITY_OPTIONS.map((am) => (
            <label key={am} className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedAmenities.includes(am)}
                onChange={() => toggleAmenity(am)}
                className="rounded border-neutral-300 text-[#123B2A] focus:ring-[#123B2A]"
              />
              <span>{am}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-[#F6F8F5] min-h-screen">
      <SeoHead
        title={resolvedTitle}
        description={resolvedDescription}
        noIndex={Array.from(searchParams.keys()).length > 2}
      />

      <div className="bg-white border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Breadcrumbs
            items={[
              { label: pageTitle ? pageTitle.replace(' | Trimaan', '') : 'Properties' },
              ...(cityFromRoute ? [{ label: cityFromRoute }] : []),
            ]}
          />
          <div className="mt-3 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#123B2A]">
                {cityFromRoute
                  ? `${presetPurpose === 'rent' ? 'Rental Properties' : presetCategory === 'Commercial' ? 'Commercial Properties' : 'Properties'} in ${cityFromRoute}`
                  : pageTitle || 'Explore Approved Properties'}
              </h1>
              <p className="mt-1 text-sm text-neutral-600 tabular-nums">
                Showing {items.length} of {total} approved listings
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-white border border-neutral-300 rounded-lg text-[#252B27]"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Filters</span>
              </button>

              <select
                value={sort}
                onChange={(e) => {
                  setPage(1);
                  setSort(e.target.value);
                }}
                aria-label="Sort properties"
                className="px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
              >
                <option value="latest">Latest First</option>
                <option value="featured">Featured First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="area_asc">Area: Low to High</option>
              </select>

              <div className="inline-flex border border-neutral-300 rounded-lg overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5 ${
                    viewMode === 'grid' ? 'bg-[#123B2A] text-white' : 'text-neutral-600'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>List</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('map')}
                  className={`px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5 ${
                    viewMode === 'map' ? 'bg-[#123B2A] text-white' : 'text-neutral-600'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>Map</span>
                </button>
              </div>
            </div>
          </div>

          {activeChips.length > 0 && (
            <div className="mt-4 flex items-center flex-wrap gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-[#F6F8F5] border border-neutral-300 rounded-lg text-[#123B2A] hover:bg-neutral-200"
                >
                  <span>{chip.label}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-medium text-neutral-500 hover:text-[#123B2A] ml-1 underline"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex gap-8 items-start">
        <aside className="hidden lg:block w-72 shrink-0 bg-white border border-neutral-200 rounded-xl p-5 sticky top-20">
          {filterSidebar}
        </aside>

        <div className="flex-1 min-w-0">
          {viewMode === 'map' && !loading && items.length > 0 && (
            <div className="mb-6">
              <PropertyMap properties={items} heightClass="h-[460px]" zoom={11} />
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <PropertyCardSkeleton key={i} />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center">
              <h3 className="font-display text-lg font-semibold text-[#123B2A]">
                No matching approved properties found
              </h3>
              <p className="mt-2 text-sm text-neutral-600 max-w-md mx-auto">
                Try clearing some filters or expanding your search city and price range.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 px-5 py-2.5 bg-[#123B2A] text-white text-sm font-medium rounded-lg hover:bg-[#0B261B]"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {items.map((prop) => (
                  <PropertyCard key={prop._id} property={prop} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-4 py-2 text-sm border border-neutral-300 rounded-lg bg-white disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-neutral-600 px-3 tabular-nums">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-4 py-2 text-sm border border-neutral-300 rounded-lg bg-white disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end lg:hidden">
          <div className="bg-white w-full max-w-sm h-full overflow-y-auto p-5">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-neutral-200">
              <span className="font-display font-semibold text-[#123B2A]">Property Filters</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 rounded-lg border border-neutral-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {filterSidebar}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-6 w-full py-2.5 bg-[#123B2A] text-white text-sm font-medium rounded-lg"
            >
              Show {total} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
