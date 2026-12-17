import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { User, Notification, WebsiteSetting } from '../models/index.ts';
import {
  AuthedRequest,
  requireAuth,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../middleware/auth.ts';
import { sendEmailNotification } from '../services/email.ts';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(8).max(20),
  whatsapp: z.string().optional(),
  password: z.string().min(6).max(100),
  role: z.enum(['buyer', 'seller', 'agent', 'builder']).default('buyer'),
  companyName: z.string().optional(),
  officeAddress: z.string().optional(),
  reraNumber: z.string().optional(),
});

function sanitizeUser(user: any) {
  return {
    id: user._id.toString(),
    _id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone,
    whatsapp: user.whatsapp || '',
    role: user.role,
    isActive: user.isActive,
    isSuspended: user.isSuspended,
    emailVerified: user.emailVerified,
    mobileVerified: user.mobileVerified,
    avatar: user.avatar || '',
    companyName: user.companyName || '',
    companyLogo: user.companyLogo || '',
    officeAddress: user.officeAddress || '',
    bio: user.bio || '',
    reraNumber: user.reraNumber || '',
    teamMembers: user.teamMembers || [],
    createdAt: user.createdAt,
  };
}

router.post('/register', async (req: Request, res: Response) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
      return;
    }

    const { name, email, phone, whatsapp, password, role, companyName, officeAddress, reraNumber } =
      parsed.data;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const emailVerifyToken = crypto.randomBytes(20).toString('hex');

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      phone,
      whatsapp: whatsapp || phone,
      passwordHash,
      role,
      companyName,
      officeAddress,
      reraNumber,
      emailVerifyToken,
      emailVerified: false,
      mobileVerified: false,
    });

    const payload = { userId: user._id.toString(), role: user.role, email: user.email };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);
    user.refreshTokenHash = await bcrypt.hash(refreshToken, 8);
    await user.save();

    await Notification.create({
      userId: user._id,
      title: 'Welcome to Trimaan Real Estate',
      message: 'Your account is active. Complete your profile or explore verified listings.',
      type: 'system',
      link: role === 'buyer' ? '/dashboard/buyer' : '/post-property',
    });

    await sendEmailNotification({
      to: user.email,
      subject: 'Welcome to Trimaan Real Estate And Developer',
      html: `<p>Hello ${user.name},</p><p>Thank you for registering with Trimaan Real Estate And Developer.</p>`,
    });

    res.status(201).json({
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
    });
  } catch (err) {
    console.error('[Auth] Register error:', err);
    res.status(500).json({ error: 'Registration failed.' });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (!user.isActive || user.isSuspended) {
      res.status(403).json({ error: 'Your account has been suspended or deactivated.' });
      return;
    }

    const payload = { userId: user._id.toString(), role: user.role, email: user.email };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);
    user.refreshTokenHash = await bcrypt.hash(refreshToken, 8);
    await user.save();

    res.json({
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
    });
  } catch (err) {
    console.error('[Auth] Login error:', err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body as { refreshToken?: string };
    if (!refreshToken) {
      res.status(401).json({ error: 'Refresh token required.' });
      return;
    }

    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.userId).select('+refreshTokenHash');
    if (!user || !user.refreshTokenHash || !user.isActive || user.isSuspended) {
      res.status(401).json({ error: 'Invalid refresh session.' });
      return;
    }

    const valid = await bcrypt.compare(refreshToken, user.refreshTokenHash);
    if (!valid) {
      res.status(401).json({ error: 'Refresh token revoked.' });
      return;
    }

    const payload = { userId: user._id.toString(), role: user.role, email: user.email };
    const accessToken = signAccessToken(payload);
    const newRefreshToken = signRefreshToken(payload);
    user.refreshTokenHash = await bcrypt.hash(newRefreshToken, 8);
    await user.save();

    res.json({ accessToken, refreshToken: newRefreshToken, user: sanitizeUser(user) });
  } catch {
    res.status(401).json({ error: 'Invalid or expired refresh token.' });
  }
});

router.post('/logout', requireAuth, async (req: AuthedRequest, res: Response) => {
  if (req.user) {
    await User.findByIdAndUpdate(req.user._id, { $unset: { refreshTokenHash: 1 } });
  }
  res.json({ message: 'Logged out successfully.' });
});

router.get('/me', requireAuth, async (req: AuthedRequest, res: Response) => {
  res.json({ user: sanitizeUser(req.user) });
});

router.put('/profile', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const allowed = [
      'name',
      'phone',
      'whatsapp',
      'avatar',
      'companyName',
      'companyLogo',
      'officeAddress',
      'bio',
      'reraNumber',
      'teamMembers',
    ];
    const updates: Record<string, any> = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const updated = await User.findByIdAndUpdate(req.user!._id, updates, { new: true });
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    console.error('[Auth] Profile update error:', err);
    res.status(500).json({ error: 'Could not update profile.' });
  }
});

router.put('/password', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body as {
      currentPassword?: string;
      newPassword?: string;
    };
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Valid current password and new password (min 6 chars) required.' });
      return;
    }

    const user = await User.findById(req.user!._id).select('+passwordHash');
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  } catch {
    res.status(500).json({ error: 'Could not update password.' });
  }
});

router.post('/forgot-password', async (req: Request, res: Response) => {
  try {
    const { email } = req.body as { email?: string };
    if (!email) {
      res.status(400).json({ error: 'Email is required.' });
      return;
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      res.json({
        message: 'If an account matches that email, password reset instructions have been issued.',
      });
      return;
    }

    const token = crypto.randomBytes(20).toString('hex');
    user.resetToken = token;
    user.resetTokenExpiry = new Date(Date.now() + 3600 * 1000);
    await user.save();

    const appUrl = process.env.APP_URL || 'http://localhost:3000';
    const resetLink = `${appUrl}/reset-password?token=${token}`;
    const emailRes = await sendEmailNotification({
      to: user.email,
      subject: 'Trimaan Real Estate – Password Reset Request',
      html: `<p>Reset your password using this link: <a href="${resetLink}">${resetLink}</a></p>`,
    });

    res.json({
      message: 'If an account matches that email, password reset instructions have been issued.',
      devResetToken: emailRes.provider === 'console' ? token : undefined,
    });
  } catch {
    res.status(500).json({ error: 'Failed to process password reset request.' });
  }
});

router.post('/reset-password', async (req: Request, res: Response) => {
  try {
    const { token, newPassword } = req.body as { token?: string; newPassword?: string };
    if (!token || !newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Valid reset token and password (min 6 chars) required.' });
      return;
    }

    const user = await User.findOne({
      resetToken: token,
      resetTokenExpiry: { $gt: new Date() },
    }).select('+resetToken +resetTokenExpiry');

    if (!user) {
      res.status(400).json({ error: 'Reset token is invalid or expired.' });
      return;
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetToken = undefined;
    user.resetTokenExpiry = undefined;
    await user.save();

    res.json({ message: 'Password has been reset. You can now sign in.' });
  } catch {
    res.status(500).json({ error: 'Could not reset password.' });
  }
});

router.post('/verify-email', requireAuth, async (req: AuthedRequest, res: Response) => {
  const user = await User.findByIdAndUpdate(
    req.user!._id,
    { emailVerified: true },
    { new: true }
  );
  res.json({ user: sanitizeUser(user), message: 'Email verified.' });
});

router.post('/send-otp', requireAuth, async (req: AuthedRequest, res: Response) => {
  const settings = await WebsiteSetting.findOne();
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  await User.findByIdAndUpdate(req.user!._id, {
    mobileOtpCode: otp,
    mobileOtpExpiry: new Date(Date.now() + 10 * 60 * 1000),
  });
  console.info(`[OTP Interface] Verification code for ${req.user!.phone}: ${otp}`);
  res.json({
    message: settings?.requireMobileOtp
      ? 'OTP sent to your registered mobile number.'
      : 'Mobile OTP interface generated a verification code (SMS gateway not configured in dev).',
    devOtpPreview: otp,
  });
});

router.post('/verify-otp', requireAuth, async (req: AuthedRequest, res: Response) => {
  const { otp } = req.body as { otp?: string };
  const user = await User.findById(req.user!._id).select('+mobileOtpCode +mobileOtpExpiry');
  if (!user || !user.mobileOtpCode || user.mobileOtpCode !== String(otp).trim()) {
    res.status(400).json({ error: 'Invalid OTP code.' });
    return;
  }
  if (user.mobileOtpExpiry && user.mobileOtpExpiry < new Date()) {
    res.status(400).json({ error: 'OTP has expired.' });
    return;
  }
  user.mobileVerified = true;
  user.mobileOtpCode = undefined;
  user.mobileOtpExpiry = undefined;
  await user.save();
  res.json({ user: sanitizeUser(user), message: 'Mobile number verified.' });
});

export default router;
