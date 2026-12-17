export type UserRole = 'buyer' | 'seller' | 'agent' | 'builder' | 'admin' | 'super_admin';

export interface TeamMember {
  _id?: string;
  name: string;
  email: string;
  phone: string;
  designation: string;
  isActive: boolean;
}

export interface User {
  _id: string;
  id: string;
  name: string;
  email: string;
  phone: string;
  whatsapp?: string;
  role: UserRole;
  isActive: boolean;
  isSuspended: boolean;
  emailVerified: boolean;
  mobileVerified: boolean;
  avatar?: string;
  companyName?: string;
  companyLogo?: string;
  officeAddress?: string;
  bio?: string;
  reraNumber?: string;
  teamMembers?: TeamMember[];
  createdAt?: string;
}

export type ApprovalStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CORRECTION_REQUESTED'
  | 'SUSPENDED';

export interface PropertyImage {
  url: string;
  caption?: string;
  isCover: boolean;
  order: number;
}

export interface Property {
  _id: string;
  propertyCode: string;
  slug: string;
  title: string;
  description: string;
  purpose: 'sell' | 'rent' | 'lease';
  category: 'Residential' | 'Commercial' | 'Agricultural' | 'Other';
  subcategory: string;
  propertyType: string;
  status: 'ready_to_move' | 'under_construction';
  transactionType: 'new' | 'resale';
  approvalStatus: ApprovalStatus;
  rejectionReason?: string;
  correctionNotes?: string;
  isVerified: boolean;
  isFeatured: boolean;
  featuredExpiry?: string;
  isDemoData: boolean;
  location: {
    country: string;
    state: string;
    city: string;
    locality: string;
    sector?: string;
    pincode?: string;
    address: string;
    landmark?: string;
    lat: number;
    lng: number;
    googleMapsUrl?: string;
  };
  area: {
    totalSize: number;
    sizeUnit: 'Square Feet' | 'Square Yard' | 'Square Meter' | 'Acre';
    builtUpArea?: number;
    builtUpUnit?: string;
    carpetArea?: number;
    carpetUnit?: string;
    plotArea?: number;
    plotUnit?: string;
  };
  configuration: {
    bhk?: number;
    bedrooms?: number;
    bathrooms?: number;
    balconies?: number;
    kitchen?: number;
    livingRoom?: number;
    floorNumber?: number;
    totalFloors?: number;
    parking?: string;
    furnishingStatus?: 'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished';
    propertyAge?: string;
    facingDirection?: string;
    constructionStatus?: string;
    possessionDate?: string;
    dimensions?: string;
    waterAvailability?: string;
    roadAccess?: string;
    cabins?: number;
    workstations?: number;
    washrooms?: number;
  };
  amenities: string[];
  nearbyLocations: string[];
  pricing: {
    expectedPrice: number;
    pricePerSqFt?: number;
    negotiable: boolean;
    maintenanceCharges?: number;
    bookingAmount?: number;
    securityDeposit?: number;
  };
  media: {
    images: PropertyImage[];
    videoUrl?: string;
    floorPlanUrl?: string;
    brochureUrl?: string;
  };
  contact: {
    name: string;
    mobile: string;
    whatsapp?: string;
    email: string;
    posterType: 'Owner' | 'Agent' | 'Builder';
    showContactNumber: boolean;
  };
  ownerId: any;
  viewsCount: number;
  reportsCount: number;
  history?: Array<{
    action: string;
    actorName: string;
    note?: string;
    timestamp: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  description: string;
  subcategories: string[];
  isActive: boolean;
  order: number;
}

export interface LocationItem {
  _id: string;
  country: string;
  state: string;
  city: string;
  slug: string;
  isPopular: boolean;
  lat: number;
  lng: number;
  description?: string;
  propertyCount?: number;
  localities: Array<{
    name: string;
    sectors: string[];
    pincodes: string[];
    lat: number;
    lng: number;
  }>;
}

export interface InquiryItem {
  _id: string;
  propertyId: any;
  propertyTitle: string;
  propertyCode: string;
  sellerId: string;
  buyerId?: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  buyerWhatsapp?: string;
  message: string;
  inquiryType: 'inquiry' | 'callback' | 'whatsapp';
  status:
    | 'New'
    | 'Contacted'
    | 'Follow-up'
    | 'Site Visit Scheduled'
    | 'Interested'
    | 'Converted'
    | 'Closed';
  assignedTo?: string;
  internalNotes?: string;
  followUpDate?: string;
  createdAt: string;
}

export interface SiteVisitItem {
  _id: string;
  propertyId: any;
  propertyTitle: string;
  propertyCode: string;
  visitorName: string;
  visitorPhone: string;
  visitorEmail: string;
  preferredDate: string;
  preferredTime: string;
  notes?: string;
  status: 'Requested' | 'Confirmed' | 'Rescheduled' | 'Completed' | 'Cancelled';
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: 'property' | 'inquiry' | 'visit' | 'system';
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface BlogPostItem {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  coverImage: string;
  authorName: string;
  readTime: string;
  createdAt: string;
}

export interface PlanItem {
  _id: string;
  name: string;
  slug: string;
  targetRole: 'agent' | 'builder' | 'seller';
  priceMonthly: number;
  priceAnnual: number;
  maxListings: number;
  featuredCredits: number;
  features: string[];
}

export interface WebsiteSettings {
  _id?: string;
  brandName: string;
  logoUrl?: string;
  faviconUrl?: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  officeAddress: string;
  socialLinks: {
    facebook?: string;
    instagram?: string;
    linkedin?: string;
    youtube?: string;
  };
  seoTitle: string;
  seoDescription: string;
  heroHeadline: string;
  heroSubheading: string;
  footerAbout: string;
  requireMobileOtp: boolean;
  emailNotificationsEnabled: boolean;
}

export interface TestimonialItem {
  _id: string;
  name: string;
  role: string;
  city: string;
  propertyType: string;
  rating: number;
  quote: string;
  isDemoData?: boolean;
  createdAt?: string;
}

export interface EmailConfigStatus {
  configured: boolean;
  provider: 'resend' | 'smtp' | 'formsubmit' | 'console';
  recipient: string;
  sender?: string;
  smtpHost?: string;
  smtpPort?: number;
}

export interface EmailActivityLogItem {
  _id: string;
  category: 'contact_form' | 'contact_retry' | 'test_email' | 'inquiry' | 'system';
  recipient: string;
  replyTo?: string;
  senderName?: string;
  senderEmail?: string;
  senderPhone?: string;
  subject: string;
  messagePreview?: string;
  contactSubmissionId?: string;
  provider: 'resend' | 'smtp' | 'formsubmit' | 'console';
  status: 'SENT' | 'FAILED' | 'NOT_CONFIGURED';
  providerMessageId?: string;
  smtpHost?: string;
  smtpPort?: number;
  errorCode?: string;
  errorMessage?: string;
  durationMs?: number;
  createdAt: string;
  updatedAt?: string;
}

