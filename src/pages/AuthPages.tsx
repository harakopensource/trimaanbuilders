import React, { useState } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Lock, Mail, User as UserIcon, Phone, Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SeoHead } from '../components/SeoHead';
import api from '../lib/api';

function getRoleRedirect(role: string): string {
  if (role === 'admin' || role === 'super_admin') return '/admin';
  if (role === 'agent' || role === 'builder') return '/dashboard/partner';
  if (role === 'seller') return '/dashboard/seller';
  return '/dashboard/buyer';
}

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string })?.from;

  const { register, handleSubmit, setValue, formState: { isSubmitting } } = useForm<{
    email: string;
    password: string;
  }>();

  const onSubmit = async (data: { email: string; password: string }) => {
    try {
      const user = await login(data.email, data.password);
      showToast(`Welcome back, ${user.name}`, 'success');
      navigate(from || getRoleRedirect(user.role), { replace: true });
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Login failed. Check credentials.', 'error');
    }
  };

  const fillDemo = (email: string) => {
    setValue('email', email);
    setValue('password', 'Trimaan@2026');
  };

  return (
    <div className="bg-[#F6F8F5] min-h-[calc(100vh-4rem)] py-12 px-4">
      <SeoHead
        title="Login | Trimaan Real Estate And Developer"
        description="Sign in to your Trimaan buyer, seller, agent, builder, or admin account."
        noIndex
      />
      <div className="max-w-md mx-auto bg-white border border-neutral-200 rounded-xl p-8">
        <h1 className="font-display text-2xl font-bold text-[#123B2A]">Sign In to Trimaan</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Access saved listings, property submissions, leads, and appointments.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-600 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                {...register('email', { required: true })}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-neutral-600">Password</label>
              <Link to="/forgot-password" className="text-xs text-[#123B2A] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                {...register('password', { required: true })}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 bg-[#123B2A] text-white text-sm font-semibold rounded-lg hover:bg-[#0B261B] disabled:opacity-50"
          >
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-neutral-200">
          <p className="text-xs font-semibold text-neutral-500 mb-2">
            Demo Evaluation Accounts (Password: <code className="font-mono">Trimaan@2026</code>)
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              { label: 'Buyer Demo', email: 'buyer.demo@trimaanrealestate.in' },
              { label: 'Seller Demo', email: 'seller.demo@trimaanrealestate.in' },
              { label: 'Agent Demo', email: 'agent.demo@trimaanrealestate.in' },
              { label: 'Builder Demo', email: 'builder.demo@trimaanrealestate.in' },
              { label: 'Admin Demo', email: 'admin@trimaanrealestate.in' },
            ].map((d) => (
              <button
                key={d.email}
                type="button"
                onClick={() => fillDemo(d.email)}
                className="px-2.5 py-1.5 border border-neutral-200 rounded-lg text-left hover:bg-[#F6F8F5] text-[#123B2A] font-medium"
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-neutral-600">
          New to Trimaan?{' '}
          <Link to="/register" className="font-semibold text-[#123B2A] hover:underline">
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [role, setRole] = useState<'buyer' | 'seller' | 'agent' | 'builder'>('buyer');

  const { register, handleSubmit, formState: { isSubmitting } } = useForm<{
    name: string;
    email: string;
    phone: string;
    whatsapp?: string;
    password: string;
    companyName?: string;
    officeAddress?: string;
    reraNumber?: string;
  }>();

  const onSubmit = async (data: any) => {
    try {
      const user = await registerUser({ ...data, role });
      showToast('Account created successfully.', 'success');
      navigate(getRoleRedirect(user.role), { replace: true });
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Registration failed.', 'error');
    }
  };

  return (
    <div className="bg-[#F6F8F5] min-h-[calc(100vh-4rem)] py-12 px-4">
      <SeoHead
        title="Register | Trimaan Real Estate And Developer"
        description="Register as a buyer, property owner, agent, or developer on Trimaan."
        noIndex
      />
      <div className="max-w-lg mx-auto bg-white border border-neutral-200 rounded-xl p-8">
        <h1 className="font-display text-2xl font-bold text-[#123B2A]">Create Your Account</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Select your role to personalize your Trimaan marketplace workspace.
        </p>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { key: 'buyer', label: 'Buyer' },
            { key: 'seller', label: 'Seller / Owner' },
            { key: 'agent', label: 'Agent' },
            { key: 'builder', label: 'Builder' },
          ].map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRole(r.key as any)}
              className={`py-2 px-3 text-xs font-medium rounded-lg border transition-colors ${
                role === r.key
                  ? 'bg-[#123B2A] text-white border-[#123B2A]'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:bg-[#F6F8F5]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-600 mb-1">Full Name *</label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                {...register('name', { required: true })}
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-1">Email *</label>
              <input
                type="email"
                required
                {...register('email', { required: true })}
                className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-600 mb-1">Mobile Number *</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  {...register('phone', { required: true })}
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {(role === 'agent' || role === 'builder') && (
            <div className="p-4 bg-[#F6F8F5] rounded-lg border border-neutral-200 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#123B2A]">
                <Building2 className="w-4 h-4" />
                <span>Business / RERA Information</span>
              </div>
              <input
                type="text"
                placeholder="Company / Agency Name"
                {...register('companyName')}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
              />
              <input
                type="text"
                placeholder="Office Address"
                {...register('officeAddress')}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
              />
              <input
                type="text"
                placeholder="RERA Registration Number (Optional)"
                {...register('reraNumber')}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-neutral-600 mb-1">
              Password (min 6 characters) *
            </label>
            <input
              type="password"
              required
              minLength={6}
              {...register('password', { required: true, minLength: 6 })}
              className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 bg-[#123B2A] text-white text-sm font-semibold rounded-lg hover:bg-[#0B261B] disabled:opacity-50"
          >
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-neutral-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#123B2A] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [devToken, setDevToken] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      showToast(res.data.message, 'success');
      if (res.data.devResetToken) setDevToken(res.data.devResetToken);
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Request failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#F6F8F5] min-h-[calc(100vh-4rem)] py-14 px-4">
      <SeoHead title="Forgot Password | Trimaan Real Estate" description="Reset your account password." noIndex />
      <div className="max-w-md mx-auto bg-white border border-neutral-200 rounded-xl p-8">
        <h1 className="font-display text-2xl font-bold text-[#123B2A]">Reset Password</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Enter your registered email address to receive a password reset link.
        </p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#123B2A] text-white text-sm font-semibold rounded-lg"
          >
            {loading ? 'Sending...' : 'Request Reset Link'}
          </button>
        </form>
        {devToken && (
          <div className="mt-4 p-3 bg-[#F6F8F5] border border-neutral-200 rounded-lg text-xs">
            <p className="font-medium text-[#123B2A]">SMTP not configured — Dev Reset Link:</p>
            <Link to={`/reset-password?token=${devToken}`} className="text-[#123B2A] underline break-all">
              Click here to reset password
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', { token, newPassword });
      showToast(res.data.message, 'success');
      navigate('/login');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Could not reset password.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#F6F8F5] min-h-[calc(100vh-4rem)] py-14 px-4">
      <SeoHead title="Set New Password | Trimaan Real Estate" description="Set a new password." noIndex />
      <div className="max-w-md mx-auto bg-white border border-neutral-200 rounded-xl p-8">
        <h1 className="font-display text-2xl font-bold text-[#123B2A]">Choose a New Password</h1>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <input
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Reset token"
            className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg font-mono"
          />
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 6 characters)"
            className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#123B2A] text-white text-sm font-semibold rounded-lg"
          >
            {loading ? 'Updating...' : 'Reset Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
