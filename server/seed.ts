import bcrypt from 'bcryptjs';
import {
  User,
  Property,
  Category,
  Location,
  Plan,
  BlogPost,
  WebsiteSetting,
  Inquiry,
  SiteVisit,
  Notification,
  Testimonial,
} from './models/index.ts';

const DEMO_IMAGES = {
  hero: '/demo-media/hero_trimaan_estate_1794572371782.jpg',
  villa: '/demo-media/prop_luxury_villa_1794572372141.jpg',
  apartment: '/demo-media/prop_modern_apartment_1794572371864.jpg',
  commercial: '/demo-media/prop_commercial_plaza_1794572373185.jpg',
  plot: '/demo-media/prop_residential_plot_1794572372475.jpg',
  agri: '/demo-media/prop_agricultural_land_1794572374988.jpg',
};

export async function seedDatabaseIfEmpty(): Promise<void> {
  const existingUsers = await User.countDocuments();
  const existingProperties = await Property.countDocuments();

  if (existingUsers > 0 && existingProperties > 0) {
    const hasDubai = await Location.exists({ slug: 'dubai' });
    if (!hasDubai) {
      await Location.findOneAndUpdate(
        { slug: 'dubai' },
        {
          country: 'UAE',
          state: 'Dubai',
          city: 'Dubai',
          slug: 'dubai',
          isPopular: true,
          lat: 25.2048,
          lng: 55.2708,
          description:
            'Luxury waterfront apartments, villas, commercial towers, and investment developments in Dubai.',
          localities: [
            { name: 'Downtown Dubai', sectors: ['Burj Khalifa District'], pincodes: ['00000'], lat: 25.1972, lng: 55.2744 },
            { name: 'Dubai Marina', sectors: ['Marina Walk'], pincodes: ['00000'], lat: 25.0805, lng: 55.1403 },
            { name: 'Business Bay', sectors: ['Business Bay'], pincodes: ['00000'], lat: 25.1852, lng: 55.2614 },
            { name: 'Palm Jumeirah', sectors: ['Crescent & Fronds'], pincodes: ['00000'], lat: 25.1124, lng: 55.139 },
          ],
        },
        { upsert: true, new: true }
      );
    }
    await seedTestimonialsIfEmpty();
    return;
  }

  console.log('[Seed] Initializing Trimaan Real Estate demo dataset...');

  // 1. Website Settings
  const settingsCount = await WebsiteSetting.countDocuments();
  if (settingsCount === 0) {
    await WebsiteSetting.create({
      brandName: 'Trimaan Real Estate And Developer',
      logoUrl: '/assets/aistudio/logo_762e72be.webp',
      faviconUrl: '/assets/aistudio/logo_762e72be.webp',
      phone: '+91 98147 75557',
      whatsappNumber: '+91 98147 75557',
      email: 'info@trimaan.com',
      officeAddress: 'SCF 66, 3rd Floor, Phase 5, Sector 59, Sahibzada Ajit Singh Nagar, Punjab 160059',
      socialLinks: {
        facebook: 'https://facebook.com',
        instagram: 'https://instagram.com',
        linkedin: 'https://linkedin.com',
        youtube: 'https://youtube.com',
      },
      seoTitle: 'Trimaan Real Estate And Developer – Buy, Rent & Invest in Property',
      seoDescription:
        'Discover residential, commercial, plots, and agricultural properties across Mohali, Chandigarh, Zirakpur, Panchkula, Kharar, and Patiala.',
      heroHeadline: 'Find Your Perfect Property With Trimaan',
      heroSubheading:
        'Discover residential, commercial and investment properties that match your lifestyle and budget.',
      footerAbout:
        'Trimaan Real Estate And Developer connects homebuyers, tenants, landowners, and builders across Chandigarh Tricity and Punjab with admin-reviewed listings and transparent lead workflows.',
      requireMobileOtp: false,
      emailNotificationsEnabled: true,
    });
  }

  // 2. Categories
  const categoriesData = [
    {
      name: 'Residential',
      slug: 'residential',
      description: 'Apartments, villas, builder floors, independent houses, and residential plots.',
      subcategories: [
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
      order: 1,
    },
    {
      name: 'Commercial',
      slug: 'commercial',
      description: 'Office spaces, retail shops, showrooms, warehouses, and co-working hubs.',
      subcategories: [
        'Office Space',
        'Shop',
        'Showroom',
        'Commercial Land',
        'Warehouse',
        'Industrial Property',
        'Co-working Space',
      ],
      order: 2,
    },
    {
      name: 'Agricultural',
      slug: 'agricultural',
      description: 'Fertile agricultural tracts, farm land, orchards, and plantation parcels.',
      subcategories: ['Agricultural Land', 'Farm Land', 'Orchard', 'Plantation Land'],
      order: 3,
    },
    {
      name: 'Other',
      slug: 'other',
      description: 'Paying guest accommodations and student/working professional hostels.',
      subcategories: ['PG', 'Hostel', 'Paying Guest Accommodation'],
      order: 4,
    },
  ];

  for (const cat of categoriesData) {
    await Category.findOneAndUpdate({ slug: cat.slug }, cat, { upsert: true, new: true });
  }

  // 3. Locations
  const locationsData = [
    {
      country: 'India',
      state: 'Punjab',
      city: 'Mohali',
      slug: 'mohali',
      isPopular: true,
      lat: 30.7046,
      lng: 76.7179,
      description: 'IT City, Aerocity, and GMADA planned residential sectors.',
      localities: [
        { name: 'Aerocity', sectors: ['Block A', 'Block B', 'Block C'], pincodes: ['140306'], lat: 30.6592, lng: 76.7598 },
        { name: 'Sector 68', sectors: ['Sector 68'], pincodes: ['160062'], lat: 30.6918, lng: 76.7276 },
        { name: 'Sector 82 JLPL', sectors: ['Sector 82'], pincodes: ['140308'], lat: 30.6595, lng: 76.7267 },
        { name: 'Sector 70', sectors: ['Sector 70'], pincodes: ['160071'], lat: 30.6996, lng: 76.7145 },
      ],
    },
    {
      country: 'India',
      state: 'Chandigarh',
      city: 'Chandigarh',
      slug: 'chandigarh',
      isPopular: true,
      lat: 30.7333,
      lng: 76.7794,
      description: 'Planned heritage sectors, IT Park, and prime central avenues.',
      localities: [
        { name: 'Sector 17', sectors: ['Sector 17'], pincodes: ['160017'], lat: 30.7415, lng: 76.783 },
        { name: 'Sector 35', sectors: ['Sector 35'], pincodes: ['160035'], lat: 30.7228, lng: 76.7604 },
        { name: 'Rajiv Gandhi IT Park', sectors: ['IT Park'], pincodes: ['160101'], lat: 30.7278, lng: 76.8432 },
        { name: 'Sector 9', sectors: ['Sector 9'], pincodes: ['160009'], lat: 30.7495, lng: 76.7949 },
      ],
    },
    {
      country: 'India',
      state: 'Punjab',
      city: 'Zirakpur',
      slug: 'zirakpur',
      isPopular: true,
      lat: 30.6425,
      lng: 76.8173,
      description: 'High-growth residential corridor along VIP Road and Ambala Highway.',
      localities: [
        { name: 'VIP Road', sectors: ['VIP Enclave'], pincodes: ['140603'], lat: 30.6448, lng: 76.8248 },
        { name: 'Patiala Road', sectors: ['Patiala Highway'], pincodes: ['140603'], lat: 30.6352, lng: 76.8091 },
        { name: 'Dhakoli', sectors: ['Dhakoli'], pincodes: ['160104'], lat: 30.6542, lng: 76.841 },
      ],
    },
    {
      country: 'India',
      state: 'Haryana',
      city: 'Panchkula',
      slug: 'panchkula',
      isPopular: true,
      lat: 30.6942,
      lng: 76.8606,
      description: 'Shivalik foothill sectors, Mansa Devi Complex, and serene family living.',
      localities: [
        { name: 'Sector 20', sectors: ['Sector 20'], pincodes: ['134117'], lat: 30.674, lng: 76.8542 },
        { name: 'Mansa Devi Complex', sectors: ['MDC Sector 4', 'MDC Sector 5'], pincodes: ['134114'], lat: 30.7195, lng: 76.8576 },
        { name: 'Sector 12A', sectors: ['Sector 12A'], pincodes: ['134112'], lat: 30.6845, lng: 76.8473 },
      ],
    },
    {
      country: 'India',
      state: 'Punjab',
      city: 'Kharar',
      slug: 'kharar',
      isPopular: true,
      lat: 30.7462,
      lng: 76.6469,
      description: 'Accessible Tricity residential plots, builder floors, and university belt.',
      localities: [
        { name: 'Sunny Enclave', sectors: ['Sector 125'], pincodes: ['140301'], lat: 30.7421, lng: 76.6634 },
        { name: 'Landran Road', sectors: ['Sector 115'], pincodes: ['140301'], lat: 30.7289, lng: 76.6528 },
      ],
    },
    {
      country: 'India',
      state: 'Punjab',
      city: 'Patiala',
      slug: 'patiala',
      isPopular: true,
      lat: 30.3398,
      lng: 76.3869,
      description: 'Heritage estates, Urban Estate residential blocks, and fertile agricultural belt.',
      localities: [
        { name: 'Urban Estate Phase 2', sectors: ['Phase 2'], pincodes: ['147002'], lat: 30.3489, lng: 76.4352 },
        { name: 'Model Town', sectors: ['Model Town'], pincodes: ['147001'], lat: 30.338, lng: 76.3792 },
        { name: 'Nabha Road', sectors: ['Rural Belt'], pincodes: ['147001'], lat: 30.344, lng: 76.318 },
      ],
    },
    {
      country: 'UAE',
      state: 'Dubai',
      city: 'Dubai',
      slug: 'dubai',
      isPopular: true,
      lat: 25.2048,
      lng: 55.2708,
      description: 'Luxury waterfront apartments, villas, commercial towers, and investment developments in Dubai.',
      localities: [
        { name: 'Downtown Dubai', sectors: ['Burj Khalifa District'], pincodes: ['00000'], lat: 25.1972, lng: 55.2744 },
        { name: 'Dubai Marina', sectors: ['Marina Walk'], pincodes: ['00000'], lat: 25.0805, lng: 55.1403 },
        { name: 'Business Bay', sectors: ['Business Bay'], pincodes: ['00000'], lat: 25.1852, lng: 55.2614 },
        { name: 'Palm Jumeirah', sectors: ['Crescent & Fronds'], pincodes: ['00000'], lat: 25.1124, lng: 55.139 },
      ],
    },
  ];

  for (const loc of locationsData) {
    await Location.findOneAndUpdate({ slug: loc.slug }, loc, { upsert: true, new: true });
  }

  // 4. Subscription Plans
  const plansData = [
    {
      name: 'Partner Essential',
      slug: 'partner-essential',
      targetRole: 'agent',
      priceMonthly: 1999,
      priceAnnual: 19990,
      maxListings: 15,
      featuredCredits: 2,
      features: [
        'Up to 15 active property listings',
        '2 Featured Homepage Credits / month',
        'Lead CRM & Site Visit Calendar',
        'Verified Partner Profile Page',
      ],
    },
    {
      name: 'Agency Growth',
      slug: 'agency-growth',
      targetRole: 'agent',
      priceMonthly: 4999,
      priceAnnual: 49990,
      maxListings: 60,
      featuredCredits: 8,
      features: [
        'Up to 60 active property listings',
        '8 Featured Homepage Credits / month',
        'Up to 5 Team Advisors',
        'CSV Lead Export & Analytics',
      ],
    },
    {
      name: 'Developer Enterprise',
      slug: 'developer-enterprise',
      targetRole: 'builder',
      priceMonthly: 11999,
      priceAnnual: 119990,
      maxListings: 250,
      featuredCredits: 25,
      features: [
        'Up to 250 project & unit listings',
        '25 Featured Project Placements',
        'Unlimited Team Members',
        'Priority Approval Review & Brochure Hosting',
      ],
    },
  ];

  for (const plan of plansData) {
    await Plan.findOneAndUpdate({ slug: plan.slug }, plan, { upsert: true, new: true });
  }

  // 5. Demo Users (clearly labeled as Demo Accounts)
  const passwordHash = await bcrypt.hash('Trimaan@2026', 10);

  const adminUser = await User.findOneAndUpdate(
    { email: 'admin@trimaanrealestate.in' },
    {
      name: 'Trimaan Super Admin (Demo)',
      email: 'admin@trimaanrealestate.in',
      phone: '+91 98150 00100',
      whatsapp: '+91 98150 00100',
      passwordHash,
      role: 'super_admin',
      isActive: true,
      emailVerified: true,
      mobileVerified: true,
      companyName: 'Trimaan Real Estate And Developer',
      officeAddress: 'SCO 42, Sector 68, Mohali',
    },
    { upsert: true, new: true }
  );

  const demoSeller = await User.findOneAndUpdate(
    { email: 'seller.demo@trimaanrealestate.in' },
    {
      name: 'Demo Property Owner',
      email: 'seller.demo@trimaanrealestate.in',
      phone: '+91 98150 11223',
      whatsapp: '+91 98150 11223',
      passwordHash,
      role: 'seller',
      isActive: true,
      emailVerified: true,
      mobileVerified: true,
    },
    { upsert: true, new: true }
  );

  const demoAgent = await User.findOneAndUpdate(
    { email: 'agent.demo@trimaanrealestate.in' },
    {
      name: 'Tricity Advisory Demo Account',
      email: 'agent.demo@trimaanrealestate.in',
      phone: '+91 98150 44556',
      whatsapp: '+91 98150 44556',
      passwordHash,
      role: 'agent',
      isActive: true,
      emailVerified: true,
      mobileVerified: true,
      companyName: 'Tricity Estates Advisory (Demo)',
      officeAddress: 'SCO 18, Sector 82, Mohali',
      reraNumber: 'PBRERA-SAS81-REA0000',
      teamMembers: [
        {
          name: 'Demo Sales Advisor 1',
          email: 'advisor1@trimaanrealestate.in',
          phone: '+91 98150 44557',
          designation: 'Residential Specialist',
          isActive: true,
        },
      ],
    },
    { upsert: true, new: true }
  );

  const demoBuilder = await User.findOneAndUpdate(
    { email: 'builder.demo@trimaanrealestate.in' },
    {
      name: 'Trimaan Developments Demo',
      email: 'builder.demo@trimaanrealestate.in',
      phone: '+91 98150 77889',
      whatsapp: '+91 98150 77889',
      passwordHash,
      role: 'builder',
      isActive: true,
      emailVerified: true,
      mobileVerified: true,
      companyName: 'Trimaan Urban Developers (Demo)',
      officeAddress: 'Plot 7, IT City, Mohali',
      reraNumber: 'PBRERA-SAS81-PRJ0000',
    },
    { upsert: true, new: true }
  );

  const demoBuyer = await User.findOneAndUpdate(
    { email: 'buyer.demo@trimaanrealestate.in' },
    {
      name: 'Demo Home Buyer',
      email: 'buyer.demo@trimaanrealestate.in',
      phone: '+91 98150 99001',
      whatsapp: '+91 98150 99001',
      passwordHash,
      role: 'buyer',
      isActive: true,
      emailVerified: true,
      mobileVerified: true,
    },
    { upsert: true, new: true }
  );

  // 6. Demo Properties across Mohali, Chandigarh, Zirakpur, Panchkula, Kharar, Patiala
  if (existingProperties === 0) {
    const demoProperties = [
      {
        propertyCode: 'TRM-2026-1001',
        slug: '3-bhk-flat-in-zirakpur-vip-road',
        title: '3 BHK Park-Facing Apartment on VIP Road, Zirakpur (Demo Listing)',
        description:
          'Demo sample listing: Spacious 3 BHK residence featuring cross-ventilation, modular kitchen, wide balconies overlooking landscaped central greens, and dedicated stilt parking on VIP Road.',
        purpose: 'sell',
        category: 'Residential',
        subcategory: 'Flat',
        propertyType: '3 BHK Flat',
        status: 'ready_to_move',
        transactionType: 'new',
        approvalStatus: 'APPROVED',
        isVerified: true,
        isFeatured: true,
        isDemoData: true,
        location: {
          country: 'India',
          state: 'Punjab',
          city: 'Zirakpur',
          locality: 'VIP Road',
          sector: 'VIP Enclave',
          pincode: '140603',
          address: 'Tower B, Green Park Residences, VIP Road, Zirakpur',
          landmark: 'Near Metro Cash & Carry',
          lat: 30.6448,
          lng: 76.8248,
        },
        area: {
          totalSize: 1850,
          sizeUnit: 'Square Feet',
          builtUpArea: 1850,
          builtUpUnit: 'Square Feet',
          carpetArea: 1420,
          carpetUnit: 'Square Feet',
        },
        configuration: {
          bhk: 3,
          bedrooms: 3,
          bathrooms: 3,
          balconies: 3,
          kitchen: 1,
          livingRoom: 1,
          floorNumber: 4,
          totalFloors: 11,
          parking: '1 Covered Car Parking',
          furnishingStatus: 'Semi-Furnished',
          propertyAge: '0 - 1 Year',
          facingDirection: 'North-East',
          constructionStatus: 'Ready to Move',
        },
        amenities: ['Lift', 'Security', 'CCTV', 'Power Backup', 'Garden', 'Clubhouse', 'Parking', 'Water Supply', 'Gated Community'],
        nearbyLocations: ['School', 'Hospital', 'Market', 'Shopping Mall', 'Airport', 'Highway'],
        pricing: {
          expectedPrice: 7850000,
          pricePerSqFt: 4243,
          negotiable: true,
          maintenanceCharges: 2800,
          bookingAmount: 200000,
        },
        media: {
          images: [
            { url: DEMO_IMAGES.apartment, caption: 'Living Area (Demo Image)', isCover: true, order: 0 },
            { url: DEMO_IMAGES.hero, caption: 'Exterior Courtyard (Demo Image)', isCover: false, order: 1 },
          ],
        },
        contact: {
          name: 'Trimaan Urban Developers (Demo)',
          mobile: '+91 98150 77889',
          whatsapp: '+91 98150 77889',
          email: 'builder.demo@trimaanrealestate.in',
          posterType: 'Builder',
          showContactNumber: true,
        },
        ownerId: demoBuilder._id,
        viewsCount: 142,
      },
      {
        propertyCode: 'TRM-2026-1002',
        slug: 'luxury-villa-in-mohali-aerocity',
        title: '4 BHK Contemporary Independent Villa in Aerocity, Mohali (Demo Listing)',
        description:
          'Demo sample listing: Architect-designed independent villa with limestone elevation, double-height foyer, manicured front lawn, home office space, and proximity to Chandigarh International Airport.',
        purpose: 'sell',
        category: 'Residential',
        subcategory: 'Villa',
        propertyType: 'Luxury Villa',
        status: 'ready_to_move',
        transactionType: 'new',
        approvalStatus: 'APPROVED',
        isVerified: true,
        isFeatured: true,
        isDemoData: true,
        location: {
          country: 'India',
          state: 'Punjab',
          city: 'Mohali',
          locality: 'Aerocity',
          sector: 'Block B',
          pincode: '140306',
          address: 'Plot 114, Block B, Aerocity, SAS Nagar, Mohali',
          landmark: 'Near PR-7 Airport Road',
          lat: 30.6592,
          lng: 76.7598,
        },
        area: {
          totalSize: 3200,
          sizeUnit: 'Square Feet',
          builtUpArea: 3200,
          builtUpUnit: 'Square Feet',
          carpetArea: 2650,
          carpetUnit: 'Square Feet',
          plotArea: 300,
          plotUnit: 'Square Yard',
        },
        configuration: {
          bhk: 4,
          bedrooms: 4,
          bathrooms: 5,
          balconies: 3,
          kitchen: 1,
          livingRoom: 2,
          floorNumber: 0,
          totalFloors: 2,
          parking: '2 Covered + 2 Open',
          furnishingStatus: 'Semi-Furnished',
          propertyAge: 'New Construction',
          facingDirection: 'East',
          constructionStatus: 'Ready to Move',
        },
        amenities: ['Security', 'Power Backup', 'Garden', 'Parking', 'Water Supply', 'Rainwater Harvesting', 'Gated Community'],
        nearbyLocations: ['Airport', 'Highway', 'School', 'Hospital', 'Park'],
        pricing: {
          expectedPrice: 32500000,
          pricePerSqFt: 10156,
          negotiable: true,
          maintenanceCharges: 0,
          bookingAmount: 1000000,
        },
        media: {
          images: [
            { url: DEMO_IMAGES.villa, caption: 'Villa Elevation (Demo Image)', isCover: true, order: 0 },
            { url: DEMO_IMAGES.apartment, caption: 'Living Suite (Demo Image)', isCover: false, order: 1 },
          ],
        },
        contact: {
          name: 'Tricity Estates Advisory (Demo)',
          mobile: '+91 98150 44556',
          whatsapp: '+91 98150 44556',
          email: 'agent.demo@trimaanrealestate.in',
          posterType: 'Agent',
          showContactNumber: true,
        },
        ownerId: demoAgent._id,
        viewsCount: 238,
      },
      {
        propertyCode: 'TRM-2026-1003',
        slug: '2-bhk-flat-for-rent-in-chandigarh-sector-35',
        title: '2 BHK Furnished Builder Floor for Rent in Sector 35, Chandigarh (Demo Listing)',
        description:
          'Demo sample listing: Well-maintained 2 BHK first-floor residence in Sector 35 Chandigarh with split air conditioners, modular wardrobes, balcony overlooking sector park, and quiet neighborhood.',
        purpose: 'rent',
        category: 'Residential',
        subcategory: 'Builder Floor',
        propertyType: '2 BHK Flat',
        status: 'ready_to_move',
        transactionType: 'resale',
        approvalStatus: 'APPROVED',
        isVerified: true,
        isFeatured: true,
        isDemoData: true,
        location: {
          country: 'India',
          state: 'Chandigarh',
          city: 'Chandigarh',
          locality: 'Sector 35',
          sector: 'Sector 35B',
          pincode: '160035',
          address: 'House 1204, First Floor, Sector 35B, Chandigarh',
          landmark: 'Near Sector 35 Market',
          lat: 30.7228,
          lng: 76.7604,
        },
        area: {
          totalSize: 1350,
          sizeUnit: 'Square Feet',
          builtUpArea: 1350,
          builtUpUnit: 'Square Feet',
          carpetArea: 1120,
          carpetUnit: 'Square Feet',
        },
        configuration: {
          bhk: 2,
          bedrooms: 2,
          bathrooms: 2,
          balconies: 2,
          kitchen: 1,
          livingRoom: 1,
          floorNumber: 1,
          totalFloors: 3,
          parking: '1 Open Car Parking',
          furnishingStatus: 'Fully Furnished',
          propertyAge: '5 - 10 Years',
          facingDirection: 'North',
          constructionStatus: 'Ready to Move',
        },
        amenities: ['Parking', 'Water Supply', 'Power Backup'],
        nearbyLocations: ['Market', 'School', 'Hospital', 'Park', 'Bus Stand'],
        pricing: {
          expectedPrice: 36000,
          negotiable: true,
          maintenanceCharges: 0,
          securityDeposit: 72000,
        },
        media: {
          images: [{ url: DEMO_IMAGES.apartment, caption: 'Living Room (Demo Image)', isCover: true, order: 0 }],
        },
        contact: {
          name: 'Demo Property Owner',
          mobile: '+91 98150 11223',
          whatsapp: '+91 98150 11223',
          email: 'seller.demo@trimaanrealestate.in',
          posterType: 'Owner',
          showContactNumber: true,
        },
        ownerId: demoSeller._id,
        viewsCount: 95,
      },
      {
        propertyCode: 'TRM-2026-1004',
        slug: 'commercial-office-space-chandigarh-it-park',
        title: 'Grade-A IT Office Space for Lease in Rajiv Gandhi IT Park, Chandigarh (Demo Listing)',
        description:
          'Demo sample listing: Plug-and-play commercial office suite in Chandigarh IT Park featuring reception lobby, conference rooms, 40 workstations, 100% DG backup, and basement parking.',
        purpose: 'lease',
        category: 'Commercial',
        subcategory: 'Office Space',
        propertyType: 'Office Space',
        status: 'ready_to_move',
        transactionType: 'new',
        approvalStatus: 'APPROVED',
        isVerified: true,
        isFeatured: true,
        isDemoData: true,
        location: {
          country: 'India',
          state: 'Chandigarh',
          city: 'Chandigarh',
          locality: 'Rajiv Gandhi IT Park',
          sector: 'IT Park',
          pincode: '160101',
          address: 'Level 3, Tech Plaza, Rajiv Gandhi IT Park, Chandigarh',
          landmark: 'Opposite Infosys Campus',
          lat: 30.7278,
          lng: 76.8432,
        },
        area: {
          totalSize: 3600,
          sizeUnit: 'Square Feet',
          builtUpArea: 3600,
          builtUpUnit: 'Square Feet',
          carpetArea: 2950,
          carpetUnit: 'Square Feet',
        },
        configuration: {
          floorNumber: 3,
          totalFloors: 6,
          parking: '6 Reserved Basement Slots',
          furnishingStatus: 'Fully Furnished',
          propertyAge: '1 - 5 Years',
          facingDirection: 'East',
          cabins: 4,
          workstations: 40,
          washrooms: 3,
        },
        amenities: ['Lift', 'Security', 'CCTV', 'Power Backup', 'Parking', 'Water Supply'],
        nearbyLocations: ['Highway', 'Railway Station', 'Airport', 'Hospital'],
        pricing: {
          expectedPrice: 270000,
          pricePerSqFt: 75,
          negotiable: true,
          maintenanceCharges: 28000,
          securityDeposit: 810000,
        },
        media: {
          images: [{ url: DEMO_IMAGES.commercial, caption: 'Commercial Plaza (Demo Image)', isCover: true, order: 0 }],
        },
        contact: {
          name: 'Tricity Estates Advisory (Demo)',
          mobile: '+91 98150 44556',
          whatsapp: '+91 98150 44556',
          email: 'agent.demo@trimaanrealestate.in',
          posterType: 'Agent',
          showContactNumber: true,
        },
        ownerId: demoAgent._id,
        viewsCount: 184,
      },
      {
        propertyCode: 'TRM-2026-1005',
        slug: 'commercial-shop-showroom-mohali-sector-68',
        title: 'Main Boulevard Commercial Showroom Shop in Sector 68, Mohali (Demo Listing)',
        description:
          'Demo sample listing: Ground-floor double-height retail showroom space in Sector 68 commercial belt with high frontage visibility, ample customer parking, and heavy footfall.',
        purpose: 'sell',
        category: 'Commercial',
        subcategory: 'Shop',
        propertyType: 'Commercial Shop',
        status: 'ready_to_move',
        transactionType: 'resale',
        approvalStatus: 'APPROVED',
        isVerified: true,
        isFeatured: false,
        isDemoData: true,
        location: {
          country: 'India',
          state: 'Punjab',
          city: 'Mohali',
          locality: 'Sector 68',
          sector: 'Sector 68',
          pincode: '160062',
          address: 'SCO 19, Ground Floor, Sector 68, Mohali',
          landmark: 'Near Kumbra Chowk',
          lat: 30.6918,
          lng: 76.7276,
        },
        area: {
          totalSize: 1150,
          sizeUnit: 'Square Feet',
          builtUpArea: 1150,
          builtUpUnit: 'Square Feet',
          carpetArea: 980,
          carpetUnit: 'Square Feet',
        },
        configuration: {
          floorNumber: 0,
          totalFloors: 3,
          parking: 'Public Market Parking',
          furnishingStatus: 'Unfurnished',
          propertyAge: '5 - 10 Years',
          facingDirection: 'South-East',
          washrooms: 1,
        },
        amenities: ['Security', 'CCTV', 'Parking', 'Water Supply'],
        nearbyLocations: ['Market', 'Bus Stand', 'Hospital', 'Highway'],
        pricing: {
          expectedPrice: 18500000,
          pricePerSqFt: 16086,
          negotiable: true,
        },
        media: {
          images: [{ url: DEMO_IMAGES.commercial, caption: 'Retail Frontage (Demo Image)', isCover: true, order: 0 }],
        },
        contact: {
          name: 'Demo Property Owner',
          mobile: '+91 98150 11223',
          whatsapp: '+91 98150 11223',
          email: 'seller.demo@trimaanrealestate.in',
          posterType: 'Owner',
          showContactNumber: true,
        },
        ownerId: demoSeller._id,
        viewsCount: 77,
      },
      {
        propertyCode: 'TRM-2026-1006',
        slug: 'independent-house-in-panchkula-sector-20',
        title: '3 BHK Independent House Kothi in Sector 20, Panchkula (Demo Listing)',
        description:
          'Demo sample listing: Peaceful single-family independent house located on a 40-feet sector road with renovated granite kitchen, front veranda, and walking distance to parks and schools.',
        purpose: 'sell',
        category: 'Residential',
        subcategory: 'Independent House',
        propertyType: 'Independent House',
        status: 'ready_to_move',
        transactionType: 'resale',
        approvalStatus: 'APPROVED',
        isVerified: true,
        isFeatured: true,
        isDemoData: true,
        location: {
          country: 'India',
          state: 'Haryana',
          city: 'Panchkula',
          locality: 'Sector 20',
          sector: 'Sector 20',
          pincode: '134117',
          address: 'House 442, Sector 20, Panchkula, Haryana',
          landmark: 'Near Sector 20 Central Park',
          lat: 30.674,
          lng: 76.8542,
        },
        area: {
          totalSize: 2250,
          sizeUnit: 'Square Feet',
          builtUpArea: 2250,
          builtUpUnit: 'Square Feet',
          plotArea: 250,
          plotUnit: 'Square Yard',
        },
        configuration: {
          bhk: 3,
          bedrooms: 3,
          bathrooms: 3,
          balconies: 2,
          kitchen: 1,
          livingRoom: 1,
          floorNumber: 0,
          totalFloors: 2,
          parking: '2 Car Driveway',
          furnishingStatus: 'Semi-Furnished',
          propertyAge: '5 - 10 Years',
          facingDirection: 'North-East',
        },
        amenities: ['Garden', 'Parking', 'Water Supply', 'Power Backup'],
        nearbyLocations: ['Park', 'School', 'Market', 'Hospital', 'Highway'],
        pricing: {
          expectedPrice: 24500000,
          pricePerSqFt: 10888,
          negotiable: true,
        },
        media: {
          images: [{ url: DEMO_IMAGES.villa, caption: 'House Exterior (Demo Image)', isCover: true, order: 0 }],
        },
        contact: {
          name: 'Demo Property Owner',
          mobile: '+91 98150 11223',
          whatsapp: '+91 98150 11223',
          email: 'seller.demo@trimaanrealestate.in',
          posterType: 'Owner',
          showContactNumber: true,
        },
        ownerId: demoSeller._id,
        viewsCount: 112,
      },
      {
        propertyCode: 'TRM-2026-1007',
        slug: 'residential-plot-in-kharar-sunny-enclave',
        title: '200 Sq. Yard Gated Residential Plot in Sunny Enclave, Kharar (Demo Listing)',
        description:
          'Demo sample listing: Clear-title residential corner plot in a developed gated pocket of Sunny Enclave with wide paved internal roads, underground electricity, and park access.',
        purpose: 'sell',
        category: 'Residential',
        subcategory: 'Residential Plot',
        propertyType: 'Residential Plot',
        status: 'ready_to_move',
        transactionType: 'new',
        approvalStatus: 'APPROVED',
        isVerified: true,
        isFeatured: false,
        isDemoData: true,
        location: {
          country: 'India',
          state: 'Punjab',
          city: 'Kharar',
          locality: 'Sunny Enclave',
          sector: 'Sector 125',
          pincode: '140301',
          address: 'Plot 88, Sector 125, Sunny Enclave, Kharar',
          landmark: 'Near Chandigarh-Kharar Highway',
          lat: 30.7421,
          lng: 76.6634,
        },
        area: {
          totalSize: 200,
          sizeUnit: 'Square Yard',
          plotArea: 200,
          plotUnit: 'Square Yard',
        },
        configuration: {
          facingDirection: 'East',
          dimensions: '30 ft x 60 ft',
          roadAccess: '40 ft Paved Sector Road',
        },
        amenities: ['Gated Community', 'Security', 'Park', 'Water Supply'],
        nearbyLocations: ['Highway', 'School', 'Market', 'Hospital'],
        pricing: {
          expectedPrice: 9200000,
          pricePerSqFt: 5111,
          negotiable: true,
          bookingAmount: 500000,
        },
        media: {
          images: [{ url: DEMO_IMAGES.plot, caption: 'Township Plot View (Demo Image)', isCover: true, order: 0 }],
        },
        contact: {
          name: 'Trimaan Urban Developers (Demo)',
          mobile: '+91 98150 77889',
          whatsapp: '+91 98150 77889',
          email: 'builder.demo@trimaanrealestate.in',
          posterType: 'Builder',
          showContactNumber: true,
        },
        ownerId: demoBuilder._id,
        viewsCount: 89,
      },
      {
        propertyCode: 'TRM-2026-1008',
        slug: 'agricultural-land-in-patiala-nabha-road',
        title: '5 Acre Irrigated Agricultural Land on Nabha Road, Patiala (Demo Listing)',
        description:
          'Demo sample listing: Prime fertile multi-crop agricultural farmland with tubewell irrigation, canal proximity, and direct tarred rural road frontage 15 minutes from Patiala city.',
        purpose: 'sell',
        category: 'Agricultural',
        subcategory: 'Agricultural Land',
        propertyType: 'Agricultural Land',
        status: 'ready_to_move',
        transactionType: 'resale',
        approvalStatus: 'APPROVED',
        isVerified: true,
        isFeatured: false,
        isDemoData: true,
        location: {
          country: 'India',
          state: 'Punjab',
          city: 'Patiala',
          locality: 'Nabha Road',
          sector: 'Rural Belt',
          pincode: '147001',
          address: 'Khasra 412/2, Nabha Road Belt, Patiala, Punjab',
          landmark: 'Near State Highway 12A',
          lat: 30.344,
          lng: 76.318,
        },
        area: {
          totalSize: 5,
          sizeUnit: 'Acre',
          plotArea: 5,
          plotUnit: 'Acre',
        },
        configuration: {
          waterAvailability: 'Borewell + Canal Irrigation',
          roadAccess: '33 ft Tarred Link Road',
          facingDirection: 'South',
        },
        amenities: ['Water Supply'],
        nearbyLocations: ['Highway', 'Market'],
        pricing: {
          expectedPrice: 22500000,
          negotiable: true,
        },
        media: {
          images: [{ url: DEMO_IMAGES.agri, caption: 'Irrigated Farmland (Demo Image)', isCover: true, order: 0 }],
        },
        contact: {
          name: 'Tricity Estates Advisory (Demo)',
          mobile: '+91 98150 44556',
          whatsapp: '+91 98150 44556',
          email: 'agent.demo@trimaanrealestate.in',
          posterType: 'Agent',
          showContactNumber: true,
        },
        ownerId: demoAgent._id,
        viewsCount: 64,
      },
      {
        propertyCode: 'TRM-2026-1009',
        slug: '3-bhk-penthouse-mohali-sector-82',
        title: '3 BHK Under-Construction Sky Residence in Sector 82, Mohali (Demo Listing)',
        description:
          'Demo sample listing: Contemporary high-rise residential tower near IT City Mohali with clubhouse access, rainwater harvesting, double-glazed windows, and RERA-registered timeline.',
        purpose: 'sell',
        category: 'Residential',
        subcategory: 'Apartment',
        propertyType: '3 BHK Flat',
        status: 'under_construction',
        transactionType: 'new',
        approvalStatus: 'APPROVED',
        isVerified: true,
        isFeatured: false,
        isDemoData: true,
        location: {
          country: 'India',
          state: 'Punjab',
          city: 'Mohali',
          locality: 'Sector 82 JLPL',
          sector: 'Sector 82',
          pincode: '140308',
          address: 'Trimaan Heights, Sector 82, Mohali',
          landmark: 'Near Amity University Mohali',
          lat: 30.6595,
          lng: 76.7267,
        },
        area: {
          totalSize: 1980,
          sizeUnit: 'Square Feet',
          builtUpArea: 1980,
          builtUpUnit: 'Square Feet',
          carpetArea: 1510,
          carpetUnit: 'Square Feet',
        },
        configuration: {
          bhk: 3,
          bedrooms: 3,
          bathrooms: 3,
          balconies: 3,
          floorNumber: 9,
          totalFloors: 18,
          parking: '1 Basement Parking',
          furnishingStatus: 'Unfurnished',
          facingDirection: 'North-West',
          constructionStatus: 'Under Construction',
          possessionDate: 'Dec 2027',
        },
        amenities: ['Swimming Pool', 'Gym', 'Lift', 'Security', 'CCTV', 'Power Backup', 'Clubhouse', 'Rainwater Harvesting'],
        nearbyLocations: ['Airport', 'Highway', 'School', 'Hospital'],
        pricing: {
          expectedPrice: 11200000,
          pricePerSqFt: 5656,
          negotiable: false,
          bookingAmount: 300000,
        },
        media: {
          images: [{ url: DEMO_IMAGES.hero, caption: 'Project Architecture (Demo Image)', isCover: true, order: 0 }],
        },
        contact: {
          name: 'Trimaan Urban Developers (Demo)',
          mobile: '+91 98150 77889',
          whatsapp: '+91 98150 77889',
          email: 'builder.demo@trimaanrealestate.in',
          posterType: 'Builder',
          showContactNumber: true,
        },
        ownerId: demoBuilder._id,
        viewsCount: 151,
      },
      {
        propertyCode: 'TRM-2026-1010',
        slug: '2-bhk-flat-for-rent-zirakpur-dhakoli',
        title: '2 BHK Semi-Furnished Apartment for Rent in Dhakoli, Zirakpur (Demo Listing)',
        description:
          'Demo sample listing: Bright 2 BHK family apartment in gated Dhakoli society with 24x7 security, children play area, elevator, and easy connectivity to Panchkula and Chandigarh.',
        purpose: 'rent',
        category: 'Residential',
        subcategory: 'Flat',
        propertyType: '2 BHK Flat',
        status: 'ready_to_move',
        transactionType: 'resale',
        approvalStatus: 'APPROVED',
        isVerified: false,
        isFeatured: false,
        isDemoData: true,
        location: {
          country: 'India',
          state: 'Punjab',
          city: 'Zirakpur',
          locality: 'Dhakoli',
          sector: 'Dhakoli',
          pincode: '160104',
          address: 'Flat 302, Pinewood Enclave, Dhakoli, Zirakpur',
          landmark: 'Near K-Area Light Point',
          lat: 30.6542,
          lng: 76.841,
        },
        area: {
          totalSize: 1180,
          sizeUnit: 'Square Feet',
          builtUpArea: 1180,
          builtUpUnit: 'Square Feet',
          carpetArea: 960,
          carpetUnit: 'Square Feet',
        },
        configuration: {
          bhk: 2,
          bedrooms: 2,
          bathrooms: 2,
          balconies: 2,
          floorNumber: 3,
          totalFloors: 7,
          parking: '1 Covered Parking',
          furnishingStatus: 'Semi-Furnished',
          propertyAge: '1 - 5 Years',
          facingDirection: 'East',
        },
        amenities: ['Lift', 'Security', 'Power Backup', "Children's Play Area", 'Parking'],
        nearbyLocations: ['Market', 'School', 'Hospital', 'Railway Station'],
        pricing: {
          expectedPrice: 21000,
          negotiable: true,
          maintenanceCharges: 1800,
          securityDeposit: 21000,
        },
        media: {
          images: [{ url: DEMO_IMAGES.apartment, caption: 'Apartment Interior (Demo Image)', isCover: true, order: 0 }],
        },
        contact: {
          name: 'Demo Property Owner',
          mobile: '+91 98150 11223',
          whatsapp: '+91 98150 11223',
          email: 'seller.demo@trimaanrealestate.in',
          posterType: 'Owner',
          showContactNumber: true,
        },
        ownerId: demoSeller._id,
        viewsCount: 53,
      },
      {
        propertyCode: 'TRM-2026-1011',
        slug: 'pending-review-independent-kothi-patiala',
        title: '3 BHK Independent Kothi in Urban Estate Phase 2, Patiala (Pending Demo)',
        description:
          'Demo sample pending submission: Submitted by demo owner to illustrate the admin approval queue before public visibility.',
        purpose: 'sell',
        category: 'Residential',
        subcategory: 'Kothi',
        propertyType: 'Independent House',
        status: 'ready_to_move',
        transactionType: 'resale',
        approvalStatus: 'PENDING',
        isVerified: false,
        isFeatured: false,
        isDemoData: true,
        location: {
          country: 'India',
          state: 'Punjab',
          city: 'Patiala',
          locality: 'Urban Estate Phase 2',
          sector: 'Phase 2',
          pincode: '147002',
          address: 'House 219, Urban Estate Phase 2, Patiala',
          landmark: 'Near Punjabi University Gate',
          lat: 30.3489,
          lng: 76.4352,
        },
        area: {
          totalSize: 2000,
          sizeUnit: 'Square Feet',
          plotArea: 225,
          plotUnit: 'Square Yard',
        },
        configuration: {
          bhk: 3,
          bedrooms: 3,
          bathrooms: 3,
          balconies: 2,
          floorNumber: 0,
          totalFloors: 2,
          parking: '2 Car Parking',
          furnishingStatus: 'Semi-Furnished',
          facingDirection: 'North',
        },
        amenities: ['Garden', 'Parking', 'Water Supply'],
        nearbyLocations: ['School', 'Market', 'Highway'],
        pricing: {
          expectedPrice: 13800000,
          negotiable: true,
        },
        media: {
          images: [{ url: DEMO_IMAGES.villa, caption: 'Pending Kothi (Demo Image)', isCover: true, order: 0 }],
        },
        contact: {
          name: 'Demo Property Owner',
          mobile: '+91 98150 11223',
          whatsapp: '+91 98150 11223',
          email: 'seller.demo@trimaanrealestate.in',
          posterType: 'Owner',
          showContactNumber: true,
        },
        ownerId: demoSeller._id,
        viewsCount: 0,
      },
    ];

    const createdProps = await Property.insertMany(demoProperties);

    // Seed sample inquiry & visit for dashboards
    const firstProp = createdProps[0];
    await Inquiry.create({
      propertyId: firstProp._id,
      propertyTitle: firstProp.title,
      propertyCode: firstProp.propertyCode,
      sellerId: firstProp.ownerId,
      buyerId: demoBuyer._id,
      buyerName: demoBuyer.name,
      buyerEmail: demoBuyer.email,
      buyerPhone: demoBuyer.phone,
      buyerWhatsapp: demoBuyer.whatsapp,
      message: 'Interested in scheduling a weekend family visit and reviewing payment schedule.',
      inquiryType: 'inquiry',
      status: 'New',
    });

    await SiteVisit.create({
      propertyId: firstProp._id,
      propertyTitle: firstProp.title,
      propertyCode: firstProp.propertyCode,
      buyerId: demoBuyer._id,
      sellerId: firstProp.ownerId,
      visitorName: demoBuyer.name,
      visitorPhone: demoBuyer.phone,
      visitorEmail: demoBuyer.email,
      preferredDate: '2026-11-20',
      preferredTime: '11:00 AM',
      notes: 'Would like to inspect sunlight orientation and parking bay.',
      status: 'Requested',
    });

    await Notification.create([
      {
        userId: adminUser._id,
        title: 'Pending Property Awaiting Review',
        message: 'TRM-2026-1011 in Urban Estate Phase 2, Patiala is awaiting admin approval.',
        type: 'property',
        link: '/admin',
      },
      {
        userId: demoBuilder._id,
        title: 'New Buyer Inquiry Received',
        message: `Demo Home Buyer inquired about ${firstProp.propertyCode}.`,
        type: 'inquiry',
        link: '/dashboard/partner',
      },
    ]);
  }

  // 7. Real Estate Insights / Blog Posts
  const blogCount = await BlogPost.countDocuments();
  if (blogCount === 0) {
    await BlogPost.insertMany([
      {
        title: 'Understanding RERA Registration & Title Verification in Punjab and Chandigarh',
        slug: 'rera-registration-title-verification-punjab-chandigarh',
        excerpt:
          'Key documents every homebuyer should verify—from RERA registration numbers and jamabandi land records to completion certificates.',
        content:
          'Before committing booking capital in Mohali, Zirakpur, or Kharar, verify the project RERA number on the official Punjab RERA portal, review the approved layout plan from GMADA or MC, and inspect clear chain-of-title mutation records.',
        category: 'Legal & Compliance',
        coverImage: DEMO_IMAGES.hero,
        authorName: 'Trimaan Research Desk',
        readTime: '6 min read',
        isPublished: true,
      },
      {
        title: 'Mohali Aerocity & Sector 82 Corridor: Commercial & Residential Growth Drivers',
        slug: 'mohali-aerocity-sector-82-growth-drivers',
        excerpt:
          'How PR-7 Airport Ring Road connectivity and expanding IT campuses are shaping residential demand across South Mohali.',
        content:
          'Improved connectivity via the 200-ft PR-7 Airport Road and proximity to Chandigarh International Airport have made Aerocity, IT City, and Sector 82 focal corridors for plotted developments, independent villas, and Grade-A office spaces.',
        category: 'Market Insights',
        coverImage: DEMO_IMAGES.commercial,
        authorName: 'Trimaan Research Desk',
        readTime: '5 min read',
        isPublished: true,
      },
      {
        title: 'Checklist for Evaluating Agricultural & Farm Land in Punjab',
        slug: 'checklist-evaluating-agricultural-land-punjab',
        excerpt:
          'What to check regarding khasra boundaries, tubewell water rights, canal access, and link-road frontage before acquiring farmland.',
        content:
          'Evaluating agricultural parcels around Patiala, Nabha, and Kharar requires reviewing revenue fard records, confirming clear 22-to-33 ft road access, verifying electricity connections for irrigation motors, and testing soil drainage.',
        category: 'Land Advisory',
        coverImage: DEMO_IMAGES.agri,
        authorName: 'Trimaan Research Desk',
        readTime: '4 min read',
        isPublished: true,
      },
    ]);
  }

  await seedTestimonialsIfEmpty();

  console.log('[Seed] Trimaan Real Estate dataset ready.');
}

async function seedTestimonialsIfEmpty(): Promise<void> {
  const testimonialCount = await Testimonial.countDocuments();
  if (testimonialCount >= 32) return;

  const seedTestimonials = [
    {
      name: 'Gurpreet Singh Gill',
      role: 'Home Buyer',
      city: 'Mohali, Punjab',
      propertyType: '3 BHK Luxury Flat · Aerocity',
      rating: 5,
      quote:
        'Every detail on the Trimaan listing—from RERA registration to super built-up area and site-visit coordination—matched what we saw on ground. We shortlisted three flats in Aerocity, compared them side-by-side, and closed smoothly within three weeks.',
      order: 1,
    },
    {
      name: 'Ananya & Rohit Sharma',
      role: 'Villa Buyers',
      city: 'Zirakpur, Punjab',
      propertyType: '4 BHK Independent Villa · VIP Road',
      rating: 5,
      quote:
        'Moving from Delhi to Chandigarh Tricity felt overwhelming until we connected with Trimaan Real Estate And Developer. Their advisory team arranged back-to-back verified visits and walked us through every title document transparently.',
      order: 2,
    },
    {
      name: 'Harjinder Kaur Sandhu',
      role: 'Property Seller',
      city: 'Panchkula, Haryana',
      propertyType: 'Independent Kothi · Sector 20',
      rating: 5,
      quote:
        'Listing our family kothi through the 9-step workflow took less than ten minutes, and admin verification gave buyers immediate confidence. We received genuine inquiries and scheduled confirmed visits right from the seller dashboard.',
      order: 3,
    },
    {
      name: 'Vikramaditya Mehta',
      role: 'Commercial Investor',
      city: 'Chandigarh',
      propertyType: 'IT Office & Retail Showroom · Mohali Sector 68',
      rating: 5,
      quote:
        'Finding Grade-A commercial space with clear parking ratios and realistic rental yield data is rare. Trimaan gave us verified specs upfront and connected us directly with the builder representative without wasted site trips.',
      order: 4,
    },
    {
      name: 'Rajdeep Singh Brar',
      role: 'NRI Investor',
      city: 'Dubai, UAE',
      propertyType: 'Investment Apartment · Dubai Marina & Mohali Plot',
      rating: 5,
      quote:
        'As an investor splitting time between Punjab and Dubai, having one advisory platform that covers both Tricity plots and Dubai residential opportunities with clear communication over WhatsApp made decision-making effortless.',
      order: 5,
    },
    {
      name: 'Manpreet Singh Dhaliwal',
      role: 'Land Buyer',
      city: 'Patiala, Punjab',
      propertyType: 'Agricultural & Farmhouse Land',
      rating: 4,
      quote:
        'Trimaan helped us evaluate road frontage, water availability, and revenue fard details across multiple parcels near Patiala before finalizing our purchase. Honest guidance from start to registration.',
      order: 6,
    },
    {
      name: 'Simranjeet Kaur Bains',
      role: 'Home Buyer',
      city: 'Mohali, Punjab',
      propertyType: '3 BHK Builder Floor · Sector 70',
      rating: 5,
      quote:
        'Comparing price per square foot and carpet area across four builder floors on Trimaan saved us over ₹8 lakh in negotiation. The property verification tag gave our bank loan approval complete peace of mind.',
      order: 7,
    },
    {
      name: 'Arjun & Meera Kapoor',
      role: 'Tenants',
      city: 'Chandigarh',
      propertyType: '3 BHK Furnished Apartment · Sector 44',
      rating: 5,
      quote:
        'We relocated to Chandigarh for a hospital fellowship and found a verified, move-in-ready Sector 44 flat within 48 hours. Direct owner contact and accurate interior photos meant zero surprises during our visit.',
      order: 8,
    },
    {
      name: 'Col. Jaswant Singh Grewal',
      role: 'Plot Buyer',
      city: 'New Chandigarh, Punjab',
      propertyType: '250 Sq. Yard Residential Plot · Mullanpur',
      rating: 5,
      quote:
        'Trimaan’s local team understood GMADA sector layouts thoroughly. They shared clear corner plot options near MediCity and coordinated a seamless meeting with the original allottee.',
      order: 9,
    },
    {
      name: 'Neha Verma',
      role: 'Tenant',
      city: 'Zirakpur, Punjab',
      propertyType: '2 BHK Semi-Furnished Flat · Dhakoli',
      rating: 5,
      quote:
        'As a working professional commuting to IT Park, I needed a safe gated society near PR-7. Using Trimaan’s filter and WhatsApp inquiry feature, I scheduled two visits on Saturday and signed my lease by Monday.',
      order: 10,
    },
    {
      name: 'Sukhbir Singh Sidhu',
      role: 'Property Seller',
      city: 'Mohali, Punjab',
      propertyType: '200 Sq. Yard Plot · Sector 82',
      rating: 5,
      quote:
        'Instead of fielding endless cold calls, Trimaan connected me only with serious buyers who had already reviewed plot dimensions and pricing online. Sold my Sector 82 parcel smoothly at fair market value.',
      order: 11,
    },
    {
      name: 'Dr. Prabhjot Singh Chahal',
      role: 'Commercial Buyer',
      city: 'Patiala, Punjab',
      propertyType: 'Clinic & Diagnostic Space · Leela Bhawan',
      rating: 5,
      quote:
        'Setting up a multi-chair dental clinic required ground-floor access and reliable parking. Trimaan shortlisted three compliant commercial units in Patiala and guided our lease-to-buy paperwork cleanly.',
      order: 12,
    },
    {
      name: 'Tariq Al Mansoori',
      role: 'Commercial Investor',
      city: 'Dubai, UAE',
      propertyType: 'Business Bay Office Suite',
      rating: 5,
      quote:
        'Working with Trimaan Real Estate And Developer on a Business Bay office acquisition was remarkably smooth. Their cross-border advisory desk explained ROI benchmarks and handover schedules with total clarity.',
      order: 13,
    },
    {
      name: 'Kiranpal & Devinder Virk',
      role: 'Home Buyers',
      city: 'Kharar, Punjab',
      propertyType: '3 BHK Independent Villa · Sunny Enclave',
      rating: 5,
      quote:
        'We loved how transparent the maintenance charges, registry status, and road width details were on every Sunny Enclave listing. Trimaan’s advisor stayed with us from the very first site visit until key handover.',
      order: 14,
    },
    {
      name: 'Nikhil Malhotra',
      role: 'Commercial Tenant',
      city: 'Mohali, Punjab',
      propertyType: '3,200 Sq.Ft. Software Office · IT City',
      rating: 5,
      quote:
        'Expanding our 35-person engineering team meant finding plug-and-play workstations fast. Trimaan’s commercial listings clearly listed cabin counts, workstations, and power backup capacity right upfront.',
      order: 15,
    },
    {
      name: 'Balwinder Kaur Mann',
      role: 'Property Seller',
      city: 'Chandigarh',
      propertyType: 'Independent Floor · Sector 35',
      rating: 5,
      quote:
        'We appreciated the disciplined moderation process on Trimaan. Because our Sector 35 floor underwent verification before publishing, every buyer inquiry we received was genuine and well-informed.',
      order: 16,
    },
    {
      name: 'Rishabh Bansal',
      role: 'Plot Investor',
      city: 'Zirakpur, Punjab',
      propertyType: 'Commercial SCO Plot · Ambala Highway',
      rating: 4,
      quote:
        'Great market depth on highway-facing commercial plots around Zirakpur. The side-by-side comparison table made evaluating frontage width and price per sq.ft. across three projects effortless.',
      order: 17,
    },
    {
      name: 'Aisha Khan',
      role: 'NRI Investor',
      city: 'Dubai, UAE',
      propertyType: '2 BHK Waterfront Residence · Dubai Marina',
      rating: 5,
      quote:
        'Trimaan’s team provided video walkthroughs, developer track records, and clear payment milestones for my Dubai Marina investment. Responsive, courteous, and zero high-pressure sales tactics.',
      order: 18,
    },
    {
      name: 'Pankaj & Ritu Aggarwal',
      role: 'Home Buyers',
      city: 'Panchkula, Haryana',
      propertyType: '4 BHK Luxury Apartment · Sector 12A',
      rating: 5,
      quote:
        'Finding a spacious family apartment near Sector 12A schools took months until we used Trimaan. Their verified floor plans and nearby landmark breakdowns saved our weekends.',
      order: 19,
    },
    {
      name: 'Harpreet Singh Bajwa',
      role: 'Land Buyer',
      city: 'Mohali, Punjab',
      propertyType: '5 Acre Agricultural Estate · Banur-Mohali Belt',
      rating: 5,
      quote:
        'Agricultural transactions demand deep due diligence. Trimaan’s land advisory desk verified link-road access, tubewell bore status, and clear mutation records before we signed the agreement.',
      order: 20,
    },
    {
      name: 'Sonia & Vivek Tandon',
      role: 'Home Buyers',
      city: 'Zirakpur, Punjab',
      propertyType: '3 BHK Corner Flat · PR-7 Airport Road',
      rating: 5,
      quote:
        'Everything from scheduling our Sunday morning site visit to comparing amenities like clubhouse and dual parking bays was super intuitive. Proud homeowners in Zirakpur now!',
      order: 21,
    },
    {
      name: 'Gurbachan Singh Aulakh',
      role: 'Property Seller',
      city: 'Patiala, Punjab',
      propertyType: 'Independent House · Urban Estate Phase 2',
      rating: 5,
      quote:
        'Even from Canada, managing inquiries for our Patiala house through Trimaan was straightforward. Timely email alerts and clear visitor logs kept the entire sale transparent.',
      order: 22,
    },
    {
      name: 'Ritika Joshi',
      role: 'Tenant',
      city: 'Mohali, Punjab',
      propertyType: '1 BHK Studio · Phase 5, Sector 59',
      rating: 5,
      quote:
        'Found a clean, safe studio near Phase 5 market within two days of landing in Mohali. Trimaan’s verified contact details helped me talk straight to the owner without brokerage confusion.',
      order: 23,
    },
    {
      name: 'Deepak & Pooja Jindal',
      role: 'Commercial Buyers',
      city: 'Chandigarh',
      propertyType: 'Retail Showroom · Sector 22',
      rating: 5,
      quote:
        'Trimaan helped our family retail brand acquire an established showroom unit with steady footfall. Their structured pricing breakdown and transparent history logs stood out immediately.',
      order: 24,
    },
    {
      name: 'Navjot Singh Cheema',
      role: 'Plot Buyer',
      city: 'Kharar, Punjab',
      propertyType: '150 Sq. Yard Gated Plot · Gillco Valley',
      rating: 5,
      quote:
        'As first-time plot buyers, we had dozens of questions about registry charges and possession timelines. Trimaan’s advisors answered patiently and guided us to a great east-facing corner plot.',
      order: 25,
    },
    {
      name: 'Farhan Siddiqui',
      role: 'NRI Investor',
      city: 'Dubai, UAE',
      propertyType: '1 BHK High-Yield Apartment · Downtown Dubai',
      rating: 5,
      quote:
        'Impressed by the professionalism of Trimaan Real Estate And Developer. They compared service charges, projected rental yields, and handover timelines across Downtown Dubai and Business Bay clearly.',
      order: 26,
    },
    {
      name: 'Amritpal Kaur Dhillon',
      role: 'Home Buyer',
      city: 'Panchkula, Haryana',
      propertyType: '3 BHK Ground Floor · Sector 15',
      rating: 5,
      quote:
        'My parents needed a ground-floor home close to Sector 15 park and medical facilities. Trimaan’s map view and landmark filter pinpointed the ideal property right away.',
      order: 27,
    },
    {
      name: 'Karanvir Singh Sohal',
      role: 'Builder Partner',
      city: 'Mohali, Punjab',
      propertyType: 'Boutique Residential Project · Sector 91',
      rating: 5,
      quote:
        'Partnering with Trimaan gave our Sector 91 builder floors tremendous visibility among genuine Tricity buyers. The partner lead CRM and site-visit tracker keep our sales team organized.',
      order: 28,
    },
    {
      name: 'Shruti & Aditya Nair',
      role: 'Home Buyers',
      city: 'Mohali, Punjab',
      propertyType: '3 BHK Park-Facing Apartment · Sector 66',
      rating: 4,
      quote:
        'The side-by-side comparison tool made it easy for both of us to agree on our Sector 66 apartment—checking balconies, parking, and maintenance side-by-side saved days of debate.',
      order: 29,
    },
    {
      name: 'Rajinder Kumar Sharma',
      role: 'Commercial Investor',
      city: 'Zirakpur, Punjab',
      propertyType: 'Warehouse & Logistics Unit · Patiala Road',
      rating: 5,
      quote:
        'Trimaan isn’t just for homes—we sourced a 6,500 sq.ft. highway-touch warehouse on Patiala Road with proper loading access and clear commercial zoning.',
      order: 30,
    },
    {
      name: 'Jaskaran Singh Randhawa',
      role: 'NRI Investor',
      city: 'Mohali, Punjab',
      propertyType: 'Dual Portfolio · Aerocity Plot & Dubai JVC Flat',
      rating: 5,
      quote:
        'Managing investments across Punjab and Dubai with one trusted team is a huge relief. Trimaan’s Mohali Phase 5 office coordinated everything seamlessly during my brief visit to India.',
      order: 31,
    },
    {
      name: 'Meenakshi & Saurabh Gupta',
      role: 'Property Sellers',
      city: 'Panchkula, Haryana',
      propertyType: '2 BHK Corner Flat · Peer Muchalla / Panchkula Border',
      rating: 5,
      quote:
        'We uploaded photos directly from our phone, received admin approval the same afternoon, and closed with a verified cash buyer within ten days. Couldn’t ask for a cleaner experience.',
      order: 32,
    },
  ];

  const existing = await Testimonial.find().select('name').lean();
  const existingNames = new Set(existing.map((t) => t.name));

  const missing = seedTestimonials
    .filter((t) => !existingNames.has(t.name))
    .map((t) => ({
      ...t,
      isApproved: true,
      isDemoData: true,
    }));

  if (missing.length > 0) {
    await Testimonial.insertMany(missing);
  }
}
