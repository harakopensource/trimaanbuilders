import mongoose, { Schema, Document, Model } from 'mongoose';

export type UserRole =
  | 'buyer'
  | 'seller'
  | 'agent'
  | 'builder'
  | 'admin'
  | 'super_admin';

export interface IUser extends Document {
  name: string;
  email: string;
  phone: string;
  whatsapp?: string;
  passwordHash: string;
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
  subscriptionId?: mongoose.Types.ObjectId;
  teamMembers: Array<{
    name: string;
    email: string;
    phone: string;
    designation: string;
    isActive: boolean;
  }>;
  refreshTokenHash?: string;
  resetToken?: string;
  resetTokenExpiry?: Date;
  emailVerifyToken?: string;
  mobileOtpCode?: string;
  mobileOtpExpiry?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    whatsapp: { type: String, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['buyer', 'seller', 'agent', 'builder', 'admin', 'super_admin'],
      default: 'buyer',
      index: true,
    },
    isActive: { type: Boolean, default: true },
    isSuspended: { type: Boolean, default: false },
    emailVerified: { type: Boolean, default: false },
    mobileVerified: { type: Boolean, default: false },
    avatar: { type: String },
    companyName: { type: String, trim: true },
    companyLogo: { type: String },
    officeAddress: { type: String, trim: true },
    bio: { type: String, trim: true },
    reraNumber: { type: String, trim: true },
    subscriptionId: { type: Schema.Types.ObjectId, ref: 'Subscription' },
    teamMembers: [
      {
        name: { type: String, required: true },
        email: { type: String, required: true },
        phone: { type: String, required: true },
        designation: { type: String, default: 'Advisor' },
        isActive: { type: Boolean, default: true },
      },
    ],
    refreshTokenHash: { type: String, select: false },
    resetToken: { type: String, select: false },
    resetTokenExpiry: { type: Date, select: false },
    emailVerifyToken: { type: String, select: false },
    mobileOtpCode: { type: String, select: false },
    mobileOtpExpiry: { type: Date, select: false },
  },
  { timestamps: true }
);

export type ApprovalStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CORRECTION_REQUESTED'
  | 'SUSPENDED';

export interface IProperty extends Document {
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
  featuredExpiry?: Date;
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
    images: Array<{
      url: string;
      caption?: string;
      isCover: boolean;
      order: number;
    }>;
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
  ownerId: mongoose.Types.ObjectId;
  viewsCount: number;
  reportsCount: number;
  history: Array<{
    action: string;
    actorName: string;
    note?: string;
    timestamp: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const PropertySchema = new Schema<IProperty>(
  {
    propertyCode: { type: String, required: true, unique: true, index: true },
    slug: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    purpose: { type: String, enum: ['sell', 'rent', 'lease'], required: true, index: true },
    category: {
      type: String,
      enum: ['Residential', 'Commercial', 'Agricultural', 'Other'],
      required: true,
      index: true,
    },
    subcategory: { type: String, required: true, trim: true, index: true },
    propertyType: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['ready_to_move', 'under_construction'],
      default: 'ready_to_move',
      index: true,
    },
    transactionType: { type: String, enum: ['new', 'resale'], default: 'new', index: true },
    approvalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'CORRECTION_REQUESTED', 'SUSPENDED'],
      default: 'PENDING',
      index: true,
    },
    rejectionReason: { type: String },
    correctionNotes: { type: String },
    isVerified: { type: Boolean, default: false, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    featuredExpiry: { type: Date },
    isDemoData: { type: Boolean, default: false },
    location: {
      country: { type: String, default: 'India' },
      state: { type: String, required: true, index: true },
      city: { type: String, required: true, index: true },
      locality: { type: String, required: true, index: true },
      sector: { type: String, index: true },
      pincode: { type: String, index: true },
      address: { type: String, required: true },
      landmark: { type: String },
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      googleMapsUrl: { type: String },
    },
    area: {
      totalSize: { type: Number, required: true, index: true },
      sizeUnit: {
        type: String,
        enum: ['Square Feet', 'Square Yard', 'Square Meter', 'Acre'],
        default: 'Square Feet',
      },
      builtUpArea: { type: Number },
      builtUpUnit: { type: String },
      carpetArea: { type: Number },
      carpetUnit: { type: String },
      plotArea: { type: Number },
      plotUnit: { type: String },
    },
    configuration: {
      bhk: { type: Number, index: true },
      bedrooms: { type: Number },
      bathrooms: { type: Number },
      balconies: { type: Number },
      kitchen: { type: Number },
      livingRoom: { type: Number },
      floorNumber: { type: Number },
      totalFloors: { type: Number },
      parking: { type: String },
      furnishingStatus: {
        type: String,
        enum: ['Unfurnished', 'Semi-Furnished', 'Fully Furnished'],
      },
      propertyAge: { type: String },
      facingDirection: { type: String },
      constructionStatus: { type: String },
      possessionDate: { type: String },
      dimensions: { type: String },
      waterAvailability: { type: String },
      roadAccess: { type: String },
      cabins: { type: Number },
      workstations: { type: Number },
      washrooms: { type: Number },
    },
    amenities: [{ type: String }],
    nearbyLocations: [{ type: String }],
    pricing: {
      expectedPrice: { type: Number, required: true, index: true },
      pricePerSqFt: { type: Number },
      negotiable: { type: Boolean, default: true },
      maintenanceCharges: { type: Number },
      bookingAmount: { type: Number },
      securityDeposit: { type: Number },
    },
    media: {
      images: [
        {
          url: { type: String, required: true },
          caption: { type: String },
          isCover: { type: Boolean, default: false },
          order: { type: Number, default: 0 },
        },
      ],
      videoUrl: { type: String },
      floorPlanUrl: { type: String },
      brochureUrl: { type: String },
    },
    contact: {
      name: { type: String, required: true },
      mobile: { type: String, required: true },
      whatsapp: { type: String },
      email: { type: String, required: true },
      posterType: { type: String, enum: ['Owner', 'Agent', 'Builder'], default: 'Owner' },
      showContactNumber: { type: Boolean, default: true },
    },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    viewsCount: { type: Number, default: 0 },
    reportsCount: { type: Number, default: 0 },
    history: [
      {
        action: { type: String, required: true },
        actorName: { type: String, required: true },
        note: { type: String },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

PropertySchema.index({
  title: 'text',
  description: 'text',
  'location.city': 'text',
  'location.locality': 'text',
  'location.sector': 'text',
  subcategory: 'text',
});
PropertySchema.index({ approvalStatus: 1, purpose: 1, category: 1, 'location.city': 1 });
PropertySchema.index({ approvalStatus: 1, isFeatured: -1, createdAt: -1 });

export interface ICategory extends Document {
  name: string;
  slug: string;
  description: string;
  subcategories: string[];
  isActive: boolean;
  order: number;
}

const CategorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: '' },
    subcategories: [{ type: String, trim: true }],
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export interface ILocation extends Document {
  country: string;
  state: string;
  city: string;
  slug: string;
  localities: Array<{
    name: string;
    sectors: string[];
    pincodes: string[];
    lat: number;
    lng: number;
  }>;
  isPopular: boolean;
  lat: number;
  lng: number;
  description?: string;
}

const LocationSchema = new Schema<ILocation>(
  {
    country: { type: String, default: 'India' },
    state: { type: String, required: true, trim: true },
    city: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    localities: [
      {
        name: { type: String, required: true },
        sectors: [{ type: String }],
        pincodes: [{ type: String }],
        lat: { type: Number, required: true },
        lng: { type: Number, required: true },
      },
    ],
    isPopular: { type: Boolean, default: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    description: { type: String },
  },
  { timestamps: true }
);

export type InquiryStatus =
  | 'New'
  | 'Contacted'
  | 'Follow-up'
  | 'Site Visit Scheduled'
  | 'Interested'
  | 'Converted'
  | 'Closed';

export interface IInquiry extends Document {
  propertyId: mongoose.Types.ObjectId;
  propertyTitle: string;
  propertyCode: string;
  sellerId: mongoose.Types.ObjectId;
  buyerId?: mongoose.Types.ObjectId;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  buyerWhatsapp?: string;
  message: string;
  inquiryType: 'inquiry' | 'callback' | 'whatsapp';
  status: InquiryStatus;
  assignedTo?: string;
  internalNotes?: string;
  followUpDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const InquirySchema = new Schema<IInquiry>(
  {
    propertyId: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    propertyTitle: { type: String, required: true },
    propertyCode: { type: String, required: true },
    sellerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    buyerId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    buyerName: { type: String, required: true, trim: true },
    buyerEmail: { type: String, required: true, trim: true, lowercase: true },
    buyerPhone: { type: String, required: true, trim: true },
    buyerWhatsapp: { type: String, trim: true },
    message: { type: String, required: true, trim: true },
    inquiryType: { type: String, enum: ['inquiry', 'callback', 'whatsapp'], default: 'inquiry' },
    status: {
      type: String,
      enum: [
        'New',
        'Contacted',
        'Follow-up',
        'Site Visit Scheduled',
        'Interested',
        'Converted',
        'Closed',
      ],
      default: 'New',
      index: true,
    },
    assignedTo: { type: String },
    internalNotes: { type: String },
    followUpDate: { type: Date },
  },
  { timestamps: true }
);

export interface IFavorite extends Document {
  userId: mongoose.Types.ObjectId;
  propertyId: mongoose.Types.ObjectId;
}

const FavoriteSchema = new Schema<IFavorite>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  },
  { timestamps: true }
);
FavoriteSchema.index({ userId: 1, propertyId: 1 }, { unique: true });

export interface IPropertyView extends Document {
  propertyId: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId;
  sessionKey: string;
  viewedAt: Date;
}

const PropertyViewSchema = new Schema<IPropertyView>({
  propertyId: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  sessionKey: { type: String, required: true, index: true },
  viewedAt: { type: Date, default: Date.now, index: true },
});

export interface ISiteVisit extends Document {
  propertyId: mongoose.Types.ObjectId;
  propertyTitle: string;
  propertyCode: string;
  buyerId?: mongoose.Types.ObjectId;
  sellerId: mongoose.Types.ObjectId;
  visitorName: string;
  visitorPhone: string;
  visitorEmail: string;
  preferredDate: string;
  preferredTime: string;
  notes?: string;
  status: 'Requested' | 'Confirmed' | 'Rescheduled' | 'Completed' | 'Cancelled';
}

const SiteVisitSchema = new Schema<ISiteVisit>(
  {
    propertyId: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    propertyTitle: { type: String, required: true },
    propertyCode: { type: String, required: true },
    buyerId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    sellerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    visitorName: { type: String, required: true },
    visitorPhone: { type: String, required: true },
    visitorEmail: { type: String, required: true },
    preferredDate: { type: String, required: true },
    preferredTime: { type: String, required: true },
    notes: { type: String },
    status: {
      type: String,
      enum: ['Requested', 'Confirmed', 'Rescheduled', 'Completed', 'Cancelled'],
      default: 'Requested',
      index: true,
    },
  },
  { timestamps: true }
);

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  message: string;
  type: 'property' | 'inquiry' | 'visit' | 'system';
  link?: string;
  isRead: boolean;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String, enum: ['property', 'inquiry', 'visit', 'system'], default: 'system' },
    link: { type: String },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export interface IReview extends Document {
  propertyId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  authorName: string;
  rating: number;
  comment: string;
  isApproved: boolean;
}

const ReviewSchema = new Schema<IReview>(
  {
    propertyId: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, required: true },
    isApproved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export interface IPlan extends Document {
  name: string;
  slug: string;
  targetRole: 'agent' | 'builder' | 'seller';
  priceMonthly: number;
  priceAnnual: number;
  maxListings: number;
  featuredCredits: number;
  features: string[];
  isActive: boolean;
}

const PlanSchema = new Schema<IPlan>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    targetRole: { type: String, enum: ['agent', 'builder', 'seller'], required: true },
    priceMonthly: { type: Number, required: true },
    priceAnnual: { type: Number, required: true },
    maxListings: { type: Number, required: true },
    featuredCredits: { type: Number, required: true },
    features: [{ type: String }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export interface ISubscription extends Document {
  userId: mongoose.Types.ObjectId;
  planId: mongoose.Types.ObjectId;
  status: 'Active' | 'Expired' | 'Cancelled' | 'Pending';
  startDate: Date;
  endDate: Date;
  listingsUsed: number;
}

const SubscriptionSchema = new Schema<ISubscription>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    planId: { type: Schema.Types.ObjectId, ref: 'Plan', required: true },
    status: { type: String, enum: ['Active', 'Expired', 'Cancelled', 'Pending'], default: 'Active' },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date, required: true },
    listingsUsed: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export interface IBlogPost extends Document {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  coverImage: string;
  authorName: string;
  readTime: string;
  isPublished: boolean;
}

const BlogPostSchema = new Schema<IBlogPost>(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    excerpt: { type: String, required: true },
    content: { type: String, required: true },
    category: { type: String, required: true },
    coverImage: { type: String, required: true },
    authorName: { type: String, required: true },
    readTime: { type: String, default: '5 min read' },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export interface IAdminLog extends Document {
  adminId: mongoose.Types.ObjectId;
  adminName: string;
  action: string;
  targetType: 'Property' | 'User' | 'Inquiry' | 'Category' | 'Location' | 'Settings' | 'Blog';
  targetId?: string;
  details: string;
}

const AdminLogSchema = new Schema<IAdminLog>(
  {
    adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    adminName: { type: String, required: true },
    action: { type: String, required: true },
    targetType: {
      type: String,
      enum: ['Property', 'User', 'Inquiry', 'Category', 'Location', 'Settings', 'Blog'],
      required: true,
    },
    targetId: { type: String },
    details: { type: String, required: true },
  },
  { timestamps: true }
);

export interface IWebsiteSetting extends Document {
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

const WebsiteSettingSchema = new Schema<IWebsiteSetting>(
  {
    brandName: { type: String, default: 'Trimaan Real Estate And Developer' },
    logoUrl: { type: String, default: '/assets/aistudio/logo_762e72be.webp' },
    faviconUrl: { type: String, default: '/assets/aistudio/logo_762e72be.webp' },
    phone: { type: String, default: '+91 98147 75557' },
    whatsappNumber: { type: String, default: '+91 98147 75557' },
    email: { type: String, default: 'info@trimaan.com' },
    officeAddress: {
      type: String,
      default: 'SCF 66, 3rd Floor, Phase 5, Sector 59, Sahibzada Ajit Singh Nagar, Punjab 160059',
    },
    socialLinks: {
      facebook: { type: String, default: '' },
      instagram: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      youtube: { type: String, default: '' },
    },
    seoTitle: {
      type: String,
      default: 'Trimaan Real Estate And Developer – Buy, Rent & Invest in Property',
    },
    seoDescription: {
      type: String,
      default:
        'Discover residential, commercial, plots, and agricultural properties across Mohali, Chandigarh, Zirakpur, Panchkula, Kharar, and Patiala.',
    },
    heroHeadline: { type: String, default: 'Find Your Perfect Property With Trimaan' },
    heroSubheading: {
      type: String,
      default:
        'Discover residential, commercial and investment properties that match your lifestyle and budget.',
    },
    footerAbout: {
      type: String,
      default:
        'Trimaan Real Estate And Developer connects homebuyers, tenants, landowners, and developers across Chandigarh Tricity and Punjab with verified listings and transparent workflows.',
    },
    requireMobileOtp: { type: Boolean, default: false },
    emailNotificationsEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export interface IPropertyReport extends Document {
  propertyId: mongoose.Types.ObjectId;
  propertyCode: string;
  reporterEmail?: string;
  reason: string;
  details: string;
  status: 'Open' | 'Reviewed' | 'Resolved';
}

const PropertyReportSchema = new Schema<IPropertyReport>(
  {
    propertyId: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    propertyCode: { type: String, required: true },
    reporterEmail: { type: String },
    reason: { type: String, required: true },
    details: { type: String, required: true },
    status: { type: String, enum: ['Open', 'Reviewed', 'Resolved'], default: 'Open' },
  },
  { timestamps: true }
);

export interface ITestimonial extends Document {
  name: string;
  role: string;
  city: string;
  propertyType: string;
  rating: number;
  quote: string;
  isApproved: boolean;
  isDemoData: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const TestimonialSchema = new Schema<ITestimonial>(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    propertyType: { type: String, default: 'Residential Property', trim: true },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    quote: { type: String, required: true, trim: true },
    isApproved: { type: Boolean, default: false, index: true },
    isDemoData: { type: Boolean, default: false },
    order: { type: Number, default: 10 },
  },
  { timestamps: true }
);

export interface IContactSubmission extends Document {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  recipientEmail: string;
  emailSent: boolean;
  emailProvider: 'resend' | 'smtp' | 'formsubmit' | 'console';
  emailError?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ContactSubmissionSchema = new Schema<IContactSubmission>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    subject: { type: String, default: 'General Inquiry', trim: true },
    message: { type: String, required: true, trim: true },
    recipientEmail: { type: String, required: true, trim: true },
    emailSent: { type: Boolean, default: false },
    emailProvider: {
      type: String,
      enum: ['resend', 'smtp', 'formsubmit', 'console'],
      default: 'console',
    },
    emailError: { type: String },
  },
  { timestamps: true }
);

export interface IEmailActivityLog extends Document {
  category: 'contact_form' | 'contact_retry' | 'test_email' | 'inquiry' | 'system';
  recipient: string;
  replyTo?: string;
  senderName?: string;
  senderEmail?: string;
  senderPhone?: string;
  subject: string;
  messagePreview?: string;
  contactSubmissionId?: mongoose.Types.ObjectId;
  provider: 'resend' | 'smtp' | 'formsubmit' | 'console';
  status: 'SENT' | 'FAILED' | 'NOT_CONFIGURED';
  providerMessageId?: string;
  smtpHost?: string;
  smtpPort?: number;
  errorCode?: string;
  errorMessage?: string;
  durationMs: number;
  createdAt: Date;
  updatedAt: Date;
}

const EmailActivityLogSchema = new Schema<IEmailActivityLog>(
  {
    category: {
      type: String,
      enum: ['contact_form', 'contact_retry', 'test_email', 'inquiry', 'system'],
      default: 'system',
      index: true,
    },
    recipient: { type: String, required: true, trim: true, index: true },
    replyTo: { type: String, trim: true },
    senderName: { type: String, trim: true },
    senderEmail: { type: String, trim: true },
    senderPhone: { type: String, trim: true },
    subject: { type: String, required: true, trim: true },
    messagePreview: { type: String, trim: true },
    contactSubmissionId: { type: Schema.Types.ObjectId, ref: 'ContactSubmission' },
    provider: {
      type: String,
      enum: ['resend', 'smtp', 'formsubmit', 'console'],
      default: 'console',
    },
    status: {
      type: String,
      enum: ['SENT', 'FAILED', 'NOT_CONFIGURED'],
      required: true,
      index: true,
    },
    providerMessageId: { type: String },
    smtpHost: { type: String },
    smtpPort: { type: Number },
    errorCode: { type: String },
    errorMessage: { type: String },
    durationMs: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
export const Property: Model<IProperty> =
  mongoose.models.Property || mongoose.model<IProperty>('Property', PropertySchema);
export const Category: Model<ICategory> =
  mongoose.models.Category || mongoose.model<ICategory>('Category', CategorySchema);
export const Location: Model<ILocation> =
  mongoose.models.Location || mongoose.model<ILocation>('Location', LocationSchema);
export const Inquiry: Model<IInquiry> =
  mongoose.models.Inquiry || mongoose.model<IInquiry>('Inquiry', InquirySchema);
export const Favorite: Model<IFavorite> =
  mongoose.models.Favorite || mongoose.model<IFavorite>('Favorite', FavoriteSchema);
export const PropertyView: Model<IPropertyView> =
  mongoose.models.PropertyView || mongoose.model<IPropertyView>('PropertyView', PropertyViewSchema);
export const SiteVisit: Model<ISiteVisit> =
  mongoose.models.SiteVisit || mongoose.model<ISiteVisit>('SiteVisit', SiteVisitSchema);
export const Notification: Model<INotification> =
  mongoose.models.Notification || mongoose.model<INotification>('Notification', NotificationSchema);
export const Review: Model<IReview> =
  mongoose.models.Review || mongoose.model<IReview>('Review', ReviewSchema);
export const Plan: Model<IPlan> = mongoose.models.Plan || mongoose.model<IPlan>('Plan', PlanSchema);
export const Subscription: Model<ISubscription> =
  mongoose.models.Subscription || mongoose.model<ISubscription>('Subscription', SubscriptionSchema);
export const BlogPost: Model<IBlogPost> =
  mongoose.models.BlogPost || mongoose.model<IBlogPost>('BlogPost', BlogPostSchema);
export const AdminLog: Model<IAdminLog> =
  mongoose.models.AdminLog || mongoose.model<IAdminLog>('AdminLog', AdminLogSchema);
export const WebsiteSetting: Model<IWebsiteSetting> =
  mongoose.models.WebsiteSetting ||
  mongoose.model<IWebsiteSetting>('WebsiteSetting', WebsiteSettingSchema);
export const PropertyReport: Model<IPropertyReport> =
  mongoose.models.PropertyReport ||
  mongoose.model<IPropertyReport>('PropertyReport', PropertyReportSchema);
export const Testimonial: Model<ITestimonial> =
  mongoose.models.Testimonial || mongoose.model<ITestimonial>('Testimonial', TestimonialSchema);
export const ContactSubmission: Model<IContactSubmission> =
  mongoose.models.ContactSubmission ||
  mongoose.model<IContactSubmission>('ContactSubmission', ContactSubmissionSchema);
export const EmailActivityLog: Model<IEmailActivityLog> =
  mongoose.models.EmailActivityLog ||
  mongoose.model<IEmailActivityLog>('EmailActivityLog', EmailActivityLogSchema);
