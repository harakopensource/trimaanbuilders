import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Property, PropertyView, PropertyReport, User, Notification } from '../models/index.ts';
import { AuthedRequest, optionalAuth, requireAuth } from '../middleware/auth.ts';
import { sendEmailNotification } from '../services/email.ts';

const router = Router();

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
    .slice(0, 70);
}

async function generateUniquePropertyCode(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await Property.countDocuments();
  let num = 1001 + count;
  while (await Property.exists({ propertyCode: `TRM-${year}-${num}` })) {
    num += 1;
  }
  return `TRM-${year}-${num}`;
}

async function generateUniqueSlug(title: string, city: string): Promise<string> {
  const base = slugify(`${title}-${city}`) || 'property';
  let candidate = base;
  let i = 1;
  while (await Property.exists({ slug: candidate })) {
    candidate = `${base}-${i}`;
    i += 1;
  }
  return candidate;
}

// Public Search & Filter (ONLY APPROVED properties)
router.get('/', async (req: Request, res: Response) => {
  try {
    const {
      q,
      purpose,
      category,
      subcategory,
      city,
      state,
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
      bathrooms,
      balconies,
      parking,
      propertyAge,
      facing,
      floorNumber,
      amenities,
      featured,
      sort = 'latest',
      page = '1',
      limit = '12',
    } = req.query as Record<string, string>;

    const filter: Record<string, any> = {
      approvalStatus: 'APPROVED',
    };

    if (purpose && purpose !== 'all') filter.purpose = purpose.toLowerCase();
    if (category && category !== 'all') filter.category = new RegExp(`^${category}$`, 'i');
    if (subcategory && subcategory !== 'all') filter.subcategory = new RegExp(subcategory, 'i');
    if (city) filter['location.city'] = new RegExp(city, 'i');
    if (state) filter['location.state'] = new RegExp(state, 'i');
    if (locality) filter['location.locality'] = new RegExp(locality, 'i');
    if (sector) filter['location.sector'] = new RegExp(sector, 'i');
    if (pincode) filter['location.pincode'] = pincode.trim();
    if (status && status !== 'all') filter.status = status;
    if (transactionType && transactionType !== 'all') filter.transactionType = transactionType;

    if (minPrice || maxPrice) {
      filter['pricing.expectedPrice'] = {};
      if (minPrice && !Number.isNaN(Number(minPrice))) {
        filter['pricing.expectedPrice'].$gte = Number(minPrice);
      }
      if (maxPrice && !Number.isNaN(Number(maxPrice))) {
        filter['pricing.expectedPrice'].$lte = Number(maxPrice);
      }
    }

    if (bhk) {
      if (bhk === '5+') {
        filter['configuration.bhk'] = { $gte: 5 };
      } else if (!Number.isNaN(Number(bhk))) {
        filter['configuration.bhk'] = Number(bhk);
      }
    }

    if (minArea || maxArea) {
      filter['area.totalSize'] = {};
      if (minArea && !Number.isNaN(Number(minArea))) filter['area.totalSize'].$gte = Number(minArea);
      if (maxArea && !Number.isNaN(Number(maxArea))) filter['area.totalSize'].$lte = Number(maxArea);
    }

    if (furnishing && furnishing !== 'all') {
      filter['configuration.furnishingStatus'] = new RegExp(`^${furnishing}$`, 'i');
    }
    if (bathrooms && !Number.isNaN(Number(bathrooms))) {
      filter['configuration.bathrooms'] = { $gte: Number(bathrooms) };
    }
    if (balconies && !Number.isNaN(Number(balconies))) {
      filter['configuration.balconies'] = { $gte: Number(balconies) };
    }
    if (parking) {
      filter['configuration.parking'] = new RegExp(parking, 'i');
    }
    if (propertyAge) {
      filter['configuration.propertyAge'] = new RegExp(propertyAge, 'i');
    }
    if (facing) {
      filter['configuration.facingDirection'] = new RegExp(`^${facing}$`, 'i');
    }
    if (floorNumber && !Number.isNaN(Number(floorNumber))) {
      filter['configuration.floorNumber'] = Number(floorNumber);
    }
    if (amenities) {
      const list = amenities.split(',').map((a) => a.trim()).filter(Boolean);
      if (list.length > 0) filter.amenities = { $all: list };
    }
    if (featured === 'true') {
      filter.isFeatured = true;
    }

    if (q && q.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { 'location.city': regex },
        { 'location.locality': regex },
        { 'location.sector': regex },
        { subcategory: regex },
        { propertyCode: regex },
      ];
    }

    let sortObj: Record<string, 1 | -1> = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { 'pricing.expectedPrice': 1 };
    else if (sort === 'price_desc') sortObj = { 'pricing.expectedPrice': -1 };
    else if (sort === 'area_asc') sortObj = { 'area.totalSize': 1 };
    else if (sort === 'featured') sortObj = { isFeatured: -1, createdAt: -1 };

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      Property.find(filter).sort(sortObj).skip(skip).limit(limitNum).lean(),
      Property.countDocuments(filter),
    ]);

    res.json({
      items,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    });
  } catch (err) {
    console.error('[Properties] Search error:', err);
    res.status(500).json({ error: 'Failed to search properties.' });
  }
});

// Fast Autocomplete Suggestions
router.get('/autocomplete', async (req: Request, res: Response) => {
  try {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) {
      res.json({ suggestions: [] });
      return;
    }
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const matches = await Property.find({
      approvalStatus: 'APPROVED',
      $or: [
        { 'location.city': regex },
        { 'location.locality': regex },
        { 'location.sector': regex },
        { title: regex },
        { subcategory: regex },
      ],
    })
      .select('title slug location.city location.locality subcategory purpose')
      .limit(8)
      .lean();

    const unique = new Map<string, { label: string; type: string; city?: string; slug?: string }>();
    for (const m of matches) {
      if (m.location?.locality && regex.test(m.location.locality)) {
        const key = `loc:${m.location.locality},${m.location.city}`;
        unique.set(key, {
          label: `${m.location.locality}, ${m.location.city}`,
          type: 'Locality',
          city: m.location.city,
        });
      }
      if (m.location?.city && regex.test(m.location.city)) {
        const key = `city:${m.location.city}`;
        unique.set(key, { label: m.location.city, type: 'City', city: m.location.city });
      }
      unique.set(`prop:${m.slug}`, {
        label: m.title,
        type: m.subcategory,
        slug: m.slug,
      });
    }

    res.json({ suggestions: Array.from(unique.values()).slice(0, 8) });
  } catch {
    res.json({ suggestions: [] });
  }
});

// Seller / Owner / Agent / Builder Listings
router.get('/my', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const statusFilter = req.query.approvalStatus as string | undefined;
    const query: Record<string, any> = { ownerId: req.user!._id };
    if (statusFilter && statusFilter !== 'ALL') {
      query.approvalStatus = statusFilter;
    }
    const items = await Property.find(query).sort({ createdAt: -1 }).lean();
    res.json({ items });
  } catch {
    res.status(500).json({ error: 'Failed to load your listings.' });
  }
});

// Property Details by ID or Slug
router.get('/:idOrSlug', optionalAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const { idOrSlug } = req.params;
    const isObjectId = mongoose.Types.ObjectId.isValid(idOrSlug);
    const property = await Property.findOne(
      isObjectId ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug }] } : { slug: idOrSlug }
    )
      .populate('ownerId', 'name role companyName companyLogo officeAddress reraNumber')
      .lean();

    if (!property) {
      res.status(404).json({ error: 'Property not found.' });
      return;
    }

    const isAdmin = req.user && ['admin', 'super_admin'].includes(req.user.role);
    const isOwner =
      req.user &&
      property.ownerId &&
      String((property.ownerId as any)._id || property.ownerId) === String(req.user._id);

    if (property.approvalStatus !== 'APPROVED' && !isAdmin && !isOwner) {
      res.status(404).json({ error: 'This listing is not publicly available.' });
      return;
    }

    // Mask contact info if owner opted out of showing contact number publicly
    const sanitized = { ...property } as any;
    if (sanitized.contact && sanitized.contact.showContactNumber === false && !isAdmin && !isOwner) {
      sanitized.contact = {
        ...sanitized.contact,
        mobile: 'Available via Inquiry',
        whatsapp: '',
        email: 'Protected',
      };
    }

    res.json({ property: sanitized });
  } catch (err) {
    console.error('[Properties] Get detail error:', err);
    res.status(500).json({ error: 'Failed to load property details.' });
  }
});

router.get('/:id/similar', async (req: Request, res: Response) => {
  try {
    const current = await Property.findById(req.params.id).lean();
    if (!current) {
      res.json({ items: [] });
      return;
    }
    const items = await Property.find({
      _id: { $ne: current._id },
      approvalStatus: 'APPROVED',
      $or: [
        { category: current.category, 'location.city': current.location.city },
        { category: current.category },
      ],
    })
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(4)
      .lean();

    res.json({ items });
  } catch {
    res.json({ items: [] });
  }
});

// Create Property (Always PENDING)
router.post('/', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const body = req.body;
    if (!body.title || !body.description || !body.location?.city || !body.pricing?.expectedPrice) {
      res.status(400).json({ error: 'Required property title, description, city, and price missing.' });
      return;
    }

    const propertyCode = await generateUniquePropertyCode();
    const slug = await generateUniqueSlug(body.title, body.location.city);

    const property = await Property.create({
      propertyCode,
      slug,
      title: body.title,
      description: body.description,
      purpose: body.purpose || 'sell',
      category: body.category || 'Residential',
      subcategory: body.subcategory || 'Apartment',
      propertyType: body.propertyType || body.subcategory || 'Apartment',
      status: body.status || 'ready_to_move',
      transactionType: body.transactionType || 'new',
      approvalStatus: 'PENDING',
      isVerified: false,
      isFeatured: false,
      isDemoData: false,
      location: {
        country: body.location.country || 'India',
        state: body.location.state || 'Punjab',
        city: body.location.city,
        locality: body.location.locality || body.location.city,
        sector: body.location.sector || '',
        pincode: body.location.pincode || '',
        address: body.location.address || `${body.location.locality}, ${body.location.city}`,
        landmark: body.location.landmark || '',
        lat: Number(body.location.lat) || 30.7046,
        lng: Number(body.location.lng) || 76.7179,
        googleMapsUrl: body.location.googleMapsUrl || '',
      },
      area: {
        totalSize: Number(body.area?.totalSize) || 1000,
        sizeUnit: body.area?.sizeUnit || 'Square Feet',
        builtUpArea: body.area?.builtUpArea ? Number(body.area.builtUpArea) : undefined,
        builtUpUnit: body.area?.builtUpUnit,
        carpetArea: body.area?.carpetArea ? Number(body.area.carpetArea) : undefined,
        carpetUnit: body.area?.carpetUnit,
        plotArea: body.area?.plotArea ? Number(body.area.plotArea) : undefined,
        plotUnit: body.area?.plotUnit,
      },
      configuration: body.configuration || {},
      amenities: Array.isArray(body.amenities) ? body.amenities : [],
      nearbyLocations: Array.isArray(body.nearbyLocations) ? body.nearbyLocations : [],
      pricing: {
        expectedPrice: Number(body.pricing.expectedPrice),
        pricePerSqFt: body.pricing.pricePerSqFt ? Number(body.pricing.pricePerSqFt) : undefined,
        negotiable: body.pricing.negotiable !== false,
        maintenanceCharges: body.pricing.maintenanceCharges
          ? Number(body.pricing.maintenanceCharges)
          : undefined,
        bookingAmount: body.pricing.bookingAmount ? Number(body.pricing.bookingAmount) : undefined,
        securityDeposit: body.pricing.securityDeposit
          ? Number(body.pricing.securityDeposit)
          : undefined,
      },
      media: {
        images: Array.isArray(body.media?.images) ? body.media.images : [],
        videoUrl: body.media?.videoUrl,
        floorPlanUrl: body.media?.floorPlanUrl,
        brochureUrl: body.media?.brochureUrl,
      },
      contact: {
        name: body.contact?.name || req.user!.name,
        mobile: body.contact?.mobile || req.user!.phone,
        whatsapp: body.contact?.whatsapp || req.user!.whatsapp || req.user!.phone,
        email: body.contact?.email || req.user!.email,
        posterType: body.contact?.posterType || 'Owner',
        showContactNumber: body.contact?.showContactNumber !== false,
      },
      ownerId: req.user!._id,
      history: [
        {
          action: 'SUBMITTED',
          actorName: req.user!.name,
          note: 'Initial submission queued for admin review.',
          timestamp: new Date(),
        },
      ],
    });

    // Notify admins & submitter
    const admins = await User.find({ role: { $in: ['admin', 'super_admin'] } }).select('_id email');
    if (admins.length > 0) {
      await Notification.insertMany(
        admins.map((adm) => ({
          userId: adm._id,
          title: 'New Property Submitted for Approval',
          message: `${property.propertyCode}: ${property.title} in ${property.location.city} requires review.`,
          type: 'property',
          link: '/admin?tab=pending',
        }))
      );
      for (const adm of admins) {
        await sendEmailNotification({
          to: adm.email,
          subject: `[Trimaan Admin] New Pending Listing ${property.propertyCode}`,
          html: `<p>Property <strong>${property.title}</strong> (${property.propertyCode}) was submitted by ${req.user!.name} and is awaiting approval.</p>`,
        });
      }
    }

    await Notification.create({
      userId: req.user!._id,
      title: 'Listing Submitted for Review',
      message: `Your property ${property.propertyCode} has been received and is pending admin approval.`,
      type: 'property',
      link: req.user!.role === 'buyer' ? '/dashboard/buyer' : '/dashboard/seller',
    });

    res.status(201).json({
      property,
      message: 'Property submitted successfully. It is now under admin review.',
    });
  } catch (err) {
    console.error('[Properties] Create error:', err);
    res.status(500).json({ error: 'Failed to submit property.' });
  }
});

// Edit Property (if approved listing is edited by non-admin, send back to PENDING)
router.put('/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      res.status(404).json({ error: 'Property not found.' });
      return;
    }

    const isAdmin = ['admin', 'super_admin'].includes(req.user!.role);
    const isOwner = String(property.ownerId) === String(req.user!._id);
    if (!isAdmin && !isOwner) {
      res.status(403).json({ error: 'You cannot edit this property.' });
      return;
    }

    const body = req.body;
    const updatableFields = [
      'title',
      'description',
      'purpose',
      'category',
      'subcategory',
      'propertyType',
      'status',
      'transactionType',
      'location',
      'area',
      'configuration',
      'amenities',
      'nearbyLocations',
      'pricing',
      'media',
      'contact',
    ] as const;

    let materialChange = false;
    for (const field of updatableFields) {
      if (body[field] !== undefined) {
        (property as any)[field] = body[field];
        materialChange = true;
      }
    }

    // Security: NEVER allow non-admin users to change approvalStatus, isVerified, or isFeatured
    if (!isAdmin && materialChange && property.approvalStatus === 'APPROVED') {
      property.approvalStatus = 'PENDING';
      property.isVerified = false;
      property.history.push({
        action: 'RESUBMITTED_AFTER_EDIT',
        actorName: req.user!.name,
        note: 'Listing edited by owner and returned to pending admin approval.',
        timestamp: new Date(),
      });
    } else if (!isAdmin && property.approvalStatus === 'CORRECTION_REQUESTED') {
      property.approvalStatus = 'PENDING';
      property.history.push({
        action: 'CORRECTIONS_SUBMITTED',
        actorName: req.user!.name,
        note: 'Corrections submitted for review.',
        timestamp: new Date(),
      });
    } else {
      property.history.push({
        action: 'UPDATED',
        actorName: req.user!.name,
        note: isAdmin ? 'Updated by administrator.' : 'Updated by owner.',
        timestamp: new Date(),
      });
    }

    await property.save();
    res.json({
      property,
      message:
        !isAdmin && property.approvalStatus === 'PENDING'
          ? 'Property updated and sent for admin approval.'
          : 'Property updated successfully.',
    });
  } catch (err) {
    console.error('[Properties] Update error:', err);
    res.status(500).json({ error: 'Failed to update property.' });
  }
});

// Delete Property
router.delete('/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      res.status(404).json({ error: 'Property not found.' });
      return;
    }

    const isAdmin = ['admin', 'super_admin'].includes(req.user!.role);
    const isOwner = String(property.ownerId) === String(req.user!._id);
    if (!isAdmin && !isOwner) {
      res.status(403).json({ error: 'You cannot delete this listing.' });
      return;
    }

    await Property.findByIdAndDelete(property._id);
    res.json({ message: 'Property deleted successfully.' });
  } catch {
    res.status(500).json({ error: 'Could not delete property.' });
  }
});

// Increment View Count
router.post('/:id/view', optionalAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const sessionKey = (req.headers['x-session-id'] as string) || req.ip || 'anon';
    const prop = await Property.findByIdAndUpdate(
      req.params.id,
      { $inc: { viewsCount: 1 } },
      { new: true }
    );
    if (prop) {
      await PropertyView.create({
        propertyId: prop._id,
        userId: req.user?._id,
        sessionKey,
      });
    }
    res.json({ viewsCount: prop?.viewsCount || 0 });
  } catch {
    res.json({ viewsCount: 0 });
  }
});

// Report Listing
router.post('/:id/report', async (req: Request, res: Response) => {
  try {
    const { reason, details, reporterEmail } = req.body as {
      reason?: string;
      details?: string;
      reporterEmail?: string;
    };
    const prop = await Property.findById(req.params.id);
    if (!prop) {
      res.status(404).json({ error: 'Property not found.' });
      return;
    }
    if (!reason || !details) {
      res.status(400).json({ error: 'Reason and details are required.' });
      return;
    }

    await PropertyReport.create({
      propertyId: prop._id,
      propertyCode: prop.propertyCode,
      reporterEmail,
      reason,
      details,
    });
    prop.reportsCount += 1;
    await prop.save();

    res.status(201).json({ message: 'Report received. Our moderation team will review it.' });
  } catch {
    res.status(500).json({ error: 'Could not submit report.' });
  }
});

export default router;
