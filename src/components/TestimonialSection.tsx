import React, { useEffect, useMemo, useState } from 'react';
import {
  Star,
  Quote,
  ChevronLeft,
  ChevronRight,
  MessageSquarePlus,
  X,
  MapPin,
  CheckCircle2,
  LayoutGrid,
} from 'lucide-react';
import api from '../lib/api';
import type { TestimonialItem } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ITEMS_PER_PAGE = 6;

type CategoryFilter = 'all' | 'buyers' | 'sellers' | 'commercial' | 'nri';

function getInitials(name: string): string {
  const parts = name
    .replace(/&/g, ' ')
    .replace(/Col\.|Dr\./g, '')
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'TR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function matchesFilter(item: TestimonialItem, filter: CategoryFilter): boolean {
  if (filter === 'all') return true;
  const roleLower = item.role.toLowerCase();
  const cityLower = item.city.toLowerCase();
  const propLower = (item.propertyType || '').toLowerCase();

  if (filter === 'buyers') {
    return (
      roleLower.includes('buyer') ||
      roleLower.includes('tenant') ||
      roleLower.includes('land')
    );
  }
  if (filter === 'sellers') {
    return roleLower.includes('seller') || roleLower.includes('partner');
  }
  if (filter === 'commercial') {
    return (
      roleLower.includes('commercial') ||
      roleLower.includes('plot') ||
      propLower.includes('office') ||
      propLower.includes('showroom') ||
      propLower.includes('warehouse') ||
      propLower.includes('plot')
    );
  }
  if (filter === 'nri') {
    return roleLower.includes('nri') || cityLower.includes('dubai');
  }
  return true;
}

export function TestimonialSection() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [filter, setFilter] = useState<CategoryFilter>('all');

  // Submit Testimonial Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [role, setRole] = useState('Home Buyer');
  const [city, setCity] = useState('Mohali, Punjab');
  const [propertyType, setPropertyType] = useState('');
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState('');
  const [challengeAnswer, setChallengeAnswer] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (user?.name && !name) {
      setName(user.name);
    }
  }, [user, name]);

  useEffect(() => {
    let active = true;
    api
      .get('/testimonials')
      .then((res) => {
        if (!active) return;
        setTestimonials(res.data.items || []);
      })
      .catch((err) => {
        console.error('Failed to load testimonials:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(
    () => testimonials.filter((item) => matchesFilter(item, filter)),
    [testimonials, filter]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleItems = showAll
    ? filtered
    : filtered.slice(safePage * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE + ITEMS_PER_PAGE);

  const avgRating = useMemo(() => {
    if (testimonials.length === 0) return '5.0';
    const sum = testimonials.reduce((acc, item) => acc + (item.rating || 5), 0);
    return (sum / testimonials.length).toFixed(1);
  }, [testimonials]);

  const handleFilterChange = (next: CategoryFilter) => {
    setFilter(next);
    setPage(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/testimonials', {
        name,
        role,
        city,
        propertyType,
        rating,
        quote,
        honeypot,
        challengeAnswer,
        challengeExpected: '7',
      });
      showToast(res.data.message || 'Review submitted for moderation.', 'success');
      setSubmitted(true);
      setQuote('');
      setPropertyType('');
      setChallengeAnswer('');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Could not submit review.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!loading && testimonials.length === 0) {
    return null;
  }

  return (
    <section
      className="py-16 bg-[#F6F8F5] border-t border-neutral-200"
      aria-labelledby="testimonials-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A98643]">
              Client Stories &amp; Reviews
            </p>
            <h2
              id="testimonials-heading"
              className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#123B2A]"
            >
              Trusted by Buyers, Sellers &amp; Investors
            </h2>
            <p className="mt-1.5 text-sm text-neutral-600 max-w-2xl">
              Real experiences from families, business owners, and NRIs across Chandigarh Tricity, Punjab, and Dubai.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!loading && testimonials.length > 0 && (
              <div className="bg-white border border-neutral-200 rounded-xl px-4 py-2.5 flex items-center gap-3">
                <div className="flex items-center gap-0.5" aria-label={`Rated ${avgRating} out of 5`}>
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-[#C6A15B] text-[#C6A15B]" />
                  ))}
                </div>
                <div className="text-xs">
                  <span className="font-display font-bold text-[#123B2A] tabular-nums">
                    {avgRating} / 5.0
                  </span>
                  <span className="text-neutral-500 ml-1.5 tabular-nums">
                    ({testimonials.length} client reviews)
                  </span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#123B2A]/25 text-[#123B2A] text-xs sm:text-sm font-semibold rounded-lg hover:bg-[#123B2A] hover:text-white transition-colors"
            >
              <MessageSquarePlus className="w-4 h-4 text-[#C6A15B]" />
              <span>Share Your Experience</span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs & View All Toggle */}
        {!loading && testimonials.length > 0 && (
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              {[
                { key: 'all', label: `All Reviews (${testimonials.length})` },
                { key: 'buyers', label: 'Buyers & Tenants' },
                { key: 'sellers', label: 'Sellers & Partners' },
                { key: 'commercial', label: 'Commercial & Plots' },
                { key: 'nri', label: 'NRI & Dubai' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleFilterChange(tab.key as CategoryFilter)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    filter === tab.key
                      ? 'bg-[#123B2A] text-white border-[#123B2A]'
                      : 'bg-white text-[#252B27] border-neutral-200 hover:border-[#123B2A]/40'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {filtered.length > ITEMS_PER_PAGE && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#123B2A] bg-white border border-neutral-300 rounded-lg hover:bg-[#123B2A] hover:text-white transition-colors shrink-0 self-start sm:self-auto"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{showAll ? 'Show Paginated (6)' : `View All (${filtered.length})`}</span>
              </button>
            )}
          </div>
        )}

        {/* Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-neutral-200 rounded-xl p-6 h-60 animate-pulse flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="h-4 w-24 bg-neutral-200 rounded" />
                  <div className="h-3 w-full bg-neutral-100 rounded" />
                  <div className="h-3 w-5/6 bg-neutral-100 rounded" />
                  <div className="h-3 w-4/6 bg-neutral-100 rounded" />
                </div>
                <div className="flex items-center gap-3 pt-4 border-t border-neutral-100">
                  <div className="w-10 h-10 bg-neutral-200 rounded-lg" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-32 bg-neutral-200 rounded" />
                    <div className="h-3 w-24 bg-neutral-100 rounded" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleItems.map((item) => (
                <article
                  key={item._id}
                  className="bg-white border border-neutral-200 rounded-xl p-6 flex flex-col justify-between hover:border-[#123B2A]/35 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div
                        className="flex items-center gap-0.5"
                        aria-label={`${item.rating} out of 5 stars`}
                      >
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-4 h-4 ${
                              idx < item.rating
                                ? 'fill-[#C6A15B] text-[#C6A15B]'
                                : 'text-neutral-300'
                            }`}
                          />
                        ))}
                      </div>
                      <Quote className="w-5 h-5 text-[#C6A15B]/50 shrink-0" />
                    </div>

                    <p className="mt-4 text-sm text-[#252B27] leading-relaxed">
                      “{item.quote}”
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-neutral-100 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#123B2A] text-white font-display text-xs font-bold flex items-center justify-center shrink-0">
                      {getInitials(item.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-sm font-semibold text-[#123B2A] truncate">
                        {item.name}
                      </h3>
                      <p className="text-xs text-neutral-600 truncate">
                        {item.role}
                        {item.propertyType ? ` · ${item.propertyType}` : ''}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-neutral-500 truncate">
                        <MapPin className="w-3 h-3 text-[#C6A15B] shrink-0" />
                        <span>{item.city}</span>
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {/* Pagination Controls */}
            {!showAll && totalPages > 1 && (
              <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-neutral-500 tabular-nums">
                  Showing {safePage * ITEMS_PER_PAGE + 1}–
                  {Math.min((safePage + 1) * ITEMS_PER_PAGE, filtered.length)} of {filtered.length}{' '}
                  client stories (Page {safePage + 1} of {totalPages})
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => (p - 1 + totalPages) % totalPages)}
                    aria-label="Previous testimonials"
                    className="w-9 h-9 rounded-lg bg-white border border-neutral-300 flex items-center justify-center text-[#123B2A] hover:bg-[#123B2A] hover:text-white transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="flex items-center gap-1.5 px-1">
                    {Array.from({ length: totalPages }).map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPage(idx)}
                        aria-label={`Show testimonials page ${idx + 1}`}
                        className={`h-8 min-w-[32px] px-2 rounded-lg text-xs font-semibold tabular-nums border transition-colors ${
                          idx === safePage
                            ? 'bg-[#123B2A] text-white border-[#123B2A]'
                            : 'bg-white text-neutral-600 border-neutral-200 hover:border-[#123B2A]/40'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPage((p) => (p + 1) % totalPages)}
                    aria-label="Next testimonials"
                    className="w-9 h-9 rounded-lg bg-white border border-neutral-300 flex items-center justify-center text-[#123B2A] hover:bg-[#123B2A] hover:text-white transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Share Experience Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Submit client testimonial"
        >
          <div className="bg-white rounded-xl border border-neutral-200 max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#123B2A]">
                  Share Your Trimaan Experience
                </h3>
                <p className="text-xs text-neutral-500">
                  Reviews are verified by our moderation desk before going live.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-2 rounded-lg border border-neutral-200 text-neutral-600 hover:bg-[#F6F8F5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submitted ? (
              <div className="p-8 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
                <h4 className="font-display text-lg font-semibold text-[#123B2A]">
                  Thank You for Your Feedback
                </h4>
                <p className="text-sm text-neutral-600">
                  Your testimonial has been received and queued for review by our team.
                </p>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="mt-2 px-5 py-2.5 bg-[#123B2A] text-white text-sm font-semibold rounded-lg"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                <input
                  type="text"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="hidden"
                  tabIndex={-1}
                  autoComplete="off"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Amanpreet Singh"
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">
                      Your Role *
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
                    >
                      <option>Home Buyer</option>
                      <option>Property Seller</option>
                      <option>Tenant</option>
                      <option>Commercial Investor</option>
                      <option>Plot / Land Buyer</option>
                      <option>NRI Investor</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Mohali, Chandigarh, Dubai..."
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">
                      Property Type (Optional)
                    </label>
                    <input
                      type="text"
                      value={propertyType}
                      onChange={(e) => setPropertyType(e.target.value)}
                      placeholder="e.g. 3 BHK Flat, Commercial SCO"
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1.5">
                    Rating *
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className="p-1 rounded hover:bg-[#F6F8F5]"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= rating
                              ? 'fill-[#C6A15B] text-[#C6A15B]'
                              : 'text-neutral-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs text-neutral-500 tabular-nums">{rating} / 5</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Your Experience *
                  </label>
                  <textarea
                    rows={3}
                    required
                    minLength={20}
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    placeholder="Share how Trimaan helped you find, compare, or sell your property..."
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Spam Check: What is 3 + 4? *
                  </label>
                  <input
                    type="text"
                    required
                    value={challengeAnswer}
                    onChange={(e) => setChallengeAnswer(e.target.value)}
                    className="w-32 px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 text-xs font-medium border border-neutral-300 rounded-lg text-neutral-600 hover:bg-[#F6F8F5]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 text-xs font-semibold bg-[#123B2A] text-white rounded-lg hover:bg-[#0B261B] disabled:opacity-50"
                  >
                    {submitting ? 'Submitting...' : 'Submit Review'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
