import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Upload,
  Trash2,
  Star,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Home,
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SeoHead } from '../components/SeoHead';
import { LocationPickerMap } from '../components/MapsView';
import { formatINR, formatAreaUnit } from '../lib/format';
import type { PropertyImage } from '../types';

const CATEGORY_MAP: Record<string, string[]> = {
  Residential: [
    'Apartment',
    'Flat',
    'Independent House',
    'Villa',
    'Kothi',
    'Builder Floor',
    'Studio Apartment',
    'Residential Plot',
    'Farmhouse',
  ],
  Commercial: [
    'Office Space',
    'Shop',
    'Showroom',
    'Commercial Land',
    'Warehouse',
    'Industrial Property',
    'Co-working Space',
  ],
  Agricultural: ['Agricultural Land', 'Farm Land', 'Orchard', 'Plantation Land'],
  Other: ['PG', 'Hostel', 'Paying Guest Accommodation'],
};

const AMENITIES_LIST = [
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

const NEARBY_LIST = [
  'School',
  'Hospital',
  'Market',
  'Shopping Mall',
  'Railway Station',
  'Airport',
  'Bus Stand',
  'Highway',
  'Metro Station',
  'Temple',
  'Park',
];

const STEPS = [
  'Basic Details',
  'Location',
  'Area',
  'Configuration',
  'Amenities & Nearby',
  'Pricing',
  'Images & Media',
  'Contact Details',
  'Preview & Submit',
];

export function PostPropertyPage() {
  const { id: editId } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const [submittedProp, setSubmittedProp] = useState<{ propertyCode: string; title: string } | null>(
    null
  );

  // Step 1
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [purpose, setPurpose] = useState<'sell' | 'rent' | 'lease'>('sell');
  const [category, setCategory] = useState<'Residential' | 'Commercial' | 'Agricultural' | 'Other'>(
    'Residential'
  );
  const [subcategory, setSubcategory] = useState('Apartment');
  const [propertyType, setPropertyType] = useState('3 BHK Apartment');
  const [status, setStatus] = useState<'ready_to_move' | 'under_construction'>('ready_to_move');
  const [transactionType, setTransactionType] = useState<'new' | 'resale'>('new');

  // Step 2
  const [country, setCountry] = useState('India');
  const [stateName, setStateName] = useState('Punjab');
  const [city, setCity] = useState('Mohali');
  const [locality, setLocality] = useState('');
  const [sector, setSector] = useState('');
  const [pincode, setPincode] = useState('');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [lat, setLat] = useState(30.7046);
  const [lng, setLng] = useState(76.7179);

  // Step 3
  const [totalSize, setTotalSize] = useState<string>('1500');
  const [sizeUnit, setSizeUnit] = useState<'Square Feet' | 'Square Yard' | 'Square Meter' | 'Acre'>(
    'Square Feet'
  );
  const [builtUpArea, setBuiltUpArea] = useState('');
  const [builtUpUnit, setBuiltUpUnit] = useState('Square Feet');
  const [carpetArea, setCarpetArea] = useState('');
  const [carpetUnit, setCarpetUnit] = useState('Square Feet');
  const [plotArea, setPlotArea] = useState('');
  const [plotUnit, setPlotUnit] = useState('Square Yard');

  // Step 4
  const [bhk, setBhk] = useState('3');
  const [bedrooms, setBedrooms] = useState('3');
  const [bathrooms, setBathrooms] = useState('2');
  const [balconies, setBalconies] = useState('2');
  const [kitchen, setKitchen] = useState('1');
  const [livingRoom, setLivingRoom] = useState('1');
  const [floorNumber, setFloorNumber] = useState('2');
  const [totalFloors, setTotalFloors] = useState('6');
  const [parking, setParking] = useState('1 Covered Car Parking');
  const [furnishingStatus, setFurnishingStatus] = useState<
    'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished'
  >('Semi-Furnished');
  const [propertyAge, setPropertyAge] = useState('New Construction');
  const [facingDirection, setFacingDirection] = useState('North-East');
  const [possessionDate, setPossessionDate] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [waterAvailability, setWaterAvailability] = useState('24x7 Municipal + Borewell');
  const [roadAccess, setRoadAccess] = useState('40 ft Paved Road');
  const [cabins, setCabins] = useState('');
  const [workstations, setWorkstations] = useState('');
  const [washrooms, setWashrooms] = useState('');

  // Step 5
  const [amenities, setAmenities] = useState<string[]>(['Security', 'Power Backup', 'Parking']);
  const [nearbyLocations, setNearbyLocations] = useState<string[]>(['School', 'Hospital', 'Market']);

  // Step 6
  const [expectedPrice, setExpectedPrice] = useState('');
  const [pricePerSqFt, setPricePerSqFt] = useState('');
  const [negotiable, setNegotiable] = useState(true);
  const [maintenanceCharges, setMaintenanceCharges] = useState('');
  const [bookingAmount, setBookingAmount] = useState('');
  const [securityDeposit, setSecurityDeposit] = useState('');

  // Step 7
  const [images, setImages] = useState<PropertyImage[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [floorPlanUrl, setFloorPlanUrl] = useState('');
  const [brochureUrl, setBrochureUrl] = useState('');

  // Step 8
  const [contactName, setContactName] = useState(user?.name || '');
  const [contactMobile, setContactMobile] = useState(user?.phone || '');
  const [contactWhatsapp, setContactWhatsapp] = useState(user?.whatsapp || user?.phone || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [posterType, setPosterType] = useState<'Owner' | 'Agent' | 'Builder'>(
    user?.role === 'agent' ? 'Agent' : user?.role === 'builder' ? 'Builder' : 'Owner'
  );
  const [showContactNumber, setShowContactNumber] = useState(true);

  useEffect(() => {
    if (user && !editId) {
      setContactName((v) => v || user.name);
      setContactMobile((v) => v || user.phone);
      setContactWhatsapp((v) => v || user.whatsapp || user.phone);
      setContactEmail((v) => v || user.email);
    }
  }, [user, editId]);

  useEffect(() => {
    if (!editId) return;
    async function loadExisting() {
      try {
        const res = await api.get(`/properties/${editId}`);
        const p = res.data.property;
        setTitle(p.title);
        setDescription(p.description);
        setPurpose(p.purpose);
        setCategory(p.category);
        setSubcategory(p.subcategory);
        setPropertyType(p.propertyType);
        setStatus(p.status);
        setTransactionType(p.transactionType);
        setCountry(p.location.country);
        setStateName(p.location.state);
        setCity(p.location.city);
        setLocality(p.location.locality);
        setSector(p.location.sector || '');
        setPincode(p.location.pincode || '');
        setAddress(p.location.address);
        setLandmark(p.location.landmark || '');
        setLat(p.location.lat);
        setLng(p.location.lng);
        setTotalSize(String(p.area.totalSize));
        setSizeUnit(p.area.sizeUnit);
        setBuiltUpArea(p.area.builtUpArea ? String(p.area.builtUpArea) : '');
        setCarpetArea(p.area.carpetArea ? String(p.area.carpetArea) : '');
        setPlotArea(p.area.plotArea ? String(p.area.plotArea) : '');
        setBhk(p.configuration?.bhk ? String(p.configuration.bhk) : '');
        setBedrooms(p.configuration?.bedrooms ? String(p.configuration.bedrooms) : '');
        setBathrooms(p.configuration?.bathrooms ? String(p.configuration.bathrooms) : '');
        setBalconies(p.configuration?.balconies ? String(p.configuration.balconies) : '');
        setFloorNumber(p.configuration?.floorNumber !== undefined ? String(p.configuration.floorNumber) : '');
        setTotalFloors(p.configuration?.totalFloors !== undefined ? String(p.configuration.totalFloors) : '');
        setParking(p.configuration?.parking || '');
        setFurnishingStatus(p.configuration?.furnishingStatus || 'Semi-Furnished');
        setFacingDirection(p.configuration?.facingDirection || 'North-East');
        setDimensions(p.configuration?.dimensions || '');
        setWaterAvailability(p.configuration?.waterAvailability || '');
        setRoadAccess(p.configuration?.roadAccess || '');
        setAmenities(p.amenities || []);
        setNearbyLocations(p.nearbyLocations || []);
        setExpectedPrice(String(p.pricing.expectedPrice));
        setPricePerSqFt(p.pricing.pricePerSqFt ? String(p.pricing.pricePerSqFt) : '');
        setNegotiable(p.pricing.negotiable);
        setMaintenanceCharges(p.pricing.maintenanceCharges ? String(p.pricing.maintenanceCharges) : '');
        setBookingAmount(p.pricing.bookingAmount ? String(p.pricing.bookingAmount) : '');
        setSecurityDeposit(p.pricing.securityDeposit ? String(p.pricing.securityDeposit) : '');
        setImages(p.media?.images || []);
        setVideoUrl(p.media?.videoUrl || '');
        setFloorPlanUrl(p.media?.floorPlanUrl || '');
        setBrochureUrl(p.media?.brochureUrl || '');
        setContactName(p.contact.name);
        setContactMobile(p.contact.mobile);
        setContactWhatsapp(p.contact.whatsapp || '');
        setContactEmail(p.contact.email);
        setPosterType(p.contact.posterType);
        setShowContactNumber(p.contact.showContactNumber);
      } catch {
        showToast('Unable to load property for editing.', 'error');
      }
    }
    void loadExisting();
  }, [editId, showToast]);

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <SeoHead
          title="Post Property | Trimaan Real Estate"
          description="Submit residential, commercial, plot, or agricultural property listings on Trimaan."
          noIndex
        />
        <Home className="w-10 h-10 text-[#123B2A] mx-auto mb-3" />
        <h1 className="font-display text-2xl font-bold text-[#123B2A]">
          Sign in to Post Your Property
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Create a free account or sign in as an owner, agent, or builder to submit listings for admin verification.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            to="/login"
            state={{ from: '/post-property' }}
            className="px-5 py-2.5 bg-[#123B2A] text-white text-sm font-medium rounded-lg"
          >
            Login to Continue
          </Link>
          <Link
            to="/register"
            className="px-5 py-2.5 border border-[#123B2A] text-[#123B2A] text-sm font-medium rounded-lg"
          >
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  const isPlotCategory = subcategory === 'Residential Plot' || subcategory === 'Commercial Land';
  const isAgriCategory = category === 'Agricultural';
  const isCommercialCategory = category === 'Commercial' && !isPlotCategory;

  const processImageFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setUploadError(null);

    if (images.length + files.length > 15) {
      const msg = 'Maximum 15 property images allowed.';
      setUploadError(msg);
      showToast(msg, 'error');
      return;
    }

    const validTypes = new Set([
      'image/png',
      'image/x-png',
      'image/jpeg',
      'image/jpg',
      'image/pjpeg',
      'image/webp',
      'image/gif',
      'image/avif',
    ]);
    const validExt = /\.(png|jpe?g|webp|gif|avif)$/i;

    for (const f of files) {
      const typeOk = validTypes.has(f.type.toLowerCase()) || (!f.type && validExt.test(f.name)) || validExt.test(f.name);
      if (!typeOk) {
        const msg = `Invalid image type (${f.name}). Allowed: PNG, JPG, JPEG, WebP, GIF, AVIF.`;
        setUploadError(msg);
        showToast(msg, 'error');
        return;
      }
      if (f.size > 15 * 1024 * 1024) {
        const msg = `${f.name} exceeds 15MB size limit.`;
        setUploadError(msg);
        showToast(msg, 'error');
        return;
      }
    }

    setUploading(true);
    try {
      const formData = new FormData();
      files.forEach((f) => formData.append('files', f));
      const res = await api.post('/upload', formData);
      const uploadedFiles = res.data.files || [];
      if (uploadedFiles.length === 0) {
        throw new Error('Server did not return uploaded image URLs.');
      }
      setImages((prev) => {
        const next = [...prev];
        uploadedFiles.forEach((u: any, idx: number) => {
          next.push({
            url: u.url,
            caption: u.originalName,
            isCover: prev.length === 0 && idx === 0,
            order: next.length,
          });
        });
        return next;
      });
      showToast(`${uploadedFiles.length} image(s) uploaded.`, 'success');
    } catch (err: any) {
      const msg =
        err?.response?.status === 401
          ? 'Your login session expired. Please log in again and retry.'
          : err?.response?.data?.error || err?.message || 'Image upload failed.';
      setUploadError(msg);
      showToast(msg, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    const files = fileList ? Array.from(fileList) : [];
    e.target.value = '';
    await processImageFiles(files);
  };

  const handleDropImages = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (uploading) return;
    const files = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
    await processImageFiles(files);
  };

  const handleSingleAssetUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('files', file);
      const res = await api.post('/upload', formData);
      const url = res.data.files?.[0]?.url;
      if (url) {
        setter(url);
        showToast('File uploaded.', 'success');
      }
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'File upload failed.';
      setUploadError(msg);
      showToast(msg, 'error');
    } finally {
      setUploading(false);
    }
  };

  const moveImage = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const temp = copy[index];
    copy[index] = copy[target];
    copy[target] = temp;
    setImages(copy.map((img, i) => ({ ...img, order: i })));
  };

  const setCoverImage = (index: number) => {
    setImages((prev) => prev.map((img, i) => ({ ...img, isCover: i === index })));
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      const filtered = prev.filter((_, i) => i !== index);
      if (filtered.length > 0 && !filtered.some((i) => i.isCover)) {
        filtered[0].isCover = true;
      }
      return filtered.map((img, i) => ({ ...img, order: i }));
    });
  };

  const validateStep = (currentStep: number): boolean => {
    if (currentStep === 0 && (!title.trim() || !description.trim())) {
      showToast('Please enter both Property Title and Description.', 'error');
      return false;
    }
    if (currentStep === 1 && (!city.trim() || !locality.trim() || !address.trim())) {
      showToast('Please enter City, Locality, and Full Address.', 'error');
      return false;
    }
    if (currentStep === 2 && (!totalSize || Number(totalSize) <= 0)) {
      showToast('Please provide a valid Total Property Size.', 'error');
      return false;
    }
    if (currentStep === 5 && (!expectedPrice || Number(expectedPrice) <= 0)) {
      showToast('Please enter Expected Price.', 'error');
      return false;
    }
    if (currentStep === 7 && (!contactName.trim() || !contactMobile.trim() || !contactEmail.trim())) {
      showToast('Please provide contact person name, mobile, and email.', 'error');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(STEPS.length - 1, s + 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmitFinal = async () => {
    setSubmitting(true);
    try {
      const payload = {
        title,
        description,
        purpose,
        category,
        subcategory,
        propertyType,
        status,
        transactionType,
        location: {
          country,
          state: stateName,
          city,
          locality,
          sector,
          pincode,
          address,
          landmark,
          lat: Number(lat),
          lng: Number(lng),
        },
        area: {
          totalSize: Number(totalSize),
          sizeUnit,
          builtUpArea: builtUpArea ? Number(builtUpArea) : undefined,
          builtUpUnit,
          carpetArea: carpetArea ? Number(carpetArea) : undefined,
          carpetUnit,
          plotArea: plotArea ? Number(plotArea) : undefined,
          plotUnit,
        },
        configuration: {
          bhk: !isPlotCategory && !isAgriCategory && !isCommercialCategory && bhk ? Number(bhk) : undefined,
          bedrooms: !isPlotCategory && !isAgriCategory && !isCommercialCategory && bedrooms ? Number(bedrooms) : undefined,
          bathrooms: !isPlotCategory && !isAgriCategory && !isCommercialCategory && bathrooms ? Number(bathrooms) : undefined,
          balconies: !isPlotCategory && !isAgriCategory && !isCommercialCategory && balconies ? Number(balconies) : undefined,
          kitchen: kitchen ? Number(kitchen) : undefined,
          livingRoom: livingRoom ? Number(livingRoom) : undefined,
          floorNumber: floorNumber ? Number(floorNumber) : undefined,
          totalFloors: totalFloors ? Number(totalFloors) : undefined,
          parking,
          furnishingStatus: !isPlotCategory && !isAgriCategory ? furnishingStatus : undefined,
          propertyAge,
          facingDirection,
          possessionDate,
          dimensions,
          waterAvailability: isAgriCategory ? waterAvailability : undefined,
          roadAccess: isAgriCategory || isPlotCategory ? roadAccess : undefined,
          cabins: isCommercialCategory && cabins ? Number(cabins) : undefined,
          workstations: isCommercialCategory && workstations ? Number(workstations) : undefined,
          washrooms: isCommercialCategory && washrooms ? Number(washrooms) : undefined,
        },
        amenities,
        nearbyLocations,
        pricing: {
          expectedPrice: Number(expectedPrice),
          pricePerSqFt: pricePerSqFt
            ? Number(pricePerSqFt)
            : Math.round(Number(expectedPrice) / Math.max(1, Number(totalSize))),
          negotiable,
          maintenanceCharges: maintenanceCharges ? Number(maintenanceCharges) : undefined,
          bookingAmount: bookingAmount ? Number(bookingAmount) : undefined,
          securityDeposit: securityDeposit ? Number(securityDeposit) : undefined,
        },
        media: {
          images,
          videoUrl,
          floorPlanUrl,
          brochureUrl,
        },
        contact: {
          name: contactName,
          mobile: contactMobile,
          whatsapp: contactWhatsapp,
          email: contactEmail,
          posterType,
          showContactNumber,
        },
      };

      const res = editId
        ? await api.put(`/properties/${editId}`, payload)
        : await api.post('/properties', payload);

      setSubmittedProp({
        propertyCode: res.data.property.propertyCode,
        title: res.data.property.title,
      });
      showToast(res.data.message || 'Property submitted for admin review.', 'success');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Failed to submit property.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedProp) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
          <CheckCircle2 className="w-12 h-12 text-[#123B2A] mx-auto" />
          <h1 className="mt-4 font-display text-2xl font-bold text-[#123B2A]">
            Property Submitted for Review
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Your listing <strong className="font-mono text-[#123B2A]">{submittedProp.propertyCode}</strong> ({submittedProp.title}) has been saved with <strong>PENDING</strong> status. It will appear publicly once approved by an administrator.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() =>
                navigate(['agent', 'builder'].includes(user.role) ? '/dashboard/partner' : '/dashboard/seller')
              }
              className="px-5 py-2.5 bg-[#123B2A] text-white text-sm font-medium rounded-lg"
            >
              Track Listing Status
            </button>
            <button
              type="button"
              onClick={() => {
                setSubmittedProp(null);
                setStep(0);
                setTitle('');
                setDescription('');
              }}
              className="px-5 py-2.5 border border-neutral-300 text-sm font-medium rounded-lg"
            >
              Post Another Property
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F6F8F5] min-h-screen py-10">
      <SeoHead
        title={editId ? 'Edit Property | Trimaan Real Estate' : 'Post Property | Trimaan Real Estate'}
        description="Submit your residential, commercial, plot, or agricultural property listing on Trimaan Real Estate And Developer."
        noIndex
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#123B2A]">
            {editId ? 'Edit Property Listing' : 'Post Your Property'}
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Complete all 9 steps. Submitted properties enter admin verification before publishing.
          </p>
        </div>

        {/* Step Indicator */}
        <div className="bg-white border border-neutral-200 rounded-xl p-4 mb-6 overflow-x-auto">
          <div className="flex items-center gap-2 min-w-[700px]">
            {STEPS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => idx <= step && setStep(idx)}
                className={`flex-1 text-left px-3 py-2 rounded-lg text-xs transition-colors ${
                  idx === step
                    ? 'bg-[#123B2A] text-white font-semibold'
                    : idx < step
                      ? 'bg-[#F6F8F5] text-[#123B2A] font-medium'
                      : 'text-neutral-400 cursor-default'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="tabular-nums">{idx + 1}.</span>
                  <span className="truncate">{label}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-white border border-neutral-200 rounded-xl p-6 sm:p-8">
          {step === 0 && (
            <div className="space-y-5">
              <h2 className="font-display text-xl font-semibold text-[#123B2A]">
                Step 1: Basic Property Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Listing Purpose</label>
                  <select
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value as any)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white"
                  >
                    <option value="sell">Sell</option>
                    <option value="rent">Rent</option>
                    <option value="lease">Lease</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Property Category</label>
                  <select
                    value={category}
                    onChange={(e) => {
                      const nextCat = e.target.value as any;
                      setCategory(nextCat);
                      const firstSub = CATEGORY_MAP[nextCat]?.[0] || '';
                      setSubcategory(firstSub);
                      setPropertyType(firstSub);
                    }}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white"
                  >
                    {Object.keys(CATEGORY_MAP).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Subcategory</label>
                  <select
                    value={subcategory}
                    onChange={(e) => {
                      setSubcategory(e.target.value);
                      setPropertyType(e.target.value);
                    }}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white"
                  >
                    {(CATEGORY_MAP[category] || []).map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Property Type Label</label>
                  <input
                    type="text"
                    value={propertyType}
                    onChange={(e) => setPropertyType(e.target.value)}
                    placeholder="e.g., 3 BHK Flat, Corner Plot"
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Property Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white"
                  >
                    <option value="ready_to_move">Ready to Move</option>
                    <option value="under_construction">Under Construction</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Transaction Type</label>
                  <select
                    value={transactionType}
                    onChange={(e) => setTransactionType(e.target.value as any)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white"
                  >
                    <option value="new">New Property</option>
                    <option value="resale">Resale</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Property Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., 3 BHK Park-Facing Apartment in Aerocity, Mohali"
                  className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">
                  Property Description *
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe layout, daylight orientation, frontage, finishes, and neighborhood highlights..."
                  className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <h2 className="font-display text-xl font-semibold text-[#123B2A]">
                Step 2: Property Location
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Country</label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">State *</label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">City *</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Mohali, Chandigarh, Zirakpur..."
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Locality *</label>
                  <input
                    type="text"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder="e.g., Aerocity, VIP Road"
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Sector</label>
                  <input
                    type="text"
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    placeholder="e.g., Sector 68"
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Pincode</label>
                  <input
                    type="text"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="160062"
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Full Address *</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House / Tower / SCO number and street"
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Landmark</label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="Near Airport Road / Park"
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
              </div>

              <LocationPickerMap
                lat={lat}
                lng={lng}
                onChange={(coords) => {
                  setLat(coords.lat);
                  setLng(coords.lng);
                  if (coords.address && !address) setAddress(coords.address);
                }}
              />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    value={lat}
                    onChange={(e) => setLat(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    value={lng}
                    onChange={(e) => setLng(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="font-display text-xl font-semibold text-[#123B2A]">
                Step 3: Property Area
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Total Property Size *</label>
                  <input
                    type="number"
                    value={totalSize}
                    onChange={(e) => setTotalSize(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Size Unit</label>
                  <select
                    value={sizeUnit}
                    onChange={(e) => setSizeUnit(e.target.value as any)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white"
                  >
                    <option value="Square Feet">Square Feet</option>
                    <option value="Square Yard">Square Yard</option>
                    <option value="Square Meter">Square Meter</option>
                    <option value="Acre">Acre</option>
                  </select>
                </div>
              </div>

              {!isPlotCategory && !isAgriCategory && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Built-up Area</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={builtUpArea}
                        onChange={(e) => setBuiltUpArea(e.target.value)}
                        className="flex-1 px-3 py-2.5 text-sm border border-neutral-300 rounded-lg tabular-nums"
                      />
                      <select
                        value={builtUpUnit}
                        onChange={(e) => setBuiltUpUnit(e.target.value)}
                        className="px-2.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white"
                      >
                        <option>Square Feet</option>
                        <option>Square Yard</option>
                        <option>Square Meter</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Carpet Area</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={carpetArea}
                        onChange={(e) => setCarpetArea(e.target.value)}
                        className="flex-1 px-3 py-2.5 text-sm border border-neutral-300 rounded-lg tabular-nums"
                      />
                      <select
                        value={carpetUnit}
                        onChange={(e) => setCarpetUnit(e.target.value)}
                        className="px-2.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white"
                      >
                        <option>Square Feet</option>
                        <option>Square Yard</option>
                        <option>Square Meter</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Plot Area</label>
                  <input
                    type="number"
                    value={plotArea}
                    onChange={(e) => setPlotArea(e.target.value)}
                    placeholder="Optional for flats"
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Plot Area Unit</label>
                  <select
                    value={plotUnit}
                    onChange={(e) => setPlotUnit(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white"
                  >
                    <option>Square Yard</option>
                    <option>Square Feet</option>
                    <option>Square Meter</option>
                    <option>Acre</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="font-display text-xl font-semibold text-[#123B2A]">
                Step 4: Property Configuration ({subcategory})
              </h2>

              {!isPlotCategory && !isAgriCategory && !isCommercialCategory && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">BHK</label>
                    <input
                      type="number"
                      value={bhk}
                      onChange={(e) => setBhk(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Bedrooms</label>
                    <input
                      type="number"
                      value={bedrooms}
                      onChange={(e) => setBedrooms(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Bathrooms</label>
                    <input
                      type="number"
                      value={bathrooms}
                      onChange={(e) => setBathrooms(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Balconies</label>
                    <input
                      type="number"
                      value={balconies}
                      onChange={(e) => setBalconies(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Kitchen</label>
                    <input
                      type="number"
                      value={kitchen}
                      onChange={(e) => setKitchen(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Living Room</label>
                    <input
                      type="number"
                      value={livingRoom}
                      onChange={(e) => setLivingRoom(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                </div>
              )}

              {isCommercialCategory && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Cabins</label>
                    <input
                      type="number"
                      value={cabins}
                      onChange={(e) => setCabins(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Workstations</label>
                    <input
                      type="number"
                      value={workstations}
                      onChange={(e) => setWorkstations(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Washrooms</label>
                    <input
                      type="number"
                      value={washrooms}
                      onChange={(e) => setWashrooms(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                </div>
              )}

              {(isPlotCategory || isAgriCategory) && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Land Dimensions</label>
                    <input
                      type="text"
                      value={dimensions}
                      onChange={(e) => setDimensions(e.target.value)}
                      placeholder="e.g., 30 ft x 60 ft"
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Road Access</label>
                    <input
                      type="text"
                      value={roadAccess}
                      onChange={(e) => setRoadAccess(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  {isAgriCategory && (
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Water Availability</label>
                      <input
                        type="text"
                        value={waterAvailability}
                        onChange={(e) => setWaterAvailability(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {!isPlotCategory && !isAgriCategory && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Floor Number</label>
                      <input
                        type="number"
                        value={floorNumber}
                        onChange={(e) => setFloorNumber(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Total Floors</label>
                      <input
                        type="number"
                        value={totalFloors}
                        onChange={(e) => setTotalFloors(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Furnishing Status</label>
                      <select
                        value={furnishingStatus}
                        onChange={(e) => setFurnishingStatus(e.target.value as any)}
                        className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white"
                      >
                        <option>Unfurnished</option>
                        <option>Semi-Furnished</option>
                        <option>Fully Furnished</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Parking</label>
                      <input
                        type="text"
                        value={parking}
                        onChange={(e) => setParking(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Property Age</label>
                      <input
                        type="text"
                        value={propertyAge}
                        onChange={(e) => setPropertyAge(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                  </>
                )}
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Facing Direction</label>
                  <select
                    value={facingDirection}
                    onChange={(e) => setFacingDirection(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white"
                  >
                    {['North', 'East', 'North-East', 'South', 'West', 'South-East', 'North-West'].map(
                      (dir) => (
                        <option key={dir}>{dir}</option>
                      )
                    )}
                  </select>
                </div>
                {status === 'under_construction' && (
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">
                      Possession Date
                    </label>
                    <input
                      type="text"
                      value={possessionDate}
                      onChange={(e) => setPossessionDate(e.target.value)}
                      placeholder="e.g., Dec 2027"
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <h2 className="font-display text-xl font-semibold text-[#123B2A]">
                Step 5: Amenities &amp; Nearby Locations
              </h2>
              <div>
                <p className="text-xs font-semibold text-neutral-700 mb-3">Amenities</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {AMENITIES_LIST.map((am) => (
                    <label
                      key={am}
                      className="flex items-center gap-2 p-2.5 rounded-lg border border-neutral-200 cursor-pointer hover:bg-[#F6F8F5] text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={amenities.includes(am)}
                        onChange={() =>
                          setAmenities((prev) =>
                            prev.includes(am) ? prev.filter((x) => x !== am) : [...prev, am]
                          )
                        }
                        className="rounded text-[#123B2A]"
                      />
                      <span>{am}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-200">
                <p className="text-xs font-semibold text-neutral-700 mb-3">Nearby Locations</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {NEARBY_LIST.map((nb) => (
                    <label
                      key={nb}
                      className="flex items-center gap-2 p-2.5 rounded-lg border border-neutral-200 cursor-pointer hover:bg-[#F6F8F5] text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={nearbyLocations.includes(nb)}
                        onChange={() =>
                          setNearbyLocations((prev) =>
                            prev.includes(nb) ? prev.filter((x) => x !== nb) : [...prev, nb]
                          )
                        }
                        className="rounded text-[#123B2A]"
                      />
                      <span>{nb}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <h2 className="font-display text-xl font-semibold text-[#123B2A]">
                Step 6: Property Price
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Expected {purpose === 'sell' ? 'Price' : 'Monthly Rent'} (INR ₹) *
                  </label>
                  <input
                    type="number"
                    value={expectedPrice}
                    onChange={(e) => setExpectedPrice(e.target.value)}
                    placeholder="e.g., 7850000"
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg tabular-nums"
                  />
                  {expectedPrice && (
                    <p className="text-xs text-[#123B2A] font-medium mt-1">
                      Preview: {formatINR(Number(expectedPrice), purpose)}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Price Per Sq. Ft. (Optional)
                  </label>
                  <input
                    type="number"
                    value={pricePerSqFt}
                    onChange={(e) => setPricePerSqFt(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Negotiable</label>
                  <select
                    value={negotiable ? 'yes' : 'no'}
                    onChange={(e) => setNegotiable(e.target.value === 'yes')}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white"
                  >
                    <option value="yes">Yes</option>
                    <option value="no">No (Fixed Price)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Maintenance Charges (₹/month)
                  </label>
                  <input
                    type="number"
                    value={maintenanceCharges}
                    onChange={(e) => setMaintenanceCharges(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Booking Amount (₹)
                  </label>
                  <input
                    type="number"
                    value={bookingAmount}
                    onChange={(e) => setBookingAmount(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg tabular-nums"
                  />
                </div>
                {(purpose === 'rent' || purpose === 'lease') && (
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">
                      Security Deposit (₹)
                    </label>
                    <input
                      type="number"
                      value={securityDeposit}
                      onChange={(e) => setSecurityDeposit(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg tabular-nums"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-6">
              <h2 className="font-display text-xl font-semibold text-[#123B2A]">
                Step 7: Property Images &amp; Media
              </h2>

              {uploadError && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs sm:text-sm text-red-900">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => !uploading && imageInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
                      e.preventDefault();
                      imageInputRef.current?.click();
                    }
                  }}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragActive(true);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragActive(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragActive(false);
                  }}
                  onDrop={(e) => void handleDropImages(e)}
                  className={`block border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                    dragActive
                      ? 'border-[#123B2A] bg-emerald-50/70'
                      : 'border-neutral-300 bg-[#F6F8F5] hover:border-[#123B2A]'
                  }`}
                >
                  <Upload className="w-8 h-8 text-[#123B2A] mx-auto mb-2" />
                  <p className="text-sm font-medium text-[#123B2A]">
                    {uploading
                      ? 'Uploading property images...'
                      : 'Drag & drop or click to upload up to 15 property images'}
                  </p>
                  <p className="text-xs text-neutral-500 mt-1">
                    PNG, JPG, JPEG, WebP, GIF, AVIF up to 15MB each ({images.length}/15 uploaded)
                  </p>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={(e) => {
                      e.stopPropagation();
                      imageInputRef.current?.click();
                    }}
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#123B2A] text-white rounded-lg hover:bg-[#0B261B] disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#C6A15B]" />
                    <span>{uploading ? 'Uploading...' : 'Select Property Images'}</span>
                  </button>
                  <input
                    ref={imageInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => void handleImageUpload(e)}
                    disabled={uploading}
                    className="sr-only"
                  />
                </div>

                {images.length > 0 && (
                  <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {images.map((img, i) => (
                      <div key={i} className="border border-neutral-200 rounded-lg overflow-hidden bg-white">
                        <div className="aspect-[4/3] relative">
                          <img
                            src={img.url}
                            alt={`Upload ${i + 1}`}
                            className="w-full h-full object-cover"
                          />
                          {img.isCover && (
                            <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-semibold bg-[#123B2A] text-white rounded">
                              Cover
                            </span>
                          )}
                        </div>
                        <div className="p-2 flex items-center justify-between gap-1 border-t border-neutral-100">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveImage(i, -1)}
                              disabled={i === 0}
                              className="p-1 text-neutral-500 hover:text-[#123B2A] disabled:opacity-30"
                              title="Move Left"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveImage(i, 1)}
                              disabled={i === images.length - 1}
                              className="p-1 text-neutral-500 hover:text-[#123B2A] disabled:opacity-30"
                              title="Move Right"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setCoverImage(i)}
                            className={`p-1 ${img.isCover ? 'text-[#C6A15B]' : 'text-neutral-400 hover:text-[#123B2A]'}`}
                            title="Set as Cover"
                          >
                            <Star className="w-3.5 h-3.5 fill-current" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeImage(i)}
                            className="p-1 text-neutral-400 hover:text-red-600"
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-neutral-200">
                <div className="p-3 rounded-lg border border-neutral-200 bg-[#F6F8F5]">
                  <label className="block text-xs font-medium text-[#123B2A] mb-1.5">Property Video</label>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    onChange={(e) => void handleSingleAssetUpload(e, setVideoUrl)}
                    disabled={uploading}
                    className="w-full text-xs text-neutral-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-[#123B2A] file:text-white hover:file:bg-[#0B261B] cursor-pointer"
                  />
                  {videoUrl && <p className="text-[11px] text-emerald-700 mt-1.5 truncate">Uploaded: {videoUrl}</p>}
                </div>
                <div className="p-3 rounded-lg border border-neutral-200 bg-[#F6F8F5]">
                  <label className="block text-xs font-medium text-[#123B2A] mb-1.5">Floor Plan (Image/PDF)</label>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => void handleSingleAssetUpload(e, setFloorPlanUrl)}
                    disabled={uploading}
                    className="w-full text-xs text-neutral-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-[#123B2A] file:text-white hover:file:bg-[#0B261B] cursor-pointer"
                  />
                  {floorPlanUrl && <p className="text-[11px] text-emerald-700 mt-1.5 truncate">Uploaded: {floorPlanUrl}</p>}
                </div>
                <div className="p-3 rounded-lg border border-neutral-200 bg-[#F6F8F5]">
                  <label className="block text-xs font-medium text-[#123B2A] mb-1.5">Brochure (PDF)</label>
                  <input
                    type="file"
                    accept="application/pdf,image/*"
                    onChange={(e) => void handleSingleAssetUpload(e, setBrochureUrl)}
                    disabled={uploading}
                    className="w-full text-xs text-neutral-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-[#123B2A] file:text-white hover:file:bg-[#0B261B] cursor-pointer"
                  />
                  {brochureUrl && <p className="text-[11px] text-emerald-700 mt-1.5 truncate">Uploaded: {brochureUrl}</p>}
                </div>
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-5">
              <h2 className="font-display text-xl font-semibold text-[#123B2A]">
                Step 8: Owner / Contact Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Contact Person Name *</label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Listing As</label>
                  <select
                    value={posterType}
                    onChange={(e) => setPosterType(e.target.value as any)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white"
                  >
                    <option value="Owner">Owner</option>
                    <option value="Agent">Agent</option>
                    <option value="Builder">Builder</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    value={contactMobile}
                    onChange={(e) => setContactMobile(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">WhatsApp Number</label>
                  <input
                    type="tel"
                    value={contactWhatsapp}
                    onChange={(e) => setContactWhatsapp(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Email Address *</label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Display Contact Number Publicly
                  </label>
                  <select
                    value={showContactNumber ? 'yes' : 'no'}
                    onChange={(e) => setShowContactNumber(e.target.value === 'yes')}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white"
                  >
                    <option value="yes">Yes – Display Mobile &amp; Call Now Button</option>
                    <option value="no">No – Receive Leads via Inquiry Form Only</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 8 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#123B2A]">
                  Step 9: Preview &amp; Submit
                </h2>
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="text-xs font-medium text-[#123B2A] underline"
                >
                  Edit from Step 1
                </button>
              </div>

              <div className="bg-[#F6F8F5] border border-neutral-200 rounded-xl p-6 space-y-4 text-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-neutral-200">
                  <div>
                    <p className="text-xs text-neutral-500">
                      {purpose.toUpperCase()} · {category} · {subcategory}
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#123B2A]">{title}</h3>
                    <p className="text-xs text-neutral-600 mt-0.5">
                      {address}, {locality}, {city}, {stateName}
                    </p>
                  </div>
                  <p className="font-display text-xl font-bold text-[#123B2A] tabular-nums">
                    {formatINR(Number(expectedPrice), purpose)}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <p className="text-neutral-500">Total Size</p>
                    <p className="font-semibold">{formatAreaUnit(Number(totalSize), sizeUnit)}</p>
                  </div>
                  <div>
                    <p className="text-neutral-500">Status</p>
                    <p className="font-semibold">
                      {status === 'ready_to_move' ? 'Ready to Move' : 'Under Construction'}
                    </p>
                  </div>
                  <div>
                    <p className="text-neutral-500">Images Uploaded</p>
                    <p className="font-semibold">{images.length} photo(s)</p>
                  </div>
                  <div>
                    <p className="text-neutral-500">Contact</p>
                    <p className="font-semibold">
                      {contactName} ({posterType})
                    </p>
                  </div>
                </div>

                <p className="text-xs text-neutral-700 leading-relaxed">{description}</p>
              </div>

              <p className="text-xs text-neutral-500">
                By submitting, this listing will be saved to MongoDB with <strong>PENDING</strong> status and reviewed by Trimaan administrators prior to public publication.
              </p>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 pt-6 border-t border-neutral-200 flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border border-neutral-300 rounded-lg disabled:opacity-40 hover:bg-[#F6F8F5]"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold bg-[#123B2A] text-white rounded-lg hover:bg-[#0B261B]"
              >
                <span>Continue</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmitFinal()}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold bg-[#123B2A] text-white rounded-lg hover:bg-[#0B261B] disabled:opacity-50"
              >
                <Check className="w-4 h-4 text-[#C6A15B]" />
                <span>{submitting ? 'Submitting...' : editId ? 'Save & Resubmit' : 'Submit Property'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
