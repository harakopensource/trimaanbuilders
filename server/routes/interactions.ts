import { Router, Response } from 'express';
import {
  Inquiry,
  SiteVisit,
  Favorite,
  Notification,
  Property,
  PropertyView,
  Review,
} from '../models/index.ts';
import { AuthedRequest, optionalAuth, requireAuth } from '../middleware/auth.ts';
import { verifySpamToken } from '../services/spam.ts';
import { sendEmailNotification } from '../services/email.ts';

const router = Router();

// Submit Inquiry / Callback / WhatsApp Lead
router.post('/inquiries', optionalAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const {
      propertyId,
      buyerName,
      buyerEmail,
      buyerPhone,
      buyerWhatsapp,
      message,
      inquiryType = 'inquiry',
      recaptchaToken,
      challengeAnswer,
      challengeExpected,
      honeypot,
    } = req.body;

    const spamCheck = await verifySpamToken({
      recaptchaToken,
      challengeAnswer,
      challengeExpected,
      honeypot,
    });
    if (!spamCheck.ok) {
      res.status(400).json({ error: spamCheck.reason || 'Spam protection check failed.' });
      return;
    }

    if (!propertyId || !buyerName || !buyerEmail || !buyerPhone || !message) {
      res.status(400).json({ error: 'Please complete all required inquiry fields.' });
      return;
    }

    const property = await Property.findById(propertyId);
    if (!property || property.approvalStatus !== 'APPROVED') {
      res.status(404).json({ error: 'Approved property not found.' });
      return;
    }

    // Duplicate prevention within 24h for same phone/email + property
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const duplicate = await Inquiry.findOne({
      propertyId: property._id,
      $or: [{ buyerEmail: buyerEmail.toLowerCase() }, { buyerPhone }],
      createdAt: { $gte: yesterday },
      inquiryType,
    });

    if (duplicate) {
      res.status(429).json({
        error: 'You have already submitted an inquiry for this property in the last 24 hours.',
      });
      return;
    }

    const inquiry = await Inquiry.create({
      propertyId: property._id,
      propertyTitle: property.title,
      propertyCode: property.propertyCode,
      sellerId: property.ownerId,
      buyerId: req.user?._id,
      buyerName,
      buyerEmail: buyerEmail.toLowerCase(),
      buyerPhone,
      buyerWhatsapp: buyerWhatsapp || buyerPhone,
      message,
      inquiryType,
      status: 'New',
    });

    await Notification.create({
      userId: property.ownerId,
      title: `New ${inquiryType === 'callback' ? 'Callback Request' : 'Lead Inquiry'}`,
      message: `${buyerName} (${buyerPhone}) inquired about ${property.propertyCode}.`,
      type: 'inquiry',
      link: '/dashboard/seller',
    });

    await sendEmailNotification({
      to: property.contact.email,
      subject: `New Inquiry for ${property.propertyCode} – ${property.title}`,
      html: `<p><strong>From:</strong> ${buyerName} (${buyerPhone} / ${buyerEmail})</p><p>${message}</p>`,
    });

    res.status(201).json({
      inquiry,
      message: 'Your inquiry has been sent to the property representative.',
    });
  } catch (err) {
    console.error('[Interactions] Inquiry error:', err);
    res.status(500).json({ error: 'Failed to submit inquiry.' });
  }
});

// Buyer's Sent Inquiries
router.get('/inquiries/my', requireAuth, async (req: AuthedRequest, res: Response) => {
  const items = await Inquiry.find({
    $or: [{ buyerId: req.user!._id }, { buyerEmail: req.user!.email }],
  })
    .populate('propertyId', 'slug location pricing media approvalStatus')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ items });
});

// Seller / Agent / Builder Received Leads
router.get('/inquiries/leads', requireAuth, async (req: AuthedRequest, res: Response) => {
  const status = req.query.status as string | undefined;
  const query: Record<string, any> = { sellerId: req.user!._id };
  if (status && status !== 'All') query.status = status;

  const items = await Inquiry.find(query).sort({ createdAt: -1 }).lean();
  res.json({ items });
});

// Update Lead Status / Notes / Follow-up
router.patch('/inquiries/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  const inquiry = await Inquiry.findById(req.params.id);
  if (!inquiry) {
    res.status(404).json({ error: 'Inquiry not found.' });
    return;
  }

  const isAdmin = ['admin', 'super_admin'].includes(req.user!.role);
  if (!isAdmin && String(inquiry.sellerId) !== String(req.user!._id)) {
    res.status(403).json({ error: 'Not authorized to update this lead.' });
    return;
  }

  const { status, internalNotes, followUpDate, assignedTo } = req.body;
  if (status) inquiry.status = status;
  if (internalNotes !== undefined) inquiry.internalNotes = internalNotes;
  if (followUpDate !== undefined) inquiry.followUpDate = followUpDate ? new Date(followUpDate) : undefined;
  if (assignedTo !== undefined) inquiry.assignedTo = assignedTo;

  await inquiry.save();
  res.json({ inquiry });
});

// Export Seller Leads CSV
router.get('/inquiries/export', requireAuth, async (req: AuthedRequest, res: Response) => {
  const isAdmin = ['admin', 'super_admin'].includes(req.user!.role);
  const query = isAdmin ? {} : { sellerId: req.user!._id };
  const rows = await Inquiry.find(query).sort({ createdAt: -1 }).lean();

  const header = ['Property Code', 'Property Title', 'Buyer Name', 'Email', 'Phone', 'Status', 'Message', 'Date'];
  const csvLines = [
    header.join(','),
    ...rows.map((r) =>
      [
        r.propertyCode,
        `"${(r.propertyTitle || '').replace(/"/g, '""')}"`,
        `"${(r.buyerName || '').replace(/"/g, '""')}"`,
        r.buyerEmail,
        r.buyerPhone,
        r.status,
        `"${(r.message || '').replace(/"/g, '""')}"`,
        new Date(r.createdAt).toISOString(),
      ].join(',')
    ),
  ];

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="trimaan-leads.csv"');
  res.send(csvLines.join('\n'));
});

// Schedule a Site Visit
router.post('/visits', optionalAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const { propertyId, visitorName, visitorPhone, visitorEmail, preferredDate, preferredTime, notes } =
      req.body;
    if (!propertyId || !visitorName || !visitorPhone || !visitorEmail || !preferredDate || !preferredTime) {
      res.status(400).json({ error: 'All visit scheduling fields are required.' });
      return;
    }

    const property = await Property.findById(propertyId);
    if (!property || property.approvalStatus !== 'APPROVED') {
      res.status(404).json({ error: 'Approved property not found.' });
      return;
    }

    const visit = await SiteVisit.create({
      propertyId: property._id,
      propertyTitle: property.title,
      propertyCode: property.propertyCode,
      buyerId: req.user?._id,
      sellerId: property.ownerId,
      visitorName,
      visitorPhone,
      visitorEmail,
      preferredDate,
      preferredTime,
      notes,
      status: 'Requested',
    });

    await Notification.create({
      userId: property.ownerId,
      title: 'Site Visit Requested',
      message: `${visitorName} requested a site visit for ${property.propertyCode} on ${preferredDate} at ${preferredTime}.`,
      type: 'visit',
      link: '/dashboard/seller',
    });

    res.status(201).json({ visit, message: 'Site visit request scheduled successfully.' });
  } catch {
    res.status(500).json({ error: 'Failed to schedule site visit.' });
  }
});

router.get('/visits/my', requireAuth, async (req: AuthedRequest, res: Response) => {
  const items = await SiteVisit.find({
    $or: [{ buyerId: req.user!._id }, { visitorEmail: req.user!.email }],
  })
    .populate('propertyId', 'slug location pricing media')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ items });
});

router.get('/visits/manage', requireAuth, async (req: AuthedRequest, res: Response) => {
  const items = await SiteVisit.find({ sellerId: req.user!._id }).sort({ createdAt: -1 }).lean();
  res.json({ items });
});

router.patch('/visits/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  const visit = await SiteVisit.findById(req.params.id);
  if (!visit) {
    res.status(404).json({ error: 'Visit not found.' });
    return;
  }
  const isAdmin = ['admin', 'super_admin'].includes(req.user!.role);
  if (
    !isAdmin &&
    String(visit.sellerId) !== String(req.user!._id) &&
    String(visit.buyerId) !== String(req.user!._id)
  ) {
    res.status(403).json({ error: 'Unauthorized.' });
    return;
  }
  if (req.body.status) visit.status = req.body.status;
  await visit.save();
  res.json({ visit });
});

// Favorites
router.get('/favorites', requireAuth, async (req: AuthedRequest, res: Response) => {
  const favs = await Favorite.find({ userId: req.user!._id })
    .populate('propertyId')
    .sort({ createdAt: -1 })
    .lean();
  const items = favs
    .filter((f: any) => f.propertyId && f.propertyId.approvalStatus === 'APPROVED')
    .map((f: any) => f.propertyId);
  res.json({ items, ids: items.map((p: any) => String(p._id)) });
});

router.post('/favorites/:propertyId', requireAuth, async (req: AuthedRequest, res: Response) => {
  const existing = await Favorite.findOne({
    userId: req.user!._id,
    propertyId: req.params.propertyId,
  });
  if (existing) {
    await Favorite.findByIdAndDelete(existing._id);
    res.json({ saved: false });
    return;
  }
  await Favorite.create({ userId: req.user!._id, propertyId: req.params.propertyId });
  res.json({ saved: true });
});

// Recently Viewed for Buyer Dashboard
router.get('/recent-views', requireAuth, async (req: AuthedRequest, res: Response) => {
  const views = await PropertyView.find({ userId: req.user!._id })
    .sort({ viewedAt: -1 })
    .limit(20)
    .populate('propertyId')
    .lean();
  const seen = new Set<string>();
  const items: any[] = [];
  for (const v of views) {
    const p = v.propertyId as any;
    if (p && p.approvalStatus === 'APPROVED' && !seen.has(String(p._id))) {
      seen.add(String(p._id));
      items.push(p);
    }
  }
  res.json({ items: items.slice(0, 8) });
});

// Notifications
router.get('/notifications', requireAuth, async (req: AuthedRequest, res: Response) => {
  const items = await Notification.find({ userId: req.user!._id }).sort({ createdAt: -1 }).limit(30).lean();
  const unreadCount = items.filter((n) => !n.isRead).length;
  res.json({ items, unreadCount });
});

router.patch('/notifications/:id/read', requireAuth, async (req: AuthedRequest, res: Response) => {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user!._id },
    { isRead: true }
  );
  res.json({ ok: true });
});

router.post('/notifications/read-all', requireAuth, async (req: AuthedRequest, res: Response) => {
  await Notification.updateMany({ userId: req.user!._id }, { isRead: true });
  res.json({ ok: true });
});

// Property Reviews
router.get('/reviews/:propertyId', async (req, res: Response) => {
  const items = await Review.find({ propertyId: req.params.propertyId, isApproved: true })
    .sort({ createdAt: -1 })
    .lean();
  res.json({ items });
});

router.post('/reviews/:propertyId', requireAuth, async (req: AuthedRequest, res: Response) => {
  const { rating, comment } = req.body;
  if (!rating || !comment) {
    res.status(400).json({ error: 'Rating and comment required.' });
    return;
  }
  const review = await Review.create({
    propertyId: req.params.propertyId,
    userId: req.user!._id,
    authorName: req.user!.name,
    rating: Number(rating),
    comment,
    isApproved: true,
  });
  res.status(201).json({ review });
});

export default router;
