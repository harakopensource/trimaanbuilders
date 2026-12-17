import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Building2,
  Home,
  LandPlot,
  Trees,
  ArrowRight,
  ShieldCheck,
  FileCheck2,
  Clock,
  BookOpen,
  Star,
  RefreshCw,
} from 'lucide-react';
import api from '../lib/api';
import type { Property, CategoryItem, LocationItem, BlogPostItem } from '../types';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyCardSkeleton } from '../components/PropertyCardSkeleton';
import { SeoHead } from '../components/SeoHead';
import { TestimonialSection } from '../components/TestimonialSection';

export function HomePage() {
  const navigate = useNavigate();
  const [searchTab, setSearchTab] = useState<'buy' | 'rent' | 'commercial'>('buy');
  const [city, setCity] = useState('');
  const [locality, setLocality] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [budget, setBudget] = useState('');
  const [bhk, setBhk] = useState('');
  const [suggestions, setSuggestions] = useState<Array<{ label: string; type: string; city?: string; slug?: string }>>([]);

  const [featured, setFeatured] = useState<Property[]>([]);
  const [featuredTotal, setFeaturedTotal] = useState(0);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState(false);

  const [latest, setLatest] = useState<Property[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [posts, setPosts] = useState<BlogPostItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadFeaturedProperties = React.useCallback(async () => {
    setFeaturedLoading(true);
    setFeaturedError(false);
    try {
      const featRes = await api.get('/properties?featured=true&limit=6');
      setFeatured(featRes.data.items || []);
      setFeaturedTotal(featRes.data.total || (featRes.data.items || []).length);
    } catch (err) {
      console.error('Failed to load featured properties:', err);
      setFeaturedError(true);
    } finally {
      setFeaturedLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void loadFeaturedProperties();

    async function loadRest() {
      try {
        const [latRes, catRes, locRes, blogRes] = await Promise.all([
          api.get('/properties?sort=latest&limit=6'),
          api.get('/categories'),
          api.get('/locations'),
          api.get('/blog'),
        ]);
        if (!active) return;
        setLatest(latRes.data.items || []);
        setCategories(catRes.data.items || []);
        setLocations(locRes.data.items || []);
        setPosts(blogRes.data.items || []);
      } catch (err) {
        console.error('Failed to load homepage data:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadRest();
    return () => {
      active = false;
    };
  }, [loadFeaturedProperties]);

  useEffect(() => {
    if (locality.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/properties/autocomplete?q=${encodeURIComponent(locality)}`);
        setSuggestions(res.data.suggestions || []);
      } catch {
        setSuggestions([]);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [locality]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchTab === 'buy') params.set('purpose', 'sell');
    else if (searchTab === 'rent') params.set('purpose', 'rent');
    else if (searchTab === 'commercial') params.set('category', 'Commercial');

    if (city) params.set('city', city);
    if (locality) params.set('locality', locality);
    if (propertyType) params.set('subcategory', propertyType);
    if (bhk) params.set('bhk', bhk);
    if (budget) {
      const [minP, maxP] = budget.split('-');
      if (minP) params.set('minPrice', minP);
      if (maxP) params.set('maxPrice', maxP);
    }
    navigate(`/search?${params.toString()}`);
  };

  return (
    <div>
      <SeoHead
        title="Trimaan Real Estate And Developer – Buy, Rent & Invest in Property"
        description="Discover residential, commercial, plots, and agricultural properties across Mohali, Chandigarh, Zirakpur, Panchkula, Kharar, and Patiala."
      />

      {/* Hero Section */}
      <section className="relative bg-[#123B2A] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/demo-media/hero_trimaan_estate_1794572371782.jpg"
            alt="Modern residential architecture by Trimaan Real Estate"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#123B2A] via-[#123B2A]/75 to-[#123B2A]/60" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#C6A15B]">
              Chandigarh Tricity &amp; Punjab Property Marketplace
            </p>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance">
              Find Your Perfect Property With Trimaan
            </h1>
            <p className="mt-4 text-base sm:text-lg text-neutral-200 max-w-2xl leading-relaxed">
              Discover residential, commercial and investment properties that match your lifestyle and budget.
            </p>
          </div>

          {/* Search Box */}
          <div className="mt-8 bg-white text-[#252B27] rounded-xl border border-neutral-200 shadow-xl p-4 sm:p-6">
            <div className="flex items-center gap-2 border-b border-neutral-200 pb-3 mb-4 overflow-x-auto">
              {[
                { key: 'buy', label: 'Buy' },
                { key: 'rent', label: 'Rent' },
                { key: 'commercial', label: 'Commercial' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSearchTab(tab.key as 'buy' | 'rent' | 'commercial')}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    searchTab === tab.key
                      ? 'bg-[#123B2A] text-white'
                      : 'text-neutral-600 hover:bg-[#F6F8F5] hover:text-[#123B2A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-neutral-500 mb-1">City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-11 px-3 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#123B2A]"
                >
                  <option value="">All Cities</option>
                  {Array.from(
                    new Set([
                      ...locations.map((loc) => loc.city),
                      'Chandigarh',
                      'Mohali',
                      'Zirakpur',
                      'Panchkula',
                      'Kharar',
                      'Patiala',
                      'Dubai',
                    ])
                  )
                    .sort((a, b) => a.localeCompare(b))
                    .map((cityName) => (
                      <option key={cityName} value={cityName}>
                        {cityName}
                      </option>
                    ))}
                </select>
              </div>

              <div className="relative">
                <label className="block text-[11px] font-medium text-neutral-500 mb-1">Locality / Sector</label>
                <input
                  type="text"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="Aerocity, VIP Road..."
                  className="w-full h-11 px-3 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#123B2A]"
                />
                {suggestions.length > 0 && (
                  <ul className="absolute z-30 left-0 right-0 mt-1 bg-white border border-neutral-200 rounded-lg shadow-lg max-h-56 overflow-y-auto">
                    {suggestions.map((s, idx) => (
                      <li key={idx}>
                        <button
                          type="button"
                          onClick={() => {
                            if (s.slug) {
                              navigate(`/property/${s.slug}`);
                            } else {
                              if (s.city) setCity(s.city);
                              setLocality(s.label.split(',')[0]);
                              setSuggestions([]);
                            }
                          }}
                          className="w-full text-left px-3 py-2 text-xs hover:bg-[#F6F8F5] flex items-center justify-between gap-2 border-b border-neutral-100 last:border-0"
                        >
                          <span className="truncate">{s.label}</span>
                          <span className="text-[10px] text-neutral-400 shrink-0">{s.type}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-medium text-neutral-500 mb-1">Property Type</label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="w-full h-11 px-3 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#123B2A]"
                >
                  <option value="">Any Type</option>
                  {(searchTab === 'commercial'
                    ? ['Office Space', 'Shop', 'Showroom', 'Commercial Land', 'Warehouse', 'Co-working Space']
                    : ['Flat', 'Apartment', 'Independent House', 'Villa', 'Kothi', 'Builder Floor', 'Residential Plot', 'Agricultural Land']
                  ).map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-neutral-500 mb-1">Budget</label>
                <select
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full h-11 px-3 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#123B2A]"
                >
                  <option value="">Any Budget</option>
                  {searchTab === 'rent' ? (
                    <>
                      <option value="0-25000">Up to ₹25,000/mo</option>
                      <option value="25000-50000">₹25k – ₹50k/mo</option>
                      <option value="50000-150000">₹50k – ₹1.5L/mo</option>
                      <option value="150000-">₹1.5L+/mo</option>
                    </>
                  ) : (
                    <>
                      <option value="0-5000000">Up to ₹50 Lac</option>
                      <option value="5000000-10000000">₹50 Lac – ₹1 Cr</option>
                      <option value="10000000-25000000">₹1 Cr – ₹2.5 Cr</option>
                      <option value="25000000-">₹2.5 Cr+</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-neutral-500 mb-1">BHK</label>
                <select
                  value={bhk}
                  onChange={(e) => setBhk(e.target.value)}
                  className="w-full h-11 px-3 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#123B2A]"
                >
                  <option value="">Any BHK</option>
                  <option value="1">1 BHK</option>
                  <option value="2">2 BHK</option>
                  <option value="3">3 BHK</option>
                  <option value="4">4 BHK</option>
                  <option value="5+">5+ BHK</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full h-11 inline-flex items-center justify-center gap-2 px-5 bg-[#123B2A] text-white text-sm font-semibold rounded-lg hover:bg-[#0B261B] transition-colors whitespace-nowrap"
                >
                  <Search className="w-4 h-4 text-[#C6A15B]" />
                  <span>Search</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* 1. Popular Property Categories */}
      <section className="py-14 bg-[#F6F8F5] border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#123B2A]">
                Popular Property Categories
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                Explore curated listings across residential homes, commercial spaces, plots, and farmland.
              </p>
            </div>
            <Link to="/search" className="text-sm font-medium text-[#123B2A] inline-flex items-center gap-1 hover:underline">
              Browse all listings <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                title: 'Residential Homes',
                desc: 'Flats, Villas, Kothis, Builder Floors & Independent Houses',
                to: '/residential',
                icon: Home,
                subs: categories.find((c) => c.name === 'Residential')?.subcategories.slice(0, 4) || [],
              },
              {
                title: 'Commercial Spaces',
                desc: 'IT Offices, Retail Shops, Showrooms & Co-working Hubs',
                to: '/commercial',
                icon: Building2,
                subs: categories.find((c) => c.name === 'Commercial')?.subcategories.slice(0, 4) || [],
              },
              {
                title: 'Plots & Land',
                desc: 'Approved Residential Plots & Township Corner Parcels',
                to: '/plots-land',
                icon: LandPlot,
                subs: ['Residential Plot', 'Commercial Land', 'Corner Plots'],
              },
              {
                title: 'Agricultural Land',
                desc: 'Irrigated Farm Land, Orchards & Rural Highway Frontage',
                to: '/agricultural-land',
                icon: Trees,
                subs: categories.find((c) => c.name === 'Agricultural')?.subcategories || [],
              },
            ].map((cat) => (
              <Link
                key={cat.title}
                to={cat.to}
                className="bg-white border border-neutral-200 rounded-xl p-6 hover:border-[#123B2A] transition-colors flex flex-col"
              >
                <cat.icon className="w-6 h-6 text-[#123B2A]" />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#252B27]">{cat.title}</h3>
                <p className="mt-1.5 text-sm text-neutral-600 leading-relaxed flex-1">{cat.desc}</p>
                <p className="mt-4 pt-3 border-t border-neutral-100 text-xs text-neutral-500 truncate">
                  {cat.subs.join(' · ')}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Featured Properties */}
      <section className="py-16 bg-white" aria-labelledby="featured-properties-heading">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#A98643]">
                <Star className="w-3.5 h-3.5 fill-[#C6A15B] text-[#C6A15B]" />
                <span>Featured Selection</span>
                {featuredTotal > 0 && (
                  <span className="text-neutral-400 font-normal normal-case tracking-normal">
                    · {featuredTotal} {featuredTotal === 1 ? 'listing' : 'listings'}
                  </span>
                )}
              </p>
              <h2
                id="featured-properties-heading"
                className="mt-1 font-display text-2xl font-bold text-[#123B2A]"
              >
                Featured Properties
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                Admin-approved premium listings highlighted for prime connectivity and specification quality.
              </p>
            </div>
            <Link
              to="/search?featured=true"
              className="text-sm font-medium text-[#123B2A] inline-flex items-center gap-1 hover:underline shrink-0"
            >
              View all featured <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {featuredLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <PropertyCardSkeleton key={i} />
              ))}
            </div>
          ) : featuredError ? (
            <div className="border border-neutral-200 rounded-xl bg-[#F6F8F5] p-8 text-center">
              <p className="text-sm text-neutral-700">
                Unable to load featured listings right now.
              </p>
              <button
                type="button"
                onClick={() => void loadFeaturedProperties()}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#123B2A] text-white rounded-lg hover:bg-[#0B261B] transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          ) : featured.length === 0 ? (
            <div className="border border-neutral-200 rounded-xl bg-[#F6F8F5] p-8 text-center">
              <p className="text-sm font-medium text-[#252B27]">
                No featured properties are currently highlighted.
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Browse all approved residential, commercial, and land listings in the marketplace.
              </p>
              <Link
                to="/search"
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#123B2A] text-white rounded-lg hover:bg-[#0B261B] transition-colors"
              >
                <span>Explore All Properties</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featured.slice(0, 6).map((prop) => (
                <PropertyCard key={prop._id} property={prop} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. Latest & Recently Added Properties */}
      <section className="py-16 bg-[#F6F8F5] border-y border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#123B2A]">
                Latest &amp; Recently Added Properties
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                Fresh listings verified and published directly from our MongoDB marketplace catalog.
              </p>
            </div>
            <Link to="/search?sort=latest" className="text-sm font-medium text-[#123B2A] inline-flex items-center gap-1 hover:underline">
              Explore newest <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {loading
              ? Array.from({ length: 6 }).map((_, i) => <PropertyCardSkeleton key={i} />)
              : latest.map((prop) => <PropertyCard key={prop._id} property={prop} />)}
          </div>
        </div>
      </section>

      {/* 4. Popular Locations */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="font-display text-2xl font-bold text-[#123B2A]">Popular Locations</h2>
            <p className="mt-1 text-sm text-neutral-600">
              Browse live approved inventory across Chandigarh Tricity and Punjab growth corridors.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {locations.map((loc) => (
              <Link
                key={loc._id}
                to={`/property/buy/${loc.slug}`}
                className="border border-neutral-200 rounded-xl p-5 hover:border-[#123B2A] transition-colors flex items-start justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 text-[#123B2A] font-display font-semibold text-base">
                    <MapPin className="w-4 h-4 text-[#C6A15B]" />
                    <span>{loc.city}</span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    {loc.state === loc.city ? loc.country || 'India' : `${loc.state}, ${loc.country || 'India'}`}
                  </p>
                  <p className="mt-2 text-xs text-neutral-600 line-clamp-2">{loc.description}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-display text-xl font-bold text-[#123B2A] tabular-nums">
                    {loc.propertyCount || 0}
                  </span>
                  <p className="text-[11px] text-neutral-500">Listings</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Why Choose Trimaan */}
      <section className="py-16 bg-[#F6F8F5] border-y border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl font-bold text-[#123B2A]">Why Choose Trimaan</h2>
            <p className="mt-2 text-sm text-neutral-600">
              Every listing submitted on Trimaan Real Estate And Developer undergoes moderation review before going live.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-neutral-200 rounded-xl p-6">
              <ShieldCheck className="w-6 h-6 text-[#123B2A]" />
              <h3 className="mt-4 font-display text-base font-semibold text-[#252B27]">
                01. Admin-Reviewed Public Listings
              </h3>
              <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
                New property submissions enter a strict pending queue and appear publicly only after approval.
              </p>
            </div>
            <div className="bg-white border border-neutral-200 rounded-xl p-6">
              <FileCheck2 className="w-6 h-6 text-[#123B2A]" />
              <h3 className="mt-4 font-display text-base font-semibold text-[#252B27]">
                02. Category-Specific Specifications
              </h3>
              <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
                Structured details tailored separately for apartments, plots, commercial showrooms, and farmland.
              </p>
            </div>
            <div className="bg-white border border-neutral-200 rounded-xl p-6">
              <Clock className="w-6 h-6 text-[#123B2A]" />
              <h3 className="mt-4 font-display text-base font-semibold text-[#252B27]">
                03. Direct Owner, Agent &amp; Builder CRM
              </h3>
              <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
                Schedule site visits, send direct inquiries or WhatsApp messages, and track response status from your dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Real Estate Insights / Blog */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="font-display text-2xl font-bold text-[#123B2A]">
              Real Estate Insights &amp; Guides
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Practical due-diligence guides for buying residential, commercial, and agricultural land.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {posts.map((post) => (
              <article key={post._id} className="border border-neutral-200 rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-[4/3] bg-[#F6F8F5]">
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xs text-neutral-500 flex items-center gap-2">
                    <span className="font-medium text-[#123B2A]">{post.category}</span>
                    <span>·</span>
                    <span>{post.readTime}</span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-semibold text-[#252B27] leading-snug">
                    {post.title}
                  </h3>
                  <p className="mt-2 text-sm text-neutral-600 line-clamp-3 flex-1">{post.excerpt}</p>
                  <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5 text-[#C6A15B]" />
                      {post.authorName}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Client Testimonials */}
      <TestimonialSection />

      {/* 8. Call To Action */}
      <section className="py-16 bg-[#123B2A] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C6A15B]">
              List With Trimaan Real Estate And Developer
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-balance">
              Ready to sell, rent, or showcase your project?
            </h2>
            <p className="mt-3 text-sm text-neutral-200 leading-relaxed">
              Submit your property through our 9-step listing workflow. Every verified owner, agent, and builder receives real-time lead notifications and site-visit scheduling tools.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/post-property"
              className="px-6 py-3 bg-[#C6A15B] text-[#123B2A] font-semibold text-sm rounded-lg hover:bg-[#b5914b] transition-colors whitespace-nowrap"
            >
              Post Your Property
            </Link>
            <Link
              to="/contact"
              className="px-6 py-3 border border-white/30 text-white font-medium text-sm rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              Speak With Our Desk
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
