import { Router, Response } from 'express';
import {
  Property,
  User,
  Inquiry,
  Category,
  Location,
  WebsiteSetting,
  AdminLog,
  PropertyReport,
  BlogPost,
  Notification,
  ContactSubmission,
  EmailActivityLog,
} from '../models/index.ts';
import { AuthedRequest, requireAuth, requireRole } from '../middleware/auth.ts';
import {
  sendEmailNotification,
  getEmailConfigStatus,
  buildContactNotificationContent,
} from '../services/email.ts';

const router = Router();

router.use(requireAuth, requireRole('admin', 'super_admin'));

async function logAdminAction(
  req: AuthedRequest,
  action: string,
  targetType: 'Property' | 'User' | 'Inquiry' | 'Category' | 'Location' | 'Settings' | 'Blog',
  targetId: string,
  details: string
) {
  await AdminLog.create({
    adminId: req.user!._id,
    adminName: req.user!.name,
    action,
    targetType,
    targetId,
    details,
  });
}

// Admin Dashboard Statistics & Analytics
router.get('/stats', async (_req: AuthedRequest, res: Response) => {
  try {
    const [
      totalProperties,
      pendingProperties,
      approvedProperties,
      rejectedProperties,
      featuredProperties,
      totalUsers,
      totalBuyers,
      totalSellers,
      totalAgents,
      totalBuilders,
      totalInquiries,
      openReports,
      byCategory,
      byCity,
      topViewed,
    ] = await Promise.all([
      Property.countDocuments(),
      Property.countDocuments({ approvalStatus: 'PENDING' }),
      Property.countDocuments({ approvalStatus: 'APPROVED' }),
      Property.countDocuments({ approvalStatus: 'REJECTED' }),
      Property.countDocuments({ isFeatured: true, approvalStatus: 'APPROVED' }),
      User.countDocuments(),
      User.countDocuments({ role: 'buyer' }),
      User.countDocuments({ role: 'seller' }),
      User.countDocuments({ role: 'agent' }),
      User.countDocuments({ role: 'builder' }),
      Inquiry.countDocuments(),
      PropertyReport.countDocuments({ status: 'Open' }),
      Property.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      Property.aggregate([{ $group: { _id: '$location.city', count: { $sum: 1 } } }]),
      Property.find({ approvalStatus: 'APPROVED' })
        .sort({ viewsCount: -1 })
        .limit(5)
        .select('propertyCode title location.city viewsCount pricing.expectedPrice')
        .lean(),
    ]);

    res.json({
      stats: {
        totalProperties,
        totalUsers,
        totalBuyers,
        totalSellers,
        totalAgents,
        totalBuilders,
        pendingProperties,
        approvedProperties,
        rejectedProperties,
        totalInquiries,
        totalLeads: totalInquiries,
        featuredProperties,
        openReports,
      },
      analytics: {
        byCategory,
        byCity,
        topViewed,
      },
    });
  } catch (err) {
    console.error('[Admin] Stats error:', err);
    res.status(500).json({ error: 'Failed to load admin statistics.' });
  }
});

// List All Properties for Admin
router.get('/properties', async (req: AuthedRequest, res: Response) => {
  const { status, category, city, q } = req.query as Record<string, string>;
  const filter: Record<string, any> = {};
  if (status && status !== 'ALL') filter.approvalStatus = status;
  if (category && category !== 'ALL') filter.category = category;
  if (city) filter['location.city'] = new RegExp(city, 'i');
  if (q) {
    const regex = new RegExp(q, 'i');
    filter.$or = [{ title: regex }, { propertyCode: regex }, { 'location.locality': regex }];
  }

  const items = await Property.find(filter)
    .populate('ownerId', 'name email phone role')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ items });
});

router.patch('/properties/:id/approve', async (req: AuthedRequest, res: Response) => {
  const prop = await Property.findById(req.params.id);
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  prop.approvalStatus = 'APPROVED';
  prop.rejectionReason = undefined;
  prop.correctionNotes = undefined;
  if (req.body.verify === true) prop.isVerified = true;
  prop.history.push({
    action: 'APPROVED',
    actorName: req.user!.name,
    note: req.body.note || 'Listing approved for public marketplace.',
    timestamp: new Date(),
  });
  await prop.save();

  await logAdminAction(req, 'APPROVE_PROPERTY', 'Property', String(prop._id), `Approved ${prop.propertyCode}`);
  await Notification.create({
    userId: prop.ownerId,
    title: 'Property Listing Approved',
    message: `${prop.propertyCode} (${prop.title}) is now live on Trimaan Real Estate.`,
    type: 'property',
    link: `/property/${prop.slug}`,
  });
  await sendEmailNotification({
    to: prop.contact.email,
    subject: `Listing Approved: ${prop.propertyCode}`,
    html: `<p>Your listing <strong>${prop.title}</strong> is now live and visible to buyers.</p>`,
  });

  res.json({ property: prop });
});

router.patch('/properties/:id/reject', async (req: AuthedRequest, res: Response) => {
  const { reason } = req.body as { reason?: string };
  if (!reason || reason.trim().length < 3) {
    res.status(400).json({ error: 'Rejection reason is required.' });
    return;
  }
  const prop = await Property.findById(req.params.id);
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  prop.approvalStatus = 'REJECTED';
  prop.rejectionReason = reason;
  prop.isVerified = false;
  prop.isFeatured = false;
  prop.history.push({
    action: 'REJECTED',
    actorName: req.user!.name,
    note: reason,
    timestamp: new Date(),
  });
  await prop.save();

  await logAdminAction(req, 'REJECT_PROPERTY', 'Property', String(prop._id), `Rejected ${prop.propertyCode}: ${reason}`);
  await Notification.create({
    userId: prop.ownerId,
    title: 'Property Listing Rejected',
    message: `${prop.propertyCode} was rejected: ${reason}`,
    type: 'property',
    link: '/dashboard/seller',
  });

  res.json({ property: prop });
});

router.patch('/properties/:id/corrections', async (req: AuthedRequest, res: Response) => {
  const { notes } = req.body as { notes?: string };
  if (!notes || notes.trim().length < 3) {
    res.status(400).json({ error: 'Correction notes are required.' });
    return;
  }
  const prop = await Property.findById(req.params.id);
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  prop.approvalStatus = 'CORRECTION_REQUESTED';
  prop.correctionNotes = notes;
  prop.history.push({
    action: 'CORRECTION_REQUESTED',
    actorName: req.user!.name,
    note: notes,
    timestamp: new Date(),
  });
  await prop.save();

  await logAdminAction(req, 'REQUEST_CORRECTIONS', 'Property', String(prop._id), `Requested corrections for ${prop.propertyCode}`);
  await Notification.create({
    userId: prop.ownerId,
    title: 'Corrections Requested on Listing',
    message: `Admin requested changes for ${prop.propertyCode}: ${notes}`,
    type: 'property',
    link: `/edit-property/${prop._id}`,
  });

  res.json({ property: prop });
});

router.patch('/properties/:id/suspend', async (req: AuthedRequest, res: Response) => {
  const prop = await Property.findById(req.params.id);
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  prop.approvalStatus = 'SUSPENDED';
  prop.isFeatured = false;
  prop.history.push({
    action: 'SUSPENDED',
    actorName: req.user!.name,
    note: req.body.reason || 'Listing suspended by administrator.',
    timestamp: new Date(),
  });
  await prop.save();
  await logAdminAction(req, 'SUSPEND_PROPERTY', 'Property', String(prop._id), `Suspended ${prop.propertyCode}`);
  res.json({ property: prop });
});

router.patch('/properties/:id/verify', async (req: AuthedRequest, res: Response) => {
  const prop = await Property.findById(req.params.id);
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  if (prop.approvalStatus !== 'APPROVED') {
    res.status(400).json({ error: 'Only approved properties can be marked verified.' });
    return;
  }
  prop.isVerified = !prop.isVerified;
  prop.history.push({
    action: prop.isVerified ? 'VERIFIED' : 'UNVERIFIED',
    actorName: req.user!.name,
    timestamp: new Date(),
  });
  await prop.save();
  await logAdminAction(req, 'TOGGLE_VERIFY', 'Property', String(prop._id), `Set verified=${prop.isVerified} on ${prop.propertyCode}`);
  res.json({ property: prop });
});

router.patch('/properties/:id/feature', async (req: AuthedRequest, res: Response) => {
  const prop = await Property.findById(req.params.id);
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const nextState = req.body.isFeatured !== undefined ? Boolean(req.body.isFeatured) : !prop.isFeatured;
  prop.isFeatured = nextState;
  prop.featuredExpiry = req.body.featuredExpiry ? new Date(req.body.featuredExpiry) : undefined;
  prop.history.push({
    action: prop.isFeatured ? 'FEATURED' : 'UNFEATURED',
    actorName: req.user!.name,
    timestamp: new Date(),
  });
  await prop.save();
  await logAdminAction(req, 'TOGGLE_FEATURE', 'Property', String(prop._id), `Set featured=${prop.isFeatured} on ${prop.propertyCode}`);
  res.json({ property: prop });
});

// User Management
router.get('/users', async (req: AuthedRequest, res: Response) => {
  const { q, role } = req.query as Record<string, string>;
  const filter: Record<string, any> = {};
  if (role && role !== 'ALL') filter.role = role;
  if (q) {
    const regex = new RegExp(q, 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }, { companyName: regex }];
  }
  const items = await User.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ items });
});

router.patch('/users/:id', async (req: AuthedRequest, res: Response) => {
  const { isActive, isSuspended, role, name, phone, companyName } = req.body;
  const updates: Record<string, any> = {};
  if (isActive !== undefined) updates.isActive = isActive;
  if (isSuspended !== undefined) updates.isSuspended = isSuspended;
  if (role) updates.role = role;
  if (name) updates.name = name;
  if (phone) updates.phone = phone;
  if (companyName !== undefined) updates.companyName = companyName;

  const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true });
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  await logAdminAction(req, 'UPDATE_USER', 'User', String(user._id), `Updated user ${user.email}`);
  res.json({ user });
});

// Inquiry Management
router.get('/inquiries', async (req: AuthedRequest, res: Response) => {
  const { status, q } = req.query as Record<string, string>;
  const filter: Record<string, any> = {};
  if (status && status !== 'All') filter.status = status;
  if (q) {
    const regex = new RegExp(q, 'i');
    filter.$or = [{ buyerName: regex }, { buyerEmail: regex }, { propertyCode: regex }, { propertyTitle: regex }];
  }
  const items = await Inquiry.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ items });
});

// Category Management
router.post('/categories', async (req: AuthedRequest, res: Response) => {
  const { name, description, subcategories } = req.body;
  if (!name) {
    res.status(400).json({ error: 'Category name required.' });
    return;
  }
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const category = await Category.create({
    name,
    slug,
    description: description || '',
    subcategories: Array.isArray(subcategories) ? subcategories : [],
  });
  await logAdminAction(req, 'CREATE_CATEGORY', 'Category', String(category._id), `Added category ${name}`);
  res.status(201).json({ category });
});

router.put('/categories/:id', async (req: AuthedRequest, res: Response) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
  await logAdminAction(req, 'UPDATE_CATEGORY', 'Category', req.params.id, `Updated category`);
  res.json({ category });
});

router.delete('/categories/:id', async (req: AuthedRequest, res: Response) => {
  await Category.findByIdAndDelete(req.params.id);
  await logAdminAction(req, 'DELETE_CATEGORY', 'Category', req.params.id, `Deleted category`);
  res.json({ ok: true });
});

// Location Management
router.post('/locations', async (req: AuthedRequest, res: Response) => {
  const { country = 'India', state, city, localities = [], isPopular = true, lat = 30.7046, lng = 76.7179 } =
    req.body;
  if (!state || !city) {
    res.status(400).json({ error: 'State and city are required.' });
    return;
  }
  const slug = city.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const loc = await Location.create({ country, state, city, slug, localities, isPopular, lat, lng });
  await logAdminAction(req, 'CREATE_LOCATION', 'Location', String(loc._id), `Added location ${city}`);
  res.status(201).json({ location: loc });
});

router.put('/locations/:id', async (req: AuthedRequest, res: Response) => {
  const loc = await Location.findByIdAndUpdate(req.params.id, req.body, { new: true });
  await logAdminAction(req, 'UPDATE_LOCATION', 'Location', req.params.id, `Updated location`);
  res.json({ location: loc });
});

router.delete('/locations/:id', async (req: AuthedRequest, res: Response) => {
  await Location.findByIdAndDelete(req.params.id);
  await logAdminAction(req, 'DELETE_LOCATION', 'Location', req.params.id, `Deleted location`);
  res.json({ ok: true });
});

// Website Settings
router.put('/settings', async (req: AuthedRequest, res: Response) => {
  let settings = await WebsiteSetting.findOne();
  if (!settings) {
    settings = await WebsiteSetting.create(req.body);
  } else {
    Object.assign(settings, req.body);
    await settings.save();
  }
  await logAdminAction(req, 'UPDATE_SETTINGS', 'Settings', String(settings._id), 'Updated website settings');
  res.json({ settings });
});

// Reports & Logs
router.get('/logs', async (_req: AuthedRequest, res: Response) => {
  const items = await AdminLog.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json({ items });
});

router.get('/reports', async (_req: AuthedRequest, res: Response) => {
  const reports = await PropertyReport.find().sort({ createdAt: -1 }).lean();
  res.json({ items: reports });
});

router.patch('/reports/:id', async (req: AuthedRequest, res: Response) => {
  const report = await PropertyReport.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { new: true }
  );
  res.json({ report });
});

// Blog Management
router.post('/blog', async (req: AuthedRequest, res: Response) => {
  const { title, excerpt, content, category, coverImage } = req.body;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const post = await BlogPost.create({
    title,
    slug,
    excerpt,
    content,
    category: category || 'Market Insights',
    coverImage: coverImage || '/demo-media/hero_trimaan_estate_1794572371782.jpg',
    authorName: req.user!.name,
  });
  await logAdminAction(req, 'CREATE_BLOG', 'Blog', String(post._id), `Published ${title}`);
  res.status(201).json({ post });
});

router.delete('/blog/:id', async (req: AuthedRequest, res: Response) => {
  await BlogPost.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

// Contact Submissions & Email Activity Log Diagnostics
router.get('/contacts', async (_req: AuthedRequest, res: Response) => {
  const items = await ContactSubmission.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json({
    items,
    emailConfig: getEmailConfigStatus(),
  });
});

router.get('/email-logs', async (_req: AuthedRequest, res: Response) => {
  const [items, total, sent, failed, notConfigured] = await Promise.all([
    EmailActivityLog.find().sort({ createdAt: -1 }).limit(150).lean(),
    EmailActivityLog.countDocuments(),
    EmailActivityLog.countDocuments({ status: 'SENT' }),
    EmailActivityLog.countDocuments({ status: 'FAILED' }),
    EmailActivityLog.countDocuments({ status: 'NOT_CONFIGURED' }),
  ]);

  res.json({
    items,
    stats: { total, sent, failed, notConfigured },
    emailConfig: getEmailConfigStatus(),
  });
});

router.post('/contacts/:id/retry', async (req: AuthedRequest, res: Response) => {
  const submission = await ContactSubmission.findById(req.params.id);
  if (!submission) {
    res.status(404).json({ error: 'Contact submission not found.' });
    return;
  }

  const recipient =
    process.env.CONTACT_NOTIFICATION_EMAIL?.trim() ||
    submission.recipientEmail ||
    'md.swics@gmail.com';
  const emailContent = buildContactNotificationContent({
    name: submission.name,
    email: submission.email,
    phone: submission.phone,
    subject: submission.subject,
    message: submission.message,
    submittedAt: submission.createdAt,
  });

  const proto =
    (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host');
  const requestOrigin =
    (req.headers.origin as string) ||
    (host ? `${proto}://${host}` : process.env.APP_URL || 'http://localhost:3000');

  const result = await sendEmailNotification({
    to: recipient,
    replyTo: submission.email,
    subject: emailContent.subject,
    text: emailContent.text,
    html: emailContent.html,
    origin: requestOrigin,
    fields: emailContent.fields,
    meta: {
      category: 'contact_retry',
      senderName: submission.name,
      senderEmail: submission.email,
      senderPhone: submission.phone,
      messagePreview: submission.message,
      contactSubmissionId: submission._id,
    },
  });

  submission.emailSent = result.sent;
  submission.emailProvider = result.provider;
  submission.emailError = result.error;
  await submission.save();

  await logAdminAction(
    req,
    'RETRY_CONTACT_EMAIL',
    'Inquiry',
    String(submission._id),
    `Retried email to ${recipient}: ${result.status}`
  );

  if (!result.sent) {
    res.status(400).json({
      sent: false,
      status: result.status,
      provider: result.provider,
      errorCode: result.errorCode,
      error: result.error || 'Retry delivery failed.',
    });
    return;
  }

  res.json({
    sent: true,
    status: result.status,
    provider: result.provider,
    messageId: result.messageId,
    message: `Contact submission resent successfully to ${recipient}.`,
  });
});

router.post('/contacts/test-email', async (req: AuthedRequest, res: Response) => {
  const recipient = process.env.CONTACT_NOTIFICATION_EMAIL?.trim() || 'md.swics@gmail.com';
  const proto =
    (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host');
  const requestOrigin =
    (req.headers.origin as string) ||
    (host ? `${proto}://${host}` : process.env.APP_URL || 'http://localhost:3000');

  const result = await sendEmailNotification({
    to: recipient,
    subject: '[Trimaan Test] Contact Form Notification Check',
    text: 'This is a test notification from Trimaan Real Estate And Developer verifying contact form delivery.',
    html: '<p>This is a <strong>test notification</strong> from Trimaan Real Estate And Developer verifying contact form email delivery to <strong>md.swics@gmail.com</strong>.</p>',
    origin: requestOrigin,
    fields: {
      Type: 'Admin Diagnostic Test',
      Recipient: recipient,
      'Triggered By': req.user?.name || 'Admin Diagnostics',
      Message: 'This is a test notification from Trimaan Real Estate And Developer verifying contact form delivery.',
    },
    meta: {
      category: 'test_email',
      senderName: req.user?.name || 'Admin Diagnostics',
      senderEmail: req.user?.email,
      messagePreview: `Manual diagnostic test sent to ${recipient}`,
    },
  });
  if (!result.sent) {
    res.status(400).json({
      sent: false,
      status: result.status,
      provider: result.provider,
      recipient,
      errorCode: result.errorCode,
      error: result.error || 'Email delivery failed.',
    });
    return;
  }
  res.json({
    sent: true,
    status: result.status,
    provider: result.provider,
    messageId: result.messageId,
    recipient,
    message: `Test email delivered successfully to ${recipient}.`,
  });
});

export default router;
