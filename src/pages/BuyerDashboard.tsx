import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Heart,
  Clock,
  MessageSquare,
  Calendar,
  Bell,
  User as UserIcon,
  Lock,
  Trash2,
  CheckCheck,
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SeoHead } from '../components/SeoHead';
import { PropertyCard } from '../components/PropertyCard';
import type { Property, InquiryItem, SiteVisitItem, NotificationItem } from '../types';

type Tab =
  | 'overview'
  | 'saved'
  | 'recent'
  | 'inquiries'
  | 'visits'
  | 'notifications'
  | 'profile'
  | 'password';

export function BuyerDashboard() {
  const { user, refreshUser, toggleFavorite } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>('overview');
  const [saved, setSaved] = useState<Property[]>([]);
  const [recent, setRecent] = useState<Property[]>([]);
  const [recommended, setRecommended] = useState<Property[]>([]);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [visits, setVisits] = useState<SiteVisitItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Profile state
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [whatsapp, setWhatsapp] = useState(user?.whatsapp || '');
  const [otpInput, setOtpInput] = useState('');
  const [devOtp, setDevOtp] = useState('');

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [favRes, recRes, inqRes, visRes, notRes, recPropRes] = await Promise.all([
        api.get('/favorites'),
        api.get('/recent-views'),
        api.get('/inquiries/my'),
        api.get('/visits/my'),
        api.get('/notifications'),
        api.get('/properties?featured=true&limit=3'),
      ]);
      setSaved(favRes.data.items || []);
      setRecent(recRes.data.items || []);
      setInquiries(inqRes.data.items || []);
      setVisits(visRes.data.items || []);
      setNotifications(notRes.data.items || []);
      setRecommended(recPropRes.data.items || []);
    } catch {
      showToast('Failed to load some dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleRemoveFav = async (propertyId: string) => {
    await toggleFavorite(propertyId);
    setSaved((prev) => prev.filter((p) => p._id !== propertyId));
    showToast('Removed from saved properties.', 'success');
  };

  const handleCancelVisit = async (visitId: string) => {
    await api.patch(`/visits/${visitId}`, { status: 'Cancelled' });
    setVisits((prev) => prev.map((v) => (v._id === visitId ? { ...v, status: 'Cancelled' } : v)));
    showToast('Site visit cancelled.', 'info');
  };

  const handleMarkAllRead = async () => {
    await api.post('/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', { name, phone, whatsapp });
      await refreshUser();
      showToast('Profile updated.', 'success');
    } catch {
      showToast('Could not update profile.', 'error');
    }
  };

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/auth/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated successfully.', 'success');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Could not update password.', 'error');
    }
  };

  const handleSendOtp = async () => {
    const res = await api.post('/auth/send-otp');
    setDevOtp(res.data.devOtpPreview || '');
    showToast(res.data.message, 'info');
  };

  const handleVerifyOtp = async () => {
    try {
      await api.post('/auth/verify-otp', { otp: otpInput });
      await refreshUser();
      setOtpInput('');
      setDevOtp('');
      showToast('Mobile number verified.', 'success');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'OTP verification failed.', 'error');
    }
  };

  const navItems: Array<{ key: Tab; label: string; icon: any }> = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'saved', label: `Saved (${saved.length})`, icon: Heart },
    { key: 'recent', label: 'Recently Viewed', icon: Clock },
    { key: 'inquiries', label: `My Inquiries (${inquiries.length})`, icon: MessageSquare },
    { key: 'visits', label: `Site Visits (${visits.length})`, icon: Calendar },
    { key: 'notifications', label: 'Notifications', icon: Bell },
    { key: 'profile', label: 'My Profile', icon: UserIcon },
    { key: 'password', label: 'Change Password', icon: Lock },
  ];

  return (
    <div className="bg-[#F6F8F5] min-h-screen py-8">
      <SeoHead title="Buyer Dashboard | Trimaan Real Estate" description="Manage saved properties, inquiries, and site visits." noIndex />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-8">
        <aside className="lg:w-64 shrink-0 bg-white border border-neutral-200 rounded-xl p-4 h-fit">
          <div className="pb-4 mb-3 border-b border-neutral-100">
            <p className="font-display font-semibold text-[#123B2A] truncate">{user?.name}</p>
            <p className="text-xs text-neutral-500">Buyer Account</p>
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg transition-colors text-left ${
                  tab === item.key
                    ? 'bg-[#123B2A] text-white font-medium'
                    : 'text-neutral-700 hover:bg-[#F6F8F5]'
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <main className="flex-1 min-w-0 space-y-6">
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Saved Properties', value: saved.length },
                  { label: 'Inquiries Sent', value: inquiries.length },
                  { label: 'Scheduled Visits', value: visits.length },
                  { label: 'Unread Alerts', value: notifications.filter((n) => !n.isRead).length },
                ].map((stat) => (
                  <div key={stat.label} className="bg-white border border-neutral-200 rounded-xl p-5">
                    <p className="text-xs text-neutral-500">{stat.label}</p>
                    <p className="mt-1 font-display text-2xl font-bold text-[#123B2A] tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-neutral-200 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-lg font-semibold text-[#123B2A]">
                    Recommended Properties
                  </h2>
                  <Link to="/search" className="text-xs font-medium text-[#123B2A] hover:underline">
                    Browse all
                  </Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {recommended.map((p) => (
                    <PropertyCard key={p._id} property={p} />
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'saved' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold text-[#123B2A] mb-4">
                Saved Properties
              </h2>
              {loading ? (
                <p className="text-sm text-neutral-500">Loading saved properties...</p>
              ) : saved.length === 0 ? (
                <p className="text-sm text-neutral-600">
                  No saved properties yet. <Link to="/search" className="text-[#123B2A] underline">Browse listings</Link>.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {saved.map((prop) => (
                    <div key={prop._id} className="relative">
                      <PropertyCard property={prop} />
                      <button
                        type="button"
                        onClick={() => void handleRemoveFav(prop._id)}
                        className="mt-2 inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove from favourites
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'recent' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold text-[#123B2A] mb-4">
                Recently Viewed Properties
              </h2>
              {recent.length === 0 ? (
                <p className="text-sm text-neutral-600">Properties you open while signed in appear here.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {recent.map((prop) => (
                    <PropertyCard key={prop._id} property={prop} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'inquiries' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold text-[#123B2A] mb-4">
                My Inquiries &amp; Contacted Owners
              </h2>
              {inquiries.length === 0 ? (
                <p className="text-sm text-neutral-600">You have not sent any property inquiries yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-neutral-200 text-xs text-neutral-500">
                      <tr>
                        <th className="py-2.5 pr-4">Property</th>
                        <th className="py-2.5 pr-4">Message</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {inquiries.map((inq) => (
                        <tr key={inq._id}>
                          <td className="py-3 pr-4">
                            <p className="font-medium text-[#123B2A]">{inq.propertyCode}</p>
                            <p className="text-xs text-neutral-500 line-clamp-1">{inq.propertyTitle}</p>
                          </td>
                          <td className="py-3 pr-4 text-xs text-neutral-600 max-w-xs">{inq.message}</td>
                          <td className="py-3 pr-4 font-medium text-xs">{inq.status}</td>
                          <td className="py-3 text-xs text-neutral-500 tabular-nums">
                            {new Date(inq.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'visits' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold text-[#123B2A] mb-4">
                Scheduled Site Visits
              </h2>
              {visits.length === 0 ? (
                <p className="text-sm text-neutral-600">No site visits scheduled yet.</p>
              ) : (
                <div className="space-y-3">
                  {visits.map((v) => (
                    <div
                      key={v._id}
                      className="border border-neutral-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs font-mono text-[#123B2A]">{v.propertyCode}</p>
                        <p className="font-medium text-sm text-[#252B27]">{v.propertyTitle}</p>
                        <p className="text-xs text-neutral-500 mt-1 tabular-nums">
                          {v.preferredDate} at {v.preferredTime} · Status: <strong>{v.status}</strong>
                        </p>
                      </div>
                      {v.status === 'Requested' && (
                        <button
                          type="button"
                          onClick={() => void handleCancelVisit(v._id)}
                          className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
                        >
                          Cancel Visit
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'notifications' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-semibold text-[#123B2A]">
                  Notification Center
                </h2>
                <button
                  type="button"
                  onClick={() => void handleMarkAllRead()}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#123B2A] hover:underline"
                >
                  <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                </button>
              </div>
              <div className="space-y-2.5">
                {notifications.map((n) => (
                  <div
                    key={n._id}
                    className={`p-3.5 rounded-lg border text-sm ${
                      n.isRead ? 'border-neutral-200 bg-white' : 'border-[#C6A15B] bg-[#F6F8F5]'
                    }`}
                  >
                    <p className="font-medium text-[#123B2A]">{n.title}</p>
                    <p className="text-xs text-neutral-600 mt-0.5">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'profile' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-6">
              <h2 className="font-display text-lg font-semibold text-[#123B2A]">My Profile</h2>
              <form onSubmit={handleProfileSave} className="space-y-4 max-w-md">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">WhatsApp</label>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#123B2A] text-white text-sm font-medium rounded-lg"
                >
                  Save Profile
                </button>
              </form>

              <div className="pt-5 border-t border-neutral-200 max-w-md space-y-3">
                <p className="text-xs font-semibold text-[#123B2A]">Account Verification</p>
                <p className="text-xs text-neutral-600">
                  Email Verified: <strong>{user?.emailVerified ? 'Yes' : 'No'}</strong> · Mobile Verified:{' '}
                  <strong>{user?.mobileVerified ? 'Yes' : 'No'}</strong>
                </p>
                {!user?.mobileVerified && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => void handleSendOtp()}
                      className="px-3.5 py-1.5 text-xs font-medium border border-[#123B2A] text-[#123B2A] rounded-lg"
                    >
                      Send Mobile OTP
                    </button>
                    {devOtp && (
                      <p className="text-xs text-neutral-500">
                        Dev OTP preview: <code className="font-mono font-semibold">{devOtp}</code>
                      </p>
                    )}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        placeholder="Enter 6-digit OTP"
                        className="px-3 py-1.5 text-sm border border-neutral-300 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => void handleVerifyOtp()}
                        className="px-4 py-1.5 text-xs font-medium bg-[#123B2A] text-white rounded-lg"
                      >
                        Verify OTP
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'password' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold text-[#123B2A] mb-4">
                Change Password
              </h2>
              <form onSubmit={handlePasswordSave} className="space-y-4 max-w-md">
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current password"
                  className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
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
                  className="px-5 py-2.5 bg-[#123B2A] text-white text-sm font-medium rounded-lg"
                >
                  Update Password
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
