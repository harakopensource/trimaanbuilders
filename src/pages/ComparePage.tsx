import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Scale,
  X,
  Plus,
  Check,
  Minus,
  MapPin,
  ShieldCheck,
  Star,
  Share2,
  Trash2,
  Search,
  ArrowUpRight,
  MessageCircle,
  Home,
  SlidersHorizontal,
} from 'lucide-react';
import type { Property } from '../types';
import api from '../lib/api';
import {
  formatINR,
  formatAreaUnit,
  formatPurposeLabel,
  getCoverImage,
  buildWhatsAppLink,
} from '../lib/format';
import { useCompare } from '../context/CompareContext';
import { useToast } from '../context/ToastContext';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';

interface CompareRowDef {
  id: string;
  label: string;
  render: (p: Property) => React.ReactNode;
  compareValue: (p: Property) => string;
  shouldShow?: (items: Property[]) => boolean;
}

function toSqFt(size?: number, unit?: string): number | null {
  if (!size || size <= 0) return null;
  switch (unit) {
    case 'Square Yard':
      return size * 9;
    case 'Square Meter':
      return size * 10.7639;
    case 'Acre':
      return size * 43560;
    default:
      return size;
  }
}

export function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { items: contextItems, maxItems, syncItems } = useCompare();
  const { showToast } = useToast();

  const [displayItems, setDisplayItems] = useState<Property[]>(contextItems);
  const [hydrating, setHydrating] = useState(false);
  const [differencesOnly, setDifferencesOnly] = useState(false);

  // Add property picker modal state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [catalog, setCatalog] = useState<Property[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerPurpose, setPickerPurpose] = useState<'all' | 'sell' | 'rent'>('all');

  const idsParam = searchParams.get('ids') || '';

  // Hydrate from URL ?ids= if provided; otherwise reflect context items
  useEffect(() => {
    const rawIds = idsParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, maxItems);

    if (rawIds.length === 0) {
      setDisplayItems(contextItems);
      return;
    }

    const currentIds = displayItems.map((i) => i._id).join(',');
    const targetIds = rawIds.join(',');
    if (currentIds === targetIds && displayItems.length > 0) {
      return;
    }

    let cancelled = false;
    setHydrating(true);

    Promise.allSettled(rawIds.map((id) => api.get(`/properties/${encodeURIComponent(id)}`)))
      .then((results) => {
        if (cancelled) return;
        const resolved: Property[] = [];
        for (const res of results) {
          if (res.status === 'fulfilled' && res.value.data?.property) {
            const prop = res.value.data.property as Property;
            if (!resolved.some((r) => r._id === prop._id)) {
              resolved.push(prop);
            }
          }
        }
        setDisplayItems(resolved);
        if (resolved.length > 0) {
          syncItems(resolved);
        }
      })
      .finally(() => {
        if (!cancelled) setHydrating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [idsParam, maxItems]);

  // Keep local display synced if context changes when no URL ids are driving it
  useEffect(() => {
    if (!idsParam) {
      setDisplayItems(contextItems);
    }
  }, [contextItems, idsParam]);

  const updateUrlIds = (nextItems: Property[]) => {
    if (nextItems.length === 0) {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ ids: nextItems.map((p) => p._id).join(',') }, { replace: true });
    }
  };

  const handleRemoveItem = (id: string) => {
    const next = displayItems.filter((p) => p._id !== id);
    setDisplayItems(next);
    syncItems(next);
    updateUrlIds(next);
    showToast('Removed property from comparison.', 'info');
  };

  const handleClearAll = () => {
    setDisplayItems([]);
    syncItems([]);
    updateUrlIds([]);
    showToast('Comparison cleared.', 'info');
  };

  const handleAddItem = (property: Property) => {
    if (displayItems.some((p) => p._id === property._id)) {
      showToast('This property is already in your comparison.', 'info');
      return;
    }
    if (displayItems.length >= maxItems) {
      showToast(`Maximum ${maxItems} properties can be compared at once.`, 'info');
      return;
    }
    const next = [...displayItems, property];
    setDisplayItems(next);
    syncItems(next);
    updateUrlIds(next);
    setPickerOpen(false);
    showToast(`Added "${property.propertyCode}" to comparison.`, 'success');
  };

  const openPicker = async () => {
    setPickerOpen(true);
    if (catalog.length === 0) {
      setCatalogLoading(true);
      try {
        const res = await api.get('/properties?limit=48');
        setCatalog(res.data.items || []);
      } catch {
        showToast('Could not load listings for comparison picker.', 'error');
      } finally {
        setCatalogLoading(false);
      }
    }
  };

  const handleCopyShareLink = async () => {
    if (displayItems.length === 0) return;
    const url = `${window.location.origin}/compare?ids=${displayItems.map((p) => p._id).join(',')}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Comparison link copied to clipboard.', 'success');
    } catch {
      showToast('Copy the page URL from your browser bar to share.', 'info');
    }
  };

  // Decision insights (only compute when comparison is apples-to-apples)
  const insights = useMemo(() => {
    if (displayItems.length < 2) {
      return { lowestPriceId: null, bestRateId: null, largestAreaId: null };
    }

    const purposes = new Set(displayItems.map((p) => (p.purpose === 'sell' ? 'sell' : 'rent')));
    let lowestPriceId: string | null = null;
    let bestRateId: string | null = null;

    if (purposes.size === 1) {
      const sortedByPrice = [...displayItems].sort(
        (a, b) => a.pricing.expectedPrice - b.pricing.expectedPrice
      );
      if (sortedByPrice[0].pricing.expectedPrice < sortedByPrice[1].pricing.expectedPrice) {
        lowestPriceId = sortedByPrice[0]._id;
      }

      const withRate = displayItems.filter(
        (p) => typeof p.pricing.pricePerSqFt === 'number' && p.pricing.pricePerSqFt > 0
      );
      if (withRate.length >= 2) {
        const sortedRate = [...withRate].sort(
          (a, b) => (a.pricing.pricePerSqFt || 0) - (b.pricing.pricePerSqFt || 0)
        );
        if ((sortedRate[0].pricing.pricePerSqFt || 0) < (sortedRate[1].pricing.pricePerSqFt || 0)) {
          bestRateId = sortedRate[0]._id;
        }
      }
    }

    const withSqFt = displayItems
      .map((p) => ({ id: p._id, sqFt: toSqFt(p.area.totalSize, p.area.sizeUnit) }))
      .filter((x): x is { id: string; sqFt: number } => x.sqFt !== null);

    let largestAreaId: string | null = null;
    if (withSqFt.length >= 2) {
      const sortedArea = [...withSqFt].sort((a, b) => b.sqFt - a.sqFt);
      if (sortedArea[0].sqFt > sortedArea[1].sqFt) {
        largestAreaId = sortedArea[0].id;
      }
    }

    return { lowestPriceId, bestRateId, largestAreaId };
  }, [displayItems]);

  const allAmenities = useMemo(() => {
    const set = new Set<string>();
    displayItems.forEach((p) => {
      (p.amenities || []).forEach((a) => set.add(a));
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [displayItems]);

  const sections: Array<{ title: string; rows: CompareRowDef[] }> = useMemo(() => {
    const filterDiff = (row: CompareRowDef) => {
      if (row.shouldShow && !row.shouldShow(displayItems)) return false;
      if (!differencesOnly || displayItems.length < 2) return true;
      const values = new Set(displayItems.map((p) => row.compareValue(p)));
      return values.size > 1;
    };

    const rawSections: Array<{ title: string; rows: CompareRowDef[] }> = [
      {
        title: 'Pricing & Terms',
        rows: [
          {
            id: 'price',
            label: 'Expected Price',
            compareValue: (p) => String(p.pricing.expectedPrice),
            render: (p) => (
              <div className="space-y-1">
                <span className="font-display font-bold text-[#123B2A] tabular-nums">
                  {formatINR(p.pricing.expectedPrice, p.purpose)}
                </span>
                {insights.lowestPriceId === p._id && (
                  <p className="text-[11px] font-semibold text-emerald-700">Lowest Price</p>
                )}
              </div>
            ),
          },
          {
            id: 'rate',
            label: 'Price / Sq.Ft.',
            compareValue: (p) => String(p.pricing.pricePerSqFt || ''),
            render: (p) => (
              <div className="space-y-1 tabular-nums">
                <span>
                  {p.pricing.pricePerSqFt
                    ? `₹ ${p.pricing.pricePerSqFt.toLocaleString('en-IN')} / sq.ft.`
                    : '—'}
                </span>
                {insights.bestRateId === p._id && (
                  <p className="text-[11px] font-semibold text-emerald-700">Best Rate / sq.ft.</p>
                )}
              </div>
            ),
          },
          {
            id: 'negotiable',
            label: 'Price Negotiable',
            compareValue: (p) => (p.pricing.negotiable ? 'Yes' : 'No'),
            render: (p) =>
              p.pricing.negotiable ? (
                <span className="text-emerald-800 font-medium">Yes, Negotiable</span>
              ) : (
                <span className="text-neutral-500">Fixed Price</span>
              ),
          },
          {
            id: 'maintenance',
            label: 'Maintenance Charges',
            compareValue: (p) => String(p.pricing.maintenanceCharges || ''),
            shouldShow: (items) => items.some((p) => Boolean(p.pricing.maintenanceCharges)),
            render: (p) =>
              p.pricing.maintenanceCharges ? (
                <span className="tabular-nums">
                  ₹ {p.pricing.maintenanceCharges.toLocaleString('en-IN')} / mo
                </span>
              ) : (
                <span className="text-neutral-400">—</span>
              ),
          },
          {
            id: 'deposit',
            label: 'Booking / Security Deposit',
            compareValue: (p) =>
              `${p.pricing.bookingAmount || ''}|${p.pricing.securityDeposit || ''}`,
            shouldShow: (items) =>
              items.some((p) => Boolean(p.pricing.bookingAmount || p.pricing.securityDeposit)),
            render: (p) => {
              const val = p.pricing.securityDeposit || p.pricing.bookingAmount;
              return val ? (
                <span className="tabular-nums">{formatINR(val)}</span>
              ) : (
                <span className="text-neutral-400">—</span>
              );
            },
          },
          {
            id: 'purpose',
            label: 'Listing Purpose',
            compareValue: (p) => p.purpose,
            render: (p) => <span className="font-medium">{formatPurposeLabel(p.purpose)}</span>,
          },
          {
            id: 'transaction',
            label: 'Transaction Type',
            compareValue: (p) => p.transactionType || '',
            render: (p) => (
              <span className="capitalize">
                {p.transactionType === 'new' ? 'New Booking' : 'Resale'}
              </span>
            ),
          },
          {
            id: 'status',
            label: 'Possession Status',
            compareValue: (p) => p.status,
            render: (p) => (
              <span>
                {p.status === 'under_construction' ? 'Under Construction' : 'Ready to Move'}
              </span>
            ),
          },
          {
            id: 'possessionDate',
            label: 'Possession Timeline',
            compareValue: (p) => p.configuration?.possessionDate || '',
            shouldShow: (items) => items.some((p) => Boolean(p.configuration?.possessionDate)),
            render: (p) => p.configuration?.possessionDate || <span className="text-neutral-400">—</span>,
          },
        ],
      },
      {
        title: 'Location & Neighbourhood',
        rows: [
          {
            id: 'city',
            label: 'City & State',
            compareValue: (p) => `${p.location.city}, ${p.location.state}`,
            render: (p) => (
              <span>
                {p.location.city}, {p.location.state}
              </span>
            ),
          },
          {
            id: 'locality',
            label: 'Locality / Sector',
            compareValue: (p) => `${p.location.locality}|${p.location.sector || ''}`,
            render: (p) => (
              <span>
                {p.location.locality}
                {p.location.sector ? `, ${p.location.sector}` : ''}
              </span>
            ),
          },
          {
            id: 'pincode',
            label: 'Pincode',
            compareValue: (p) => p.location.pincode || '',
            shouldShow: (items) => items.some((p) => Boolean(p.location.pincode)),
            render: (p) => (
              <span className="tabular-nums">
                {p.location.pincode || <span className="text-neutral-400">—</span>}
              </span>
            ),
          },
          {
            id: 'landmark',
            label: 'Landmark',
            compareValue: (p) => p.location.landmark || '',
            shouldShow: (items) => items.some((p) => Boolean(p.location.landmark)),
            render: (p) => p.location.landmark || <span className="text-neutral-400">—</span>,
          },
          {
            id: 'nearby',
            label: 'Nearby Landmarks',
            compareValue: (p) => (p.nearbyLocations || []).join(', '),
            shouldShow: (items) => items.some((p) => (p.nearbyLocations || []).length > 0),
            render: (p) =>
              p.nearbyLocations && p.nearbyLocations.length > 0 ? (
                <ul className="space-y-1 text-xs text-neutral-600">
                  {p.nearbyLocations.slice(0, 4).map((n, idx) => (
                    <li key={idx}>• {n}</li>
                  ))}
                </ul>
              ) : (
                <span className="text-neutral-400">—</span>
              ),
          },
        ],
      },
      {
        title: 'Dimensions & Area',
        rows: [
          {
            id: 'totalSize',
            label: 'Total Area',
            compareValue: (p) => `${p.area.totalSize} ${p.area.sizeUnit}`,
            render: (p) => (
              <div className="space-y-1 tabular-nums">
                <span className="font-semibold text-[#252B27]">
                  {formatAreaUnit(p.area.totalSize, p.area.sizeUnit)}
                </span>
                {insights.largestAreaId === p._id && (
                  <p className="text-[11px] font-semibold text-emerald-700">Largest Area</p>
                )}
              </div>
            ),
          },
          {
            id: 'builtUpArea',
            label: 'Built-up Area',
            compareValue: (p) => `${p.area.builtUpArea || ''} ${p.area.builtUpUnit || ''}`,
            shouldShow: (items) => items.some((p) => Boolean(p.area.builtUpArea)),
            render: (p) =>
              p.area.builtUpArea ? (
                <span className="tabular-nums">
                  {formatAreaUnit(p.area.builtUpArea, p.area.builtUpUnit)}
                </span>
              ) : (
                <span className="text-neutral-400">—</span>
              ),
          },
          {
            id: 'carpetArea',
            label: 'Carpet Area',
            compareValue: (p) => `${p.area.carpetArea || ''} ${p.area.carpetUnit || ''}`,
            shouldShow: (items) => items.some((p) => Boolean(p.area.carpetArea)),
            render: (p) =>
              p.area.carpetArea ? (
                <span className="tabular-nums">
                  {formatAreaUnit(p.area.carpetArea, p.area.carpetUnit)}
                </span>
              ) : (
                <span className="text-neutral-400">—</span>
              ),
          },
          {
            id: 'plotArea',
            label: 'Plot Area',
            compareValue: (p) => `${p.area.plotArea || ''} ${p.area.plotUnit || ''}`,
            shouldShow: (items) => items.some((p) => Boolean(p.area.plotArea)),
            render: (p) =>
              p.area.plotArea ? (
                <span className="tabular-nums">
                  {formatAreaUnit(p.area.plotArea, p.area.plotUnit)}
                </span>
              ) : (
                <span className="text-neutral-400">—</span>
              ),
          },
          {
            id: 'dimensions',
            label: 'Plot / Unit Dimensions',
            compareValue: (p) => p.configuration?.dimensions || '',
            shouldShow: (items) => items.some((p) => Boolean(p.configuration?.dimensions)),
            render: (p) =>
              p.configuration?.dimensions || <span className="text-neutral-400">—</span>,
          },
        ],
      },
      {
        title: 'Configuration & Specifications',
        rows: [
          {
            id: 'category',
            label: 'Category & Type',
            compareValue: (p) => `${p.category} · ${p.subcategory}`,
            render: (p) => (
              <span>
                {p.category} · {p.subcategory}
              </span>
            ),
          },
          {
            id: 'bhk',
            label: 'BHK / Configuration',
            compareValue: (p) => String(p.configuration?.bhk || ''),
            shouldShow: (items) => items.some((p) => Boolean(p.configuration?.bhk)),
            render: (p) =>
              p.configuration?.bhk ? (
                <span className="font-medium tabular-nums">{p.configuration.bhk} BHK</span>
              ) : (
                <span className="text-neutral-400">—</span>
              ),
          },
          {
            id: 'rooms',
            label: 'Bedrooms / Baths / Balconies',
            compareValue: (p) =>
              `${p.configuration?.bedrooms || 0}/${p.configuration?.bathrooms || 0}/${p.configuration?.balconies || 0}`,
            shouldShow: (items) =>
              items.some((p) =>
                Boolean(
                  p.configuration?.bedrooms ||
                    p.configuration?.bathrooms ||
                    p.configuration?.balconies
                )
              ),
            render: (p) => {
              const parts: string[] = [];
              if (p.configuration?.bedrooms) parts.push(`${p.configuration.bedrooms} Bed`);
              if (p.configuration?.bathrooms) parts.push(`${p.configuration.bathrooms} Bath`);
              if (p.configuration?.balconies) parts.push(`${p.configuration.balconies} Balc`);
              return parts.length > 0 ? (
                <span className="tabular-nums">{parts.join(' · ')}</span>
              ) : (
                <span className="text-neutral-400">—</span>
              );
            },
          },
          {
            id: 'furnishing',
            label: 'Furnishing Status',
            compareValue: (p) => p.configuration?.furnishingStatus || '',
            shouldShow: (items) => items.some((p) => Boolean(p.configuration?.furnishingStatus)),
            render: (p) =>
              p.configuration?.furnishingStatus || <span className="text-neutral-400">—</span>,
          },
          {
            id: 'facing',
            label: 'Facing Direction',
            compareValue: (p) => p.configuration?.facingDirection || '',
            shouldShow: (items) => items.some((p) => Boolean(p.configuration?.facingDirection)),
            render: (p) =>
              p.configuration?.facingDirection || <span className="text-neutral-400">—</span>,
          },
          {
            id: 'floor',
            label: 'Floor',
            compareValue: (p) =>
              `${p.configuration?.floorNumber ?? ''}/${p.configuration?.totalFloors ?? ''}`,
            shouldShow: (items) =>
              items.some(
                (p) =>
                  p.configuration?.floorNumber !== undefined ||
                  p.configuration?.totalFloors !== undefined
              ),
            render: (p) => {
              if (p.configuration?.floorNumber !== undefined && p.configuration?.totalFloors) {
                return (
                  <span className="tabular-nums">
                    Floor {p.configuration.floorNumber} of {p.configuration.totalFloors}
                  </span>
                );
              }
              if (p.configuration?.totalFloors) {
                return <span className="tabular-nums">{p.configuration.totalFloors} Total Floors</span>;
              }
              return <span className="text-neutral-400">—</span>;
            },
          },
          {
            id: 'parking',
            label: 'Parking',
            compareValue: (p) => p.configuration?.parking || '',
            shouldShow: (items) => items.some((p) => Boolean(p.configuration?.parking)),
            render: (p) => p.configuration?.parking || <span className="text-neutral-400">—</span>,
          },
          {
            id: 'age',
            label: 'Property Age',
            compareValue: (p) => p.configuration?.propertyAge || '',
            shouldShow: (items) => items.some((p) => Boolean(p.configuration?.propertyAge)),
            render: (p) =>
              p.configuration?.propertyAge || <span className="text-neutral-400">—</span>,
          },
          {
            id: 'commercial',
            label: 'Commercial Fit-out',
            compareValue: (p) =>
              `${p.configuration?.cabins || 0}/${p.configuration?.workstations || 0}/${p.configuration?.washrooms || 0}`,
            shouldShow: (items) =>
              items.some((p) =>
                Boolean(
                  p.configuration?.cabins ||
                    p.configuration?.workstations ||
                    p.configuration?.washrooms
                )
              ),
            render: (p) => {
              const parts: string[] = [];
              if (p.configuration?.cabins) parts.push(`${p.configuration.cabins} Cabins`);
              if (p.configuration?.workstations)
                parts.push(`${p.configuration.workstations} Seats`);
              if (p.configuration?.washrooms) parts.push(`${p.configuration.washrooms} Washrooms`);
              return parts.length > 0 ? (
                <span className="tabular-nums">{parts.join(' · ')}</span>
              ) : (
                <span className="text-neutral-400">—</span>
              );
            },
          },
          {
            id: 'waterRoad',
            label: 'Water & Road Access',
            compareValue: (p) =>
              `${p.configuration?.waterAvailability || ''}|${p.configuration?.roadAccess || ''}`,
            shouldShow: (items) =>
              items.some((p) =>
                Boolean(p.configuration?.waterAvailability || p.configuration?.roadAccess)
              ),
            render: (p) => {
              const parts = [
                p.configuration?.waterAvailability,
                p.configuration?.roadAccess,
              ].filter(Boolean);
              return parts.length > 0 ? (
                <span>{parts.join(' · ')}</span>
              ) : (
                <span className="text-neutral-400">—</span>
              );
            },
          },
        ],
      },
      {
        title: 'Representative & Verification',
        rows: [
          {
            id: 'poster',
            label: 'Listed By',
            compareValue: (p) => `${p.contact.posterType}|${p.contact.name}`,
            render: (p) => (
              <div>
                <p className="font-medium text-[#252B27]">{p.contact.name}</p>
                <p className="text-xs text-neutral-500">{p.contact.posterType}</p>
              </div>
            ),
          },
          {
            id: 'verified',
            label: 'Admin Verification',
            compareValue: (p) => (p.isVerified ? 'Verified' : 'Standard'),
            render: (p) =>
              p.isVerified ? (
                <span className="inline-flex items-center gap-1 text-emerald-800 font-medium text-xs">
                  <ShieldCheck className="w-4 h-4" />
                  Verified Listing
                </span>
              ) : (
                <span className="text-xs text-neutral-500">Admin Approved</span>
              ),
          },
        ],
      },
    ];

    if (allAmenities.length > 0) {
      rawSections.splice(4, 0, {
        title: 'Amenities Checklist',
        rows: allAmenities.map((amenity) => ({
          id: `amenity-${amenity}`,
          label: amenity,
          compareValue: (p) => ((p.amenities || []).includes(amenity) ? 'yes' : 'no'),
          render: (p) =>
            (p.amenities || []).includes(amenity) ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-800 font-medium text-xs">
                <Check className="w-4 h-4 text-emerald-700" />
                Included
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-neutral-400 text-xs">
                <Minus className="w-3.5 h-3.5" />
                Not listed
              </span>
            ),
        })),
      });
    }

    return rawSections
      .map((section) => ({
        ...section,
        rows: section.rows.filter(filterDiff),
      }))
      .filter((section) => section.rows.length > 0);
  }, [displayItems, differencesOnly, insights, allAmenities]);

  const filteredCatalog = useMemo(() => {
    const selectedIds = new Set(displayItems.map((p) => p._id));
    return catalog.filter((p) => {
      if (selectedIds.has(p._id)) return false;
      if (pickerPurpose !== 'all' && p.purpose !== pickerPurpose) return false;
      if (pickerQuery.trim()) {
        const q = pickerQuery.toLowerCase();
        const hay = `${p.title} ${p.location.city} ${p.location.locality} ${p.subcategory} ${p.propertyCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [catalog, displayItems, pickerQuery, pickerPurpose]);

  return (
    <div className="bg-[#F6F8F5] min-h-screen pb-20">
      <SeoHead
        title="Compare Properties Side by Side | Trimaan Real Estate And Developer"
        description="Compare Trimaan properties side-by-side by price, area, configuration, location, and amenities to make confident buying or renting decisions."
      />

      {/* Top Header */}
      <div className="bg-white border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Breadcrumbs items={[{ label: 'Compare Properties' }]} />

          <div className="mt-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A98643] uppercase tracking-wider">
                <Scale className="w-4 h-4" />
                <span>Property Comparison Workspace</span>
              </div>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#123B2A]">
                Side-by-Side Property Comparison
              </h1>
              <p className="mt-1 text-sm text-neutral-600">
                Evaluate up to {maxItems} listings across pricing, dimensions, specifications, and amenities.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {displayItems.length >= 2 && (
                <button
                  type="button"
                  onClick={() => setDifferencesOnly((v) => !v)}
                  aria-pressed={differencesOnly}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
                    differencesOnly
                      ? 'bg-[#123B2A] text-white border-[#123B2A]'
                      : 'bg-white text-[#252B27] border-neutral-300 hover:bg-[#F6F8F5]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{differencesOnly ? 'Showing Differences Only' : 'Highlight Differences'}</span>
                </button>
              )}

              {displayItems.length < maxItems && (
                <button
                  type="button"
                  onClick={() => void openPicker()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#123B2A] text-white rounded-lg hover:bg-[#0B261B] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-[#C6A15B]" />
                  <span>Add Property ({displayItems.length}/{maxItems})</span>
                </button>
              )}

              {displayItems.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleCopyShareLink()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-neutral-300 text-[#252B27] rounded-lg hover:bg-[#F6F8F5] transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-neutral-300 text-neutral-600 hover:text-red-700 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear All</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        {hydrating ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-10 text-center space-y-3">
            <div className="w-10 h-10 border-2 border-[#123B2A] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-[#123B2A]">Loading selected properties...</p>
          </div>
        ) : displayItems.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-10 sm:p-14 text-center max-w-2xl mx-auto">
            <div className="w-14 h-14 rounded-xl bg-[#F6F8F5] border border-neutral-200 flex items-center justify-center mx-auto text-[#123B2A]">
              <Scale className="w-7 h-7" />
            </div>
            <h2 className="mt-5 font-display text-xl font-bold text-[#252B27]">
              No Properties Selected Yet
            </h2>
            <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
              Click the <span className="font-semibold text-[#123B2A]">Compare</span> button on any
              property card across Buy, Rent, or Commercial listings, or choose listings directly below.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void openPicker()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#123B2A] text-white text-sm font-semibold rounded-lg hover:bg-[#0B261B] transition-colors"
              >
                <Plus className="w-4 h-4 text-[#C6A15B]" />
                <span>Pick Properties to Compare</span>
              </button>
              <Link
                to="/buy"
                className="px-4 py-2.5 border border-neutral-300 bg-white text-sm font-medium text-[#252B27] rounded-lg hover:bg-[#F6F8F5] transition-colors"
              >
                Browse Buy Listings
              </Link>
              <Link
                to="/rent"
                className="px-4 py-2.5 border border-neutral-300 bg-white text-sm font-medium text-[#252B27] rounded-lg hover:bg-[#F6F8F5] transition-colors"
              >
                Browse Rentals
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {displayItems.length === 1 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-amber-950">
                  Add at least <span className="font-semibold">1 more property</span> to view a full
                  side-by-side comparison.
                </p>
                <button
                  type="button"
                  onClick={() => void openPicker()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#123B2A] text-white text-xs font-semibold rounded-lg hover:bg-[#0B261B] shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 text-[#C6A15B]" />
                  <span>Add 2nd Property</span>
                </button>
              </div>
            )}

            {/* Side-by-Side Comparison Matrix */}
            <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[720px] text-left">
                  {/* Property Header Cards */}
                  <thead>
                    <tr className="border-b border-neutral-200 align-top">
                      <th className="w-52 sm:w-60 p-5 bg-[#F6F8F5] border-r border-neutral-200 sticky left-0 z-10 align-bottom">
                        <p className="font-display text-sm font-semibold text-[#123B2A]">
                          Comparing {displayItems.length}{' '}
                          {displayItems.length === 1 ? 'Property' : 'Properties'}
                        </p>
                        <p className="mt-1 text-xs font-normal text-neutral-500">
                          {differencesOnly
                            ? 'Showing rows that differ across your selected listings.'
                            : 'Complete specification breakdown across your shortlist.'}
                        </p>
                      </th>

                      {displayItems.map((property) => (
                        <th
                          key={property._id}
                          className="p-4 border-r border-neutral-200 last:border-r-0 min-w-[230px] w-[260px] font-normal align-top bg-white"
                        >
                          <div className="relative aspect-[16/10] rounded-lg overflow-hidden bg-[#F6F8F5] border border-neutral-200">
                            <Link to={`/property/${property.slug}`} className="block w-full h-full">
                              <img
                                src={getCoverImage(property.media?.images)}
                                alt={property.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover hover:scale-[1.02] transition-transform"
                              />
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(property._id)}
                              aria-label={`Remove ${property.title}`}
                              className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-white/95 border border-neutral-200 flex items-center justify-center text-neutral-600 hover:text-red-700 transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="mt-3 flex items-center flex-wrap gap-1.5 text-[11px] text-neutral-500">
                            <span className="font-mono font-semibold text-[#123B2A]">
                              {property.propertyCode}
                            </span>
                            <span>·</span>
                            <span>{formatPurposeLabel(property.purpose)}</span>
                            {property.isFeatured && (
                              <>
                                <span>·</span>
                                <span className="inline-flex items-center gap-0.5 text-[#A98643] font-semibold">
                                  <Star className="w-3 h-3 fill-[#C6A15B] text-[#C6A15B]" />
                                  Featured
                                </span>
                              </>
                            )}
                          </div>

                          <Link
                            to={`/property/${property.slug}`}
                            className="mt-1.5 block font-display text-sm font-semibold text-[#252B27] hover:text-[#123B2A] line-clamp-2 leading-snug"
                          >
                            {property.title}
                          </Link>

                          <p className="mt-1 flex items-center gap-1 text-xs text-neutral-500 truncate">
                            <MapPin className="w-3 h-3 text-[#C6A15B] shrink-0" />
                            <span className="truncate">
                              {property.location.locality}, {property.location.city}
                            </span>
                          </p>

                          <p className="mt-2 font-display text-lg font-bold text-[#123B2A] tabular-nums">
                            {formatINR(property.pricing.expectedPrice, property.purpose)}
                          </p>
                        </th>
                      ))}

                      {displayItems.length < maxItems && (
                        <th className="p-4 min-w-[200px] w-[220px] font-normal align-middle bg-[#F6F8F5]/50">
                          <button
                            type="button"
                            onClick={() => void openPicker()}
                            className="w-full h-44 border-2 border-dashed border-neutral-300 rounded-xl flex flex-col items-center justify-center gap-2 text-neutral-500 hover:border-[#123B2A] hover:text-[#123B2A] hover:bg-white transition-colors p-4"
                          >
                            <div className="w-10 h-10 rounded-lg bg-white border border-neutral-200 flex items-center justify-center">
                              <Plus className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-semibold">Add Property</span>
                            <span className="text-[11px] text-neutral-400">
                              Slot {displayItems.length + 1} of {maxItems}
                            </span>
                          </button>
                        </th>
                      )}
                    </tr>
                  </thead>

                  {/* Comparison Sections */}
                  <tbody>
                    {sections.length === 0 ? (
                      <tr>
                        <td
                          colSpan={displayItems.length + (displayItems.length < maxItems ? 2 : 1)}
                          className="p-10 text-center text-sm text-neutral-600"
                        >
                          All compared fields match across these properties.{' '}
                          <button
                            type="button"
                            onClick={() => setDifferencesOnly(false)}
                            className="text-[#123B2A] font-semibold underline ml-1"
                          >
                            Show all rows
                          </button>
                        </td>
                      </tr>
                    ) : (
                      sections.map((section) => (
                        <React.Fragment key={section.title}>
                          <tr className="bg-[#123B2A]/5 border-y border-neutral-200">
                            <td
                              colSpan={
                                displayItems.length + (displayItems.length < maxItems ? 2 : 1)
                              }
                              className="px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#123B2A]"
                            >
                              {section.title}
                            </td>
                          </tr>

                          {section.rows.map((row) => (
                            <tr
                              key={row.id}
                              className="border-b border-neutral-100 hover:bg-[#F6F8F5]/60 transition-colors"
                            >
                              <th className="px-5 py-3.5 text-xs font-medium text-neutral-600 bg-[#F6F8F5] border-r border-neutral-200 sticky left-0 z-10 align-top">
                                {row.label}
                              </th>
                              {displayItems.map((property) => (
                                <td
                                  key={`${row.id}-${property._id}`}
                                  className="px-4 py-3.5 text-sm text-[#252B27] border-r border-neutral-100 last:border-r-0 align-top"
                                >
                                  {row.render(property)}
                                </td>
                              ))}
                              {displayItems.length < maxItems && (
                                <td className="px-4 py-3.5 bg-[#F6F8F5]/30" />
                              )}
                            </tr>
                          ))}
                        </React.Fragment>
                      ))
                    )}

                    {/* Action Row */}
                    <tr className="bg-[#F6F8F5] border-t border-neutral-200">
                      <th className="px-5 py-4 text-xs font-semibold text-[#123B2A] bg-[#F6F8F5] border-r border-neutral-200 sticky left-0 z-10">
                        Next Step
                      </th>
                      {displayItems.map((property) => (
                        <td
                          key={`cta-${property._id}`}
                          className="px-4 py-4 border-r border-neutral-200 last:border-r-0"
                        >
                          <div className="flex flex-col gap-2">
                            <Link
                              to={`/property/${property.slug}`}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#123B2A] text-white text-xs font-semibold rounded-lg hover:bg-[#0B261B] transition-colors"
                            >
                              <span>View Full Details</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                            {property.contact.showContactNumber !== false &&
                              property.contact.whatsapp && (
                                <a
                                  href={buildWhatsAppLink(
                                    property.contact.whatsapp,
                                    property.title,
                                    property.propertyCode
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-emerald-700/30 text-emerald-800 text-xs font-semibold rounded-lg hover:bg-emerald-50 transition-colors"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  <span>WhatsApp</span>
                                </a>
                              )}
                          </div>
                        </td>
                      ))}
                      {displayItems.length < maxItems && <td className="px-4 py-4" />}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Property Picker Modal */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add property to compare"
        >
          <div className="bg-white rounded-xl border border-neutral-200 max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#123B2A]">
                  Select Property to Compare
                </h2>
                <p className="text-xs text-neutral-500">
                  Choose an approved listing ({displayItems.length}/{maxItems} selected)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close property selector"
                className="p-2 rounded-lg border border-neutral-200 text-neutral-600 hover:bg-[#F6F8F5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-neutral-200 bg-[#F6F8F5] flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder="Search by title, city, locality, or code..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#123B2A]"
                />
              </div>
              <select
                value={pickerPurpose}
                onChange={(e) => setPickerPurpose(e.target.value as 'all' | 'sell' | 'rent')}
                className="px-3 py-2 text-sm bg-white border border-neutral-300 rounded-lg"
              >
                <option value="all">All Purposes</option>
                <option value="sell">For Sale</option>
                <option value="rent">For Rent</option>
              </select>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {catalogLoading ? (
                <div className="py-12 text-center text-sm text-neutral-500">
                  Loading approved listings...
                </div>
              ) : filteredCatalog.length === 0 ? (
                <div className="py-12 text-center text-sm text-neutral-500">
                  No matching properties available to add.
                </div>
              ) : (
                filteredCatalog.map((item) => (
                  <div
                    key={item._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 border border-neutral-200 rounded-xl hover:border-[#123B2A]/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-16 h-12 rounded-lg overflow-hidden bg-[#F6F8F5] shrink-0 flex items-center justify-center">
                        {item.media?.images?.length ? (
                          <img
                            src={getCoverImage(item.media.images)}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Home className="w-5 h-5 text-neutral-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                          <span className="font-mono font-semibold text-[#123B2A]">
                            {item.propertyCode}
                          </span>
                          <span>·</span>
                          <span>{formatPurposeLabel(item.purpose)}</span>
                          <span>·</span>
                          <span>{item.subcategory}</span>
                        </div>
                        <p className="font-display text-sm font-semibold text-[#252B27] truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-neutral-500 truncate">
                          {item.location.locality}, {item.location.city} ·{' '}
                          {formatAreaUnit(item.area.totalSize, item.area.sizeUnit)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="font-display text-sm font-bold text-[#123B2A] tabular-nums">
                        {formatINR(item.pricing.expectedPrice, item.purpose)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAddItem(item)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#123B2A] text-white text-xs font-semibold rounded-lg hover:bg-[#0B261B] transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#C6A15B]" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
