import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  MapPin,
  Phone,
  MessageCircle,
  Heart,
  Share2,
  ShieldCheck,
  Calendar,
  Flag,
  Check,
  FileText,
  Home,
  Scale,
} from 'lucide-react';
import api from '../lib/api';
import type { Property } from '../types';
import { formatINR, formatAreaUnit, formatPurposeLabel, buildWhatsAppLink } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCompare } from '../context/CompareContext';
import { useActiveProperty } from '../context/ActivePropertyContext';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyMap } from '../components/MapsView';
import { SeoHead } from '../components/SeoHead';

export function PropertyDetailPage() {
  const { slugOrId } = useParams<{ slugOrId: string }>();
  const navigate = useNavigate();
  const { user, favoriteIds, toggleFavorite } = useAuth();
  const { showToast } = useToast();
  const { isCompared, toggleCompare, items: compareItems } = useCompare();
  const { setActiveProperty } = useActiveProperty();

  const [property, setProperty] = useState<Property | null>(null);
  const [similar, setSimilar] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);

  // Contact Tab: inquiry | callback | visit
  const [contactTab, setContactTab] = useState<'inquiry' | 'callback' | 'visit'>('inquiry');
  const [buyerName, setBuyerName] = useState(user?.name || '');
  const [buyerEmail, setBuyerEmail] = useState(user?.email || '');
  const [buyerPhone, setBuyerPhone] = useState(user?.phone || '');
  const [message, setMessage] = useState('I am interested in this property. Please share further details.');
  const [visitDate, setVisitDate] = useState('');
  const [visitTime, setVisitTime] = useState('11:00 AM');
  const [spamChallenge, setSpamChallenge] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Report modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Incorrect Price or Details');
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => {
    if (user) {
      setBuyerName((v) => v || user.name);
      setBuyerEmail((v) => v || user.email);
      setBuyerPhone((v) => v || user.phone);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await api.get(`/properties/${slugOrId}`);
        if (!active) return;
        const prop: Property = res.data.property;
        setProperty(prop);
        setActiveProperty({
          title: prop.title,
          propertyCode: prop.propertyCode,
          slug: prop.slug,
        });
        setActiveImage(0);

        void api.post(`/properties/${prop._id}/view`).catch(() => {});
        const simRes = await api.get(`/properties/${prop._id}/similar`);
        if (active) setSimilar(simRes.data.items || []);
      } catch {
        if (active) {
          setProperty(null);
          setActiveProperty(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
      setActiveProperty(null);
    };
  }, [slugOrId, setActiveProperty]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-pulse space-y-6">
        <div className="h-5 w-64 bg-neutral-200 rounded" />
        <div className="h-96 w-full bg-neutral-200 rounded-xl" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#123B2A]">Property Not Found</h1>
        <p className="mt-2 text-sm text-neutral-600">
          This listing may have been removed or is awaiting admin approval.
        </p>
        <Link
          to="/search"
          className="mt-5 inline-block px-5 py-2.5 bg-[#123B2A] text-white text-sm font-medium rounded-lg"
        >
          Browse Approved Listings
        </Link>
      </div>
    );
  }

  const images = property.media?.images || [];
  const isSaved = favoriteIds.includes(property._id);

  const handleSave = async () => {
    if (!user) {
      showToast('Please log in to save favourites.', 'info');
      navigate('/login');
      return;
    }
    try {
      const saved = await toggleFavorite(property._id);
      showToast(saved ? 'Saved to favourites.' : 'Removed from favourites.', 'success');
    } catch {
      showToast('Could not update favourites.', 'error');
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: property.title, url: shareUrl });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(shareUrl);
    showToast('Property link copied to clipboard.', 'success');
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (contactTab === 'visit') {
        await api.post('/visits', {
          propertyId: property._id,
          visitorName: buyerName,
          visitorPhone: buyerPhone,
          visitorEmail: buyerEmail,
          preferredDate: visitDate,
          preferredTime: visitTime,
          notes: message,
        });
        showToast('Site visit scheduled. Property representative notified.', 'success');
      } else {
        await api.post('/inquiries', {
          propertyId: property._id,
          buyerName,
          buyerEmail,
          buyerPhone,
          buyerWhatsapp: buyerPhone,
          message:
            contactTab === 'callback'
              ? `Callback requested for ${property.propertyCode}. ${message}`
              : message,
          inquiryType: contactTab,
          challengeAnswer: spamChallenge,
          challengeExpected: '7',
          honeypot,
        });
        showToast('Inquiry submitted successfully.', 'success');
      }
      setSpamChallenge('');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Could not send request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post(`/properties/${property._id}/report`, {
        reason: reportReason,
        details: reportDetails,
        reporterEmail: user?.email,
      });
      showToast('Report submitted for admin review.', 'success');
      setReportOpen(false);
      setReportDetails('');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Could not submit report.', 'error');
    }
  };

  const listingLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: property.title,
    description: property.description,
    url: window.location.href,
    offers: {
      '@type': 'Offer',
      price: property.pricing.expectedPrice,
      priceCurrency: 'INR',
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: property.location.address,
      addressLocality: property.location.city,
      addressRegion: property.location.state,
      postalCode: property.location.pincode || '',
      addressCountry: 'IN',
    },
  };

  return (
    <div className="bg-[#F6F8F5] min-h-screen pb-16">
      <SeoHead
        title={`${property.title} | Trimaan Real Estate`}
        description={property.description.slice(0, 155)}
        structuredData={listingLd}
      />

      <div className="bg-white border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <Breadcrumbs
            items={[
              { label: property.category, to: `/${property.category.toLowerCase()}` },
              { label: property.location.city, to: `/property/buy/${property.location.city.toLowerCase()}` },
              { label: property.propertyCode },
            ]}
          />

          <div className="mt-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div>
              <div className="flex items-center flex-wrap gap-2 text-xs text-neutral-600">
                <span className="font-mono font-semibold text-[#123B2A]">{property.propertyCode}</span>
                <span>·</span>
                <span>{formatPurposeLabel(property.purpose)}</span>
                <span>·</span>
                <span>{property.category}</span>
                <span>·</span>
                <span>{property.subcategory}</span>
                {property.isVerified && property.approvalStatus === 'APPROVED' && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 text-emerald-800 font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified Listing
                    </span>
                  </>
                )}
                {property.isDemoData && (
                  <>
                    <span>·</span>
                    <span className="text-[#A98643] font-semibold">Demo Sample Listing</span>
                  </>
                )}
              </div>

              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#252B27] leading-snug">
                {property.title}
              </h1>

              <p className="mt-2 flex items-center gap-1.5 text-sm text-neutral-600">
                <MapPin className="w-4 h-4 text-[#C6A15B] shrink-0" />
                <span>
                  {property.location.address}, {property.location.locality}, {property.location.city},{' '}
                  {property.location.state} {property.location.pincode}
                </span>
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-2 shrink-0">
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#123B2A] tabular-nums">
                {formatINR(property.pricing.expectedPrice, property.purpose)}
              </p>
              <p className="text-xs text-neutral-500 tabular-nums">
                {property.pricing.pricePerSqFt
                  ? `₹ ${property.pricing.pricePerSqFt.toLocaleString('en-IN')} / sq.ft.`
                  : ''}{' '}
                {property.pricing.negotiable ? '· Price Negotiable' : ''}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => toggleCompare(property)}
                  aria-pressed={isCompared(property._id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-lg transition-colors ${
                    isCompared(property._id)
                      ? 'bg-[#123B2A] border-[#123B2A] text-white'
                      : 'bg-white border-neutral-300 hover:bg-[#F6F8F5] text-[#252B27]'
                  }`}
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>{isCompared(property._id) ? 'In Compare' : 'Compare'}</span>
                </button>
                {compareItems.length >= 2 && (
                  <Link
                    to={`/compare?ids=${compareItems.map((i) => i._id).join(',')}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#123B2A] border border-[#C6A15B] rounded-lg bg-[#F6F8F5] hover:bg-[#123B2A] hover:text-white transition-colors"
                  >
                    <span>Compare ({compareItems.length})</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-neutral-300 rounded-lg bg-white hover:bg-[#F6F8F5]"
                >
                  <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-red-600 text-red-600' : ''}`} />
                  <span>{isSaved ? 'Saved' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-neutral-300 rounded-lg bg-white hover:bg-[#F6F8F5]"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-neutral-300 rounded-lg bg-white text-neutral-600 hover:text-red-700"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Report</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* Gallery */}
          <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
            <div className="aspect-[16/10] bg-[#F6F8F5] relative">
              {images.length > 0 ? (
                <img
                  src={images[activeImage]?.url || images[0].url}
                  alt={images[activeImage]?.caption || property.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-neutral-500">
                  <Home className="w-10 h-10 mb-2" />
                  <span className="text-sm">No photos uploaded</span>
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="p-3 flex items-center gap-2.5 overflow-x-auto border-t border-neutral-200">
                {images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    className={`w-20 h-14 rounded-lg overflow-hidden border-2 shrink-0 ${
                      activeImage === i ? 'border-[#123B2A]' : 'border-transparent opacity-70'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={`View ${i + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Key Highlights Grid */}
          <div className="bg-white border border-neutral-200 rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#123B2A] mb-4">
              Property Specifications
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6 text-sm">
              <div>
                <p className="text-xs text-neutral-500">Total Area</p>
                <p className="font-medium text-[#252B27] tabular-nums">
                  {formatAreaUnit(property.area.totalSize, property.area.sizeUnit)}
                </p>
              </div>
              {property.area.builtUpArea && (
                <div>
                  <p className="text-xs text-neutral-500">Built-up Area</p>
                  <p className="font-medium text-[#252B27] tabular-nums">
                    {formatAreaUnit(property.area.builtUpArea, property.area.builtUpUnit)}
                  </p>
                </div>
              )}
              {property.area.carpetArea && (
                <div>
                  <p className="text-xs text-neutral-500">Carpet Area</p>
                  <p className="font-medium text-[#252B27] tabular-nums">
                    {formatAreaUnit(property.area.carpetArea, property.area.carpetUnit)}
                  </p>
                </div>
              )}
              {property.area.plotArea && (
                <div>
                  <p className="text-xs text-neutral-500">Plot Area</p>
                  <p className="font-medium text-[#252B27] tabular-nums">
                    {formatAreaUnit(property.area.plotArea, property.area.plotUnit)}
                  </p>
                </div>
              )}
              {property.configuration?.bhk && (
                <div>
                  <p className="text-xs text-neutral-500">Configuration</p>
                  <p className="font-medium text-[#252B27]">{property.configuration.bhk} BHK</p>
                </div>
              )}
              {property.configuration?.bathrooms !== undefined && (
                <div>
                  <p className="text-xs text-neutral-500">Bathrooms</p>
                  <p className="font-medium text-[#252B27] tabular-nums">
                    {property.configuration.bathrooms}
                  </p>
                </div>
              )}
              {property.configuration?.balconies !== undefined && (
                <div>
                  <p className="text-xs text-neutral-500">Balconies</p>
                  <p className="font-medium text-[#252B27] tabular-nums">
                    {property.configuration.balconies}
                  </p>
                </div>
              )}
              {property.configuration?.furnishingStatus && (
                <div>
                  <p className="text-xs text-neutral-500">Furnishing</p>
                  <p className="font-medium text-[#252B27]">
                    {property.configuration.furnishingStatus}
                  </p>
                </div>
              )}
              {property.configuration?.facingDirection && (
                <div>
                  <p className="text-xs text-neutral-500">Facing</p>
                  <p className="font-medium text-[#252B27]">
                    {property.configuration.facingDirection}
                  </p>
                </div>
              )}
              {property.configuration?.parking && (
                <div>
                  <p className="text-xs text-neutral-500">Parking</p>
                  <p className="font-medium text-[#252B27]">{property.configuration.parking}</p>
                </div>
              )}
              {property.configuration?.waterAvailability && (
                <div>
                  <p className="text-xs text-neutral-500">Water Availability</p>
                  <p className="font-medium text-[#252B27]">
                    {property.configuration.waterAvailability}
                  </p>
                </div>
              )}
              {property.configuration?.roadAccess && (
                <div>
                  <p className="text-xs text-neutral-500">Road Access</p>
                  <p className="font-medium text-[#252B27]">{property.configuration.roadAccess}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-neutral-500">Possession Status</p>
                <p className="font-medium text-[#252B27]">
                  {property.status === 'under_construction'
                    ? `Under Construction ${property.configuration?.possessionDate ? `(${property.configuration.possessionDate})` : ''}`
                    : 'Ready to Move'}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">Transaction Type</p>
                <p className="font-medium text-[#252B27] capitalize">{property.transactionType}</p>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="bg-white border border-neutral-200 rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#123B2A] mb-3">
              About This Property
            </h2>
            <p className="text-sm text-neutral-700 leading-relaxed whitespace-pre-line">
              {property.description}
            </p>
            {(property.media?.videoUrl || property.media?.floorPlanUrl || property.media?.brochureUrl) && (
              <div className="mt-5 pt-4 border-t border-neutral-100 flex flex-wrap gap-3">
                {property.media.videoUrl && (
                  <a
                    href={property.media.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-neutral-300 rounded-lg hover:bg-[#F6F8F5]"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#123B2A]" /> Property Video Tour
                  </a>
                )}
                {property.media.floorPlanUrl && (
                  <a
                    href={property.media.floorPlanUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-neutral-300 rounded-lg hover:bg-[#F6F8F5]"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#123B2A]" /> View Floor Plan
                  </a>
                )}
                {property.media.brochureUrl && (
                  <a
                    href={property.media.brochureUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-neutral-300 rounded-lg hover:bg-[#F6F8F5]"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#123B2A]" /> Download Brochure
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Amenities & Nearby */}
          {(property.amenities?.length > 0 || property.nearbyLocations?.length > 0) && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-6">
              {property.amenities?.length > 0 && (
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#123B2A] mb-3">Amenities</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-sm">
                    {property.amenities.map((am) => (
                      <div key={am} className="flex items-center gap-2 text-neutral-700">
                        <Check className="w-4 h-4 text-[#123B2A] shrink-0" />
                        <span>{am}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {property.nearbyLocations?.length > 0 && (
                <div className="pt-4 border-t border-neutral-100">
                  <h2 className="font-display text-base font-semibold text-[#123B2A] mb-2">
                    Nearby Landmarks &amp; Connectivity
                  </h2>
                  <p className="text-sm text-neutral-600">{property.nearbyLocations.join(' · ')}</p>
                </div>
              )}
            </div>
          )}

          {/* Location Map */}
          <div className="bg-white border border-neutral-200 rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#123B2A] mb-3">
              Location &amp; Neighborhood Map
            </h2>
            <p className="text-xs text-neutral-500 mb-4">
              {property.location.landmark ? `Landmark: ${property.location.landmark} · ` : ''}
              {property.location.locality}, {property.location.city}
            </p>
            <PropertyMap
              properties={[property]}
              center={{ lat: property.location.lat, lng: property.location.lng }}
              zoom={14}
              heightClass="h-80"
            />
          </div>
        </div>

        {/* Contact & CRM Sidebar */}
        <aside className="space-y-6 lg:sticky lg:top-20">
          <div className="bg-white border border-neutral-200 rounded-xl p-6">
            <div className="pb-4 border-b border-neutral-100">
              <p className="text-xs text-neutral-500">{property.contact.posterType} Contact</p>
              <h3 className="font-display text-base font-semibold text-[#123B2A] mt-0.5">
                {property.contact.name}
              </h3>
              <p className="text-xs text-neutral-600 mt-1 tabular-nums">
                {property.contact.showContactNumber ? property.contact.mobile : 'Protected (Use Inquiry Form)'}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {property.contact.showContactNumber && (
                  <a
                    href={`tel:${property.contact.mobile}`}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 bg-[#123B2A] text-white text-xs font-semibold rounded-lg hover:bg-[#0B261B]"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#C6A15B]" />
                    <span>Call Now</span>
                  </a>
                )}
                <a
                  href={buildWhatsAppLink(
                    property.contact.whatsapp || property.contact.mobile,
                    property.title,
                    property.propertyCode
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 border border-emerald-700 text-emerald-800 text-xs font-semibold rounded-lg hover:bg-emerald-50"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-1 bg-[#F6F8F5] p-1 rounded-lg">
              {[
                { key: 'inquiry', label: 'Send Inquiry' },
                { key: 'callback', label: 'Callback' },
                { key: 'visit', label: 'Site Visit' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setContactTab(t.key as any)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    contactTab === t.key ? 'bg-white text-[#123B2A] shadow-sm' : 'text-neutral-600'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleContactSubmit} className="mt-4 space-y-3">
              {/* Honeypot */}
              <input
                type="text"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="hidden"
                tabIndex={-1}
                autoComplete="off"
              />
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Mobile / WhatsApp</label>
                <input
                  type="tel"
                  required
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                />
              </div>

              {contactTab === 'visit' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Date</label>
                    <input
                      type="date"
                      required
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className="w-full px-2.5 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Time</label>
                    <select
                      value={visitTime}
                      onChange={(e) => setVisitTime(e.target.value)}
                      className="w-full px-2.5 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
                    >
                      <option>10:00 AM</option>
                      <option>11:00 AM</option>
                      <option>02:00 PM</option>
                      <option>04:00 PM</option>
                      <option>05:30 PM</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Message</label>
                <textarea
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                />
              </div>

              {contactTab !== 'visit' && (
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Spam Check: What is 4 + 3?
                  </label>
                  <input
                    type="text"
                    required
                    value={spamChallenge}
                    onChange={(e) => setSpamChallenge(e.target.value)}
                    placeholder="Enter answer"
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 bg-[#123B2A] text-white text-sm font-semibold rounded-lg hover:bg-[#0B261B] disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {contactTab === 'visit' && <Calendar className="w-4 h-4 text-[#C6A15B]" />}
                <span>
                  {submitting
                    ? 'Submitting...'
                    : contactTab === 'visit'
                      ? 'Schedule Site Visit'
                      : contactTab === 'callback'
                        ? 'Request Callback'
                        : 'Send Inquiry'}
                </span>
              </button>
            </form>
          </div>
        </aside>
      </div>

      {/* Similar Properties */}
      {similar.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
          <h2 className="font-display text-2xl font-bold text-[#123B2A] mb-6">Similar Properties</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {similar.map((item) => (
              <PropertyCard key={item._id} property={item} />
            ))}
          </div>
        </section>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-neutral-200 max-w-md w-full p-6">
            <h3 className="font-display text-lg font-semibold text-[#123B2A]">Report Listing</h3>
            <form onSubmit={handleReportSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
                >
                  <option>Incorrect Price or Details</option>
                  <option>Property Already Sold / Rented</option>
                  <option>Suspected Duplicate / Spam</option>
                  <option>Unresponsive Contact</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Details</label>
                <textarea
                  rows={3}
                  required
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe the issue..."
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-4 py-2 text-sm border border-neutral-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
