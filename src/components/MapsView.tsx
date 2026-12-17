import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMapsLibrary,
  useAdvancedMarkerRef,
  useApiIsLoaded,
} from '@vis.gl/react-google-maps';
import { MapPin, ExternalLink, Search } from 'lucide-react';
import type { Property } from '../types';
import { formatINR } from '../lib/format';

export const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

function PropertyPin({
  property,
  isSelected,
  onSelect,
}: {
  property: Property;
  isSelected: boolean;
  onSelect: (p: Property | null) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: property.location.lat, lng: property.location.lng }}
        onClick={() => onSelect(property)}
        title={property.title}
      >
        <Pin
          background={isSelected ? '#C6A15B' : '#123B2A'}
          borderColor="#FFFFFF"
          glyphColor="#FFFFFF"
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} onCloseClick={() => onSelect(null)} maxWidth={260}>
          <div className="p-1 text-[#252B27]">
            <p className="text-xs font-semibold text-[#123B2A] line-clamp-2">{property.title}</p>
            <p className="mt-1 text-xs font-semibold tabular-nums">
              {formatINR(property.pricing.expectedPrice, property.purpose)}
            </p>
            <p className="text-[11px] text-neutral-600 mt-0.5">
              {property.location.locality}, {property.location.city}
            </p>
            <a
              href={`/property/${property.slug}`}
              className="mt-2 inline-block text-[11px] font-semibold text-[#123B2A] underline"
            >
              View Property
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function PropertyMapInteractive({
  properties,
  mapCenter,
  zoom,
  heightClass,
}: {
  properties: Property[];
  mapCenter: { lat: number; lng: number };
  zoom: number;
  heightClass: string;
}) {
  const [selected, setSelected] = useState<Property | null>(null);
  const apiLoaded = useApiIsLoaded();

  return (
    <div className={`${heightClass} w-full rounded-xl overflow-hidden border border-neutral-200 relative`}>
      {!apiLoaded && (
        <div className="absolute inset-0 bg-[#F6F8F5] flex items-center justify-center text-xs text-neutral-500 z-10">
          Loading Google Map...
        </div>
      )}
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={mapCenter}
        defaultZoom={zoom}
        gestureHandling="greedy"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{ width: '100%', height: '100%' }}
      >
        {properties.map((p) => (
          <PropertyPin
            key={p._id}
            property={p}
            isSelected={selected?._id === p._id}
            onSelect={setSelected}
          />
        ))}
      </GoogleMap>
    </div>
  );
}

export function PropertyMap({
  properties,
  center,
  zoom = 12,
  heightClass = 'h-80',
}: {
  properties: Property[];
  center?: { lat: number; lng: number };
  zoom?: number;
  heightClass?: string;
}) {
  const mapCenter =
    center ||
    (properties[0]
      ? { lat: properties[0].location.lat, lng: properties[0].location.lng }
      : { lat: 30.7046, lng: 76.7179 });

  if (!MAPS_API_KEY) {
    const primary = properties[0];
    const mapsHref = `https://www.google.com/maps/search/?api=1&query=${mapCenter.lat},${mapCenter.lng}`;
    return (
      <div
        className={`${heightClass} w-full rounded-xl border border-neutral-200 bg-[#F6F8F5] flex flex-col items-center justify-center p-6 text-center`}
      >
        <MapPin className="w-8 h-8 text-[#123B2A] mb-2" />
        <p className="font-display text-sm font-semibold text-[#123B2A]">
          {primary ? `${primary.location.locality}, ${primary.location.city}` : 'Chandigarh Tricity Map'}
        </p>
        <p className="text-xs text-neutral-600 mt-1 tabular-nums">
          Coordinates: {mapCenter.lat.toFixed(4)}° N, {mapCenter.lng.toFixed(4)}° E
        </p>
        <p className="text-xs text-neutral-500 mt-2 max-w-md">
          Configure <code className="font-mono text-[11px]">VITE_GOOGLE_MAPS_API_KEY</code> in environment settings to render live interactive Google Maps tiles here.
        </p>
        <a
          href={mapsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#123B2A] text-white rounded-lg hover:bg-[#0B261B] transition-colors"
        >
          Open Location on Google Maps
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <PropertyMapInteractive
      properties={properties}
      mapCenter={mapCenter}
      zoom={zoom}
      heightClass={heightClass}
    />
  );
}

interface PlacePredictionLike {
  text: { text: string };
  toPlace: () => {
    fetchFields: (opts: { fields: string[] }) => Promise<unknown>;
    location?: { lat: () => number; lng: () => number } | null;
    formattedAddress?: string | null;
  };
}

interface AutocompleteSuggestionLike {
  placePrediction?: PlacePredictionLike | null;
}

// Places Autocomplete Hook using modern AutocompleteSuggestion + AutocompleteSessionToken
function PlaceSearchInput({
  onPlacePicked,
}: {
  onPlacePicked: (coords: { lat: number; lng: number; address?: string }) => void;
}) {
  const placesLib = useMapsLibrary('places');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestionLike[]>([]);
  const sessionTokenRef = useRef<unknown>(null);

  useEffect(() => {
    if (!placesLib || query.trim().length < 3) {
      setSuggestions([]);
      return;
    }

    const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib as unknown as {
      AutocompleteSessionToken: new () => unknown;
      AutocompleteSuggestion: {
        fetchAutocompleteSuggestions: (req: {
          input: string;
          includedRegionCodes?: string[];
          sessionToken?: unknown;
        }) => Promise<{ suggestions?: AutocompleteSuggestionLike[] }>;
      };
    };

    if (!sessionTokenRef.current) {
      sessionTokenRef.current = new AutocompleteSessionToken();
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: query,
          includedRegionCodes: ['in'],
          sessionToken: sessionTokenRef.current,
        });
        if (!cancelled) {
          setSuggestions(res.suggestions || []);
        }
      } catch (err: any) {
        const msg = String(err?.message || err);
        if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('Quota')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [placesLib, query]);

  const handleSelect = useCallback(
    async (suggestion: AutocompleteSuggestionLike) => {
      if (!suggestion.placePrediction) return;
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({ fields: ['location', 'formattedAddress'] });
        if (place.location) {
          onPlacePicked({
            lat: place.location.lat(),
            lng: place.location.lng(),
            address: place.formattedAddress || undefined,
          });
        }
        setQuery(suggestion.placePrediction.text.text);
        setSuggestions([]);
        sessionTokenRef.current = null;
      } catch {
        // ignore selection failure
      }
    },
    [onPlacePicked]
  );

  return (
    <div className="relative mb-3">
      <div className="relative">
        <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search street, sector, or landmark in India..."
          className="w-full pl-9 pr-4 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#123B2A]"
        />
      </div>
      {suggestions.length > 0 && (
        <ul className="absolute z-20 left-0 right-0 mt-1 bg-white border border-neutral-200 rounded-lg shadow-lg max-h-52 overflow-y-auto">
          {suggestions.map((s, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => void handleSelect(s)}
                className="w-full text-left px-3 py-2 text-xs hover:bg-[#F6F8F5] text-[#252B27] border-b border-neutral-100 last:border-0"
              >
                {s.placePrediction?.text.text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function LocationPickerMap({
  lat,
  lng,
  onChange,
}: {
  lat: number;
  lng: number;
  onChange: (coords: { lat: number; lng: number; address?: string }) => void;
}) {
  if (!MAPS_API_KEY) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-[#F6F8F5] p-4 text-xs text-neutral-600">
        <div className="flex items-center gap-2 font-medium text-[#123B2A]">
          <MapPin className="w-4 h-4" />
          <span>Coordinates Pin ({lat.toFixed(4)}, {lng.toFixed(4)})</span>
        </div>
        <p className="mt-1">
          Interactive map picker requires <code className="font-mono">VITE_GOOGLE_MAPS_API_KEY</code>. You can still enter exact latitude and longitude below.
        </p>
      </div>
    );
  }

  return (
    <div>
      <PlaceSearchInput onPlacePicked={onChange} />
      <div className="h-64 w-full rounded-xl overflow-hidden border border-neutral-200">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          center={{ lat, lng }}
          defaultZoom={13}
          gestureHandling="greedy"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          onClick={(ev) => {
            if (ev.detail.latLng) {
              onChange({ lat: ev.detail.latLng.lat, lng: ev.detail.latLng.lng });
            }
          }}
          style={{ width: '100%', height: '100%' }}
        >
          <AdvancedMarker position={{ lat, lng }} title="Selected Property Pin">
            <Pin background="#123B2A" borderColor="#FFFFFF" glyphColor="#C6A15B" />
          </AdvancedMarker>
        </GoogleMap>
      </div>
      <p className="text-xs text-neutral-500 mt-1.5">
        Click anywhere on the map or search an address above to set exact property coordinates.
      </p>
    </div>
  );
}
