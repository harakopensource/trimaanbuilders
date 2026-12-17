import { Router, Request, Response } from 'express';
import {
  Category,
  Location,
  WebsiteSetting,
  BlogPost,
  Plan,
  Subscription,
  Property,
  Testimonial,
  ContactSubmission,
  User,
  Notification,
} from '../models/index.ts';
import { AuthedRequest, requireAuth } from '../middleware/auth.ts';
import { verifySpamToken } from '../services/spam.ts';
import { sendEmailNotification, buildContactNotificationContent } from '../services/email.ts';

const router = Router();

router.get('/categories', async (_req: Request, res: Response) => {
  const items = await Category.find({ isActive: true }).sort({ order: 1 }).lean();
  res.json({ items });
});

router.get('/locations', async (_req: Request, res: Response) => {
  const locs = await Location.find().sort({ city: 1 }).lean();
  // Compute real live approved property counts per city
  const counts = await Property.aggregate([
    { $match: { approvalStatus: 'APPROVED' } },
    { $group: { _id: '$location.city', count: { $sum: 1 } } },
  ]);
  const countMap: Record<string, number> = {};
  for (const c of counts) {
    if (c._id) countMap[c._id] = c.count;
  }
  const items = locs.map((l) => ({
    ...l,
    propertyCount: countMap[l.city] || 0,
  }));
  res.json({ items });
});

router.get('/settings', async (_req: Request, res: Response) => {
  const settings = await WebsiteSetting.findOne().lean();
  res.json({ settings });
});

router.get('/blog', async (_req: Request, res: Response) => {
  const items = await BlogPost.find({ isPublished: true }).sort({ createdAt: -1 }).lean();
  res.json({ items });
});

router.get('/blog/:slug', async (req: Request, res: Response) => {
  const post = await BlogPost.findOne({ slug: req.params.slug, isPublished: true }).lean();
  if (!post) {
    res.status(404).json({ error: 'Article not found.' });
    return;
  }
  res.json({ post });
});

router.get('/plans', async (_req: Request, res: Response) => {
  const items = await Plan.find({ isActive: true }).sort({ priceMonthly: 1 }).lean();
  res.json({ items });
});

router.post('/subscriptions/subscribe', requireAuth, async (req: AuthedRequest, res: Response) => {
  const { planId } = req.body as { planId?: string };
  const plan = await Plan.findById(planId);
  if (!plan) {
    res.status(404).json({ error: 'Plan not found.' });
    return;
  }
  const endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const subscription = await Subscription.create({
    userId: req.user!._id,
    planId: plan._id,
    status: 'Active',
    endDate,
  });
  res.status(201).json({ subscription, plan });
});

router.get('/subscriptions/my', requireAuth, async (req: AuthedRequest, res: Response) => {
  const subscription = await Subscription.findOne({ userId: req.user!._id, status: 'Active' })
    .populate('planId')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ subscription });
});

router.post('/contact', async (req: Request, res: Response) => {
  const { name, email, phone, subject, message, honeypot, challengeAnswer, challengeExpected } =
    req.body || {};
  const spamCheck = await verifySpamToken({ honeypot, challengeAnswer, challengeExpected });
  if (!spamCheck.ok) {
    res.status(400).json({ error: spamCheck.reason || 'Spam protection failed.' });
    return;
  }
  if (!name?.trim() || !email?.trim() || !message?.trim()) {
    res.status(400).json({ error: 'Name, email, and message are required.' });
    return;
  }

  const cleanName = String(name).trim();
  const cleanEmail = String(email).trim();
  const cleanPhone = phone ? String(phone).trim() : '';
  const cleanSubject = subject ? String(subject).trim() : 'General Inquiry';
  const cleanMessage = String(message).trim();
  const contactRecipient = process.env.CONTACT_NOTIFICATION_EMAIL?.trim() || 'md.swics@gmail.com';

  const submission = await ContactSubmission.create({
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    subject: cleanSubject,
    message: cleanMessage,
    recipientEmail: contactRecipient,
    emailSent: false,
    emailProvider: 'console',
  });

  const emailContent = buildContactNotificationContent({
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    subject: cleanSubject,
    message: cleanMessage,
    submittedAt: submission.createdAt,
  });

  const proto =
    (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host');
  const requestOrigin =
    (req.headers.origin as string) ||
    (host ? `${proto}://${host}` : process.env.APP_URL || 'http://localhost:3000');

  const emailResult = await sendEmailNotification({
    to: contactRecipient,
    replyTo: cleanEmail,
    subject: emailContent.subject,
    text: emailContent.text,
    html: emailContent.html,
    origin: requestOrigin,
    fields: emailContent.fields,
    meta: {
      category: 'contact_form',
      senderName: cleanName,
      senderEmail: cleanEmail,
      senderPhone: cleanPhone,
      messagePreview: cleanMessage,
      contactSubmissionId: submission._id,
    },
  });

  submission.emailSent = emailResult.sent;
  submission.emailProvider = emailResult.provider;
  submission.emailError = emailResult.error;
  await submission.save();

  const admins = await User.find({ role: { $in: ['admin', 'super_admin'] } })
    .select('_id')
    .lean();
  if (admins.length > 0) {
    await Notification.insertMany(
      admins.map((a) => ({
        userId: a._id,
        title: `New Contact Message: ${cleanSubject}`,
        message: `${cleanName} (${cleanEmail}${cleanPhone ? `, ${cleanPhone}` : ''}) sent a message.`,
        type: 'system',
        link: '/admin',
      }))
    );
  }

  res.status(201).json({
    message: emailResult.sent
      ? 'Thank you for contacting Trimaan Real Estate. Your message has been emailed to our team.'
      : 'Thank you! Your message has been recorded for our team.',
    recipient: contactRecipient,
    emailDelivered: emailResult.sent,
    provider: emailResult.provider,
    deliveryError: emailResult.error,
  });
});

router.get('/testimonials', async (_req: Request, res: Response) => {
  const items = await Testimonial.find({ isApproved: true })
    .sort({ order: 1, createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ items, total: items.length });
});

router.post('/testimonials', async (req: Request, res: Response) => {
  const { name, role, city, propertyType, rating, quote, honeypot, challengeAnswer, challengeExpected } =
    req.body || {};

  const spamCheck = await verifySpamToken({ honeypot, challengeAnswer, challengeExpected });
  if (!spamCheck.ok) {
    res.status(400).json({ error: spamCheck.reason || 'Spam verification failed.' });
    return;
  }

  if (!name?.trim() || !role?.trim() || !city?.trim() || !quote?.trim()) {
    res.status(400).json({ error: 'Name, role, city, and review quote are required.' });
    return;
  }

  if (quote.trim().length < 20) {
    res.status(400).json({ error: 'Please share at least 20 characters in your review.' });
    return;
  }

  const parsedRating = Math.min(5, Math.max(1, Number(rating) || 5));

  const created = await Testimonial.create({
    name: name.trim(),
    role: role.trim(),
    city: city.trim(),
    propertyType: propertyType?.trim() || 'Property Transaction',
    rating: parsedRating,
    quote: quote.trim(),
    isApproved: false,
    isDemoData: false,
    order: 50,
  });

  res.status(201).json({
    id: created._id,
    message: 'Thank you for your review! It has been submitted for moderation before publishing.',
  });
});

export default router;
