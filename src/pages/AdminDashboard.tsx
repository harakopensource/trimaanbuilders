import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Clock,
  Building2,
  Users,
  MessageSquare,
  FolderTree,
  MapPin,
  Star,
  Settings,
  BarChart3,
  Check,
  X,
  AlertTriangle,
  ShieldCheck,
  Download,
  Trash2,
  Plus,
  Mail,
  RefreshCw,
  Search,
  Send,
  Eye,
} from 'lucide-react';
import api from '../lib/api';
import { useToast } from '../context/ToastContext';
import { SeoHead } from '../components/SeoHead';
import { formatINR, getCoverImage } from '../lib/format';
import type {
  Property,
  User,
  InquiryItem,
  CategoryItem,
  LocationItem,
  WebsiteSettings,
  EmailActivityLogItem,
  EmailConfigStatus,
} from '../types';

type AdminTab =
  | 'overview'
  | 'pending'
  | 'properties'
  | 'users'
  | 'inquiries'
  | 'email_logs'
  | 'categories'
  | 'locations'
  | 'featured'
  | 'settings'
  | 'analytics';

export function AdminDashboard() {
  const { showToast, confirmAction } = useToast();
  const [tab, setTab] = useState<AdminTab>('overview');

  const [stats, setStats] = useState<Record<string, number>>({});
  const [analytics, setAnalytics] = useState<any>({});
  const [properties, setProperties] = useState<Property[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [contactMessages, setContactMessages] = useState<any[]>([]);
  const [emailConfig, setEmailConfig] = useState<EmailConfigStatus | null>(null);
  const [emailLogs, setEmailLogs] = useState<EmailActivityLogItem[]>([]);
  const [emailLogStats, setEmailLogStats] = useState({
    total: 0,
    sent: 0,
    failed: 0,
    notConfigured: 0,
  });
  const [emailLogFilter, setEmailLogFilter] = useState<
    'ALL' | 'SENT' | 'FAILED' | 'NOT_CONFIGURED' | 'contact_form' | 'contact_retry' | 'test_email'
  >('ALL');
  const [emailLogSearch, setEmailLogSearch] = useState('');
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [refreshingLogs, setRefreshingLogs] = useState(false);
  const [inspectEmailLog, setInspectEmailLog] = useState<EmailActivityLogItem | null>(null);
  const [testingEmail, setTestingEmail] = useState(false);
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);

  const [propSearch, setPropSearch] = useState('');
  const [propStatusFilter, setPropStatusFilter] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');

  // Review / Reject / Correction Modal
  const [inspectProp, setInspectProp] = useState<Property | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Property | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [correctionTarget, setCorrectionTarget] = useState<Property | null>(null);
  const [correctionNotes, setCorrectionNotes] = useState('');

  // New Category / Location form
  const [newCatName, setNewCatName] = useState('');
  const [newCatSubs, setNewCatSubs] = useState('');
  const [newLocCity, setNewLocCity] = useState('');
  const [newLocState, setNewLocState] = useState('Punjab');

  const loadAll = useCallback(async () => {
    try {
      const [
        statsRes,
        propRes,
        userRes,
        inqRes,
        catRes,
        locRes,
        setRes,
        logRes,
        repRes,
        contactRes,
        emailLogRes,
      ] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/properties'),
        api.get('/admin/users'),
        api.get('/admin/inquiries'),
        api.get('/categories'),
        api.get('/locations'),
        api.get('/settings'),
        api.get('/admin/logs'),
        api.get('/admin/reports'),
        api.get('/admin/contacts'),
        api.get('/admin/email-logs'),
      ]);
      setStats(statsRes.data.stats || {});
      setAnalytics(statsRes.data.analytics || {});
      setProperties(propRes.data.items || []);
      setUsers(userRes.data.items || []);
      setInquiries(inqRes.data.items || []);
      setCategories(catRes.data.items || []);
      setLocations(locRes.data.items || []);
      setSettings(setRes.data.settings || null);
      setLogs(logRes.data.items || []);
      setReports(repRes.data.items || []);
      setContactMessages(contactRes.data.items || []);
      setEmailLogs(emailLogRes.data.items || []);
      setEmailLogStats(
        emailLogRes.data.stats || { total: 0, sent: 0, failed: 0, notConfigured: 0 }
      );
      setEmailConfig(emailLogRes.data.emailConfig || contactRes.data.emailConfig || null);
    } catch {
      showToast('Failed to load admin console data.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleApprove = async (prop: Property, verify = false) => {
    try {
      await api.patch(`/admin/properties/${prop._id}/approve`, { verify });
      showToast(`${prop.propertyCode} approved for public marketplace.`, 'success');
      setInspectProp(null);
      await loadAll();
    } catch {
      showToast('Approval failed.', 'error');
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    try {
      await api.patch(`/admin/properties/${rejectTarget._id}/reject`, { reason: rejectReason });
      showToast(`${rejectTarget.propertyCode} rejected.`, 'info');
      setRejectTarget(null);
      setRejectReason('');
      setInspectProp(null);
      await loadAll();
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Rejection failed.', 'error');
    }
  };

  const handleCorrectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionTarget) return;
    try {
      await api.patch(`/admin/properties/${correctionTarget._id}/corrections`, {
        notes: correctionNotes,
      });
      showToast(`Correction request sent for ${correctionTarget.propertyCode}.`, 'info');
      setCorrectionTarget(null);
      setCorrectionNotes('');
      setInspectProp(null);
      await loadAll();
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Failed to send correction request.', 'error');
    }
  };

  const handleToggleVerify = async (prop: Property) => {
    try {
      await api.patch(`/admin/properties/${prop._id}/verify`);
      showToast('Verification status updated.', 'success');
      await loadAll();
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Could not toggle verify.', 'error');
    }
  };

  const handleToggleFeature = async (prop: Property) => {
    try {
      await api.patch(`/admin/properties/${prop._id}/feature`);
      showToast('Featured status updated.', 'success');
      await loadAll();
    } catch {
      showToast('Could not update featured status.', 'error');
    }
  };

  const handleSuspendProp = async (prop: Property) => {
    await api.patch(`/admin/properties/${prop._id}/suspend`);
    showToast(`${prop.propertyCode} suspended.`, 'info');
    await loadAll();
  };

  const handleDeleteProp = async (prop: Property) => {
    const ok = await confirmAction({
      title: 'Delete Property',
      message: `Permanently delete ${prop.propertyCode}?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await api.delete(`/properties/${prop._id}`);
    showToast('Property deleted.', 'success');
    await loadAll();
  };

  const handleUpdateUser = async (userId: string, patch: Record<string, any>) => {
    await api.patch(`/admin/users/${userId}`, patch);
    showToast('User account updated.', 'success');
    await loadAll();
  };

  const handleUpdateInquiry = async (id: string, patch: Record<string, any>) => {
    await api.patch(`/inquiries/${id}`, patch);
    showToast('Inquiry updated.', 'success');
    await loadAll();
  };

  const handleExportInquiries = async () => {
    const res = await api.get('/inquiries/export', { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'trimaan-admin-inquiries.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRefreshEmailLogs = async () => {
    setRefreshingLogs(true);
    try {
      await loadAll();
    } finally {
      setRefreshingLogs(false);
    }
  };

  const handleTestEmail = async () => {
    setTestingEmail(true);
    try {
      const res = await api.post('/admin/contacts/test-email');
      showToast(res.data.message || 'Test email sent!', 'success');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Test email delivery failed.', 'error');
    } finally {
      setTestingEmail(false);
      await loadAll();
    }
  };

  const handleRetryContactEmail = async (contactSubmissionId: string) => {
    setRetryingId(contactSubmissionId);
    try {
      const res = await api.post(`/admin/contacts/${contactSubmissionId}/retry`);
      showToast(res.data.message || 'Contact email resent successfully.', 'success');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Retry delivery failed.', 'error');
    } finally {
      setRetryingId(null);
      await loadAll();
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/admin/categories', {
      name: newCatName,
      subcategories: newCatSubs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setNewCatName('');
    setNewCatSubs('');
    showToast('Category created.', 'success');
    await loadAll();
  };

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/admin/locations', { city: newLocCity, state: newLocState });
    setNewLocCity('');
    showToast('Location added.', 'success');
    await loadAll();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    await api.put('/admin/settings', settings);
    showToast('Website settings saved.', 'success');
  };

  const pendingProps = properties.filter((p) => p.approvalStatus === 'PENDING');
  const filteredProps = properties.filter((p) => {
    const matchStatus = propStatusFilter === 'ALL' || p.approvalStatus === propStatusFilter;
    const matchQ =
      !propSearch ||
      p.title.toLowerCase().includes(propSearch.toLowerCase()) ||
      p.propertyCode.toLowerCase().includes(propSearch.toLowerCase()) ||
      p.location.city.toLowerCase().includes(propSearch.toLowerCase());
    return matchStatus && matchQ;
  });

  const filteredUsers = users.filter(
    (u) =>
      !userSearch ||
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const emailIssueCount = emailLogStats.failed + emailLogStats.notConfigured;

  const filteredEmailLogs = emailLogs.filter((entry) => {
    const matchesFilter =
      emailLogFilter === 'ALL' ||
      entry.status === emailLogFilter ||
      entry.category === emailLogFilter;
    const q = emailLogSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      entry.recipient.toLowerCase().includes(q) ||
      (entry.senderName || '').toLowerCase().includes(q) ||
      (entry.senderEmail || '').toLowerCase().includes(q) ||
      (entry.senderPhone || '').toLowerCase().includes(q) ||
      entry.subject.toLowerCase().includes(q) ||
      (entry.errorCode || '').toLowerCase().includes(q) ||
      (entry.errorMessage || '').toLowerCase().includes(q) ||
      (entry.providerMessageId || '').toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const hasRecentAuthFailure = emailLogs.some(
    (e) => e.status === 'FAILED' && e.errorCode === 'EAUTH'
  );

  const hasRecentActivationRequired = emailLogs.some(
    (e) => e.status === 'FAILED' && e.errorCode === 'ACTIVATION_REQUIRED'
  );

  return (
    <div className="bg-[#F6F8F5] min-h-screen py-8">
      <SeoHead title="Admin Panel | Trimaan Real Estate" description="Trimaan administration panel." noIndex />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <aside className="lg:w-64 shrink-0 bg-white border border-neutral-200 rounded-xl p-4 h-fit">
          <div className="pb-4 mb-3 border-b border-neutral-100">
            <p className="font-display font-bold text-[#123B2A]">Trimaan Admin</p>
            <p className="text-xs text-neutral-500">Marketplace Operations</p>
          </div>
          <nav className="space-y-1">
            {[
              { key: 'overview', label: 'Overview', icon: LayoutDashboard },
              { key: 'pending', label: `Pending Approvals (${pendingProps.length})`, icon: Clock },
              { key: 'properties', label: 'All Properties', icon: Building2 },
              { key: 'users', label: 'User Management', icon: Users },
              { key: 'inquiries', label: 'Inquiry CRM', icon: MessageSquare },
              {
                key: 'email_logs',
                label: 'Email Activity',
                icon: Mail,
                badge: emailIssueCount > 0 ? emailIssueCount : undefined,
              },
              { key: 'categories', label: 'Categories', icon: FolderTree },
              { key: 'locations', label: 'Locations', icon: MapPin },
              { key: 'featured', label: 'Featured Listings', icon: Star },
              { key: 'settings', label: 'Website Settings', icon: Settings },
              { key: 'analytics', label: 'Reports & Logs', icon: BarChart3 },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key as AdminTab)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm rounded-lg transition-colors text-left ${
                  tab === item.key
                    ? 'bg-[#123B2A] text-white font-medium'
                    : 'text-neutral-700 hover:bg-[#F6F8F5]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-bold rounded tabular-nums shrink-0 ${
                      tab === item.key
                        ? 'bg-[#C6A15B] text-[#123B2A]'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        <main className="flex-1 min-w-0 space-y-6">
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Properties', value: stats.totalProperties || 0 },
                  { label: 'Pending Approval', value: stats.pendingProperties || 0 },
                  { label: 'Approved Live', value: stats.approvedProperties || 0 },
                  { label: 'Rejected', value: stats.rejectedProperties || 0 },
                  { label: 'Featured Listings', value: stats.featuredProperties || 0 },
                  { label: 'Total Users', value: stats.totalUsers || 0 },
                  { label: 'Buyers / Sellers', value: `${stats.totalBuyers || 0} / ${stats.totalSellers || 0}` },
                  { label: 'Agents / Builders', value: `${stats.totalAgents || 0} / ${stats.totalBuilders || 0}` },
                  { label: 'Total Inquiries', value: stats.totalInquiries || 0 },
                  { label: 'Open Reports', value: stats.openReports || 0 },
                ].map((k) => (
                  <div key={k.label} className="bg-white border border-neutral-200 rounded-xl p-4">
                    <p className="text-xs text-neutral-500">{k.label}</p>
                    <p className="mt-1 font-display text-2xl font-bold text-[#123B2A] tabular-nums">
                      {k.value}
                    </p>
                  </div>
                ))}
              </div>

              {pendingProps.length > 0 && (
                <div className="bg-white border border-neutral-200 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-lg font-semibold text-[#123B2A]">
                      Pending Approvals Requiring Action
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('pending')}
                      className="text-xs font-semibold text-[#123B2A] underline"
                    >
                      Open Approval Queue
                    </button>
                  </div>
                  <div className="space-y-3">
                    {pendingProps.slice(0, 3).map((p) => (
                      <div key={p._id} className="p-4 border border-neutral-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <p className="font-mono text-xs text-[#123B2A]">{p.propertyCode}</p>
                          <p className="font-medium text-sm">{p.title}</p>
                          <p className="text-xs text-neutral-500">
                            {p.location.locality}, {p.location.city} · {formatINR(p.pricing.expectedPrice, p.purpose)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleApprove(p, true)}
                            className="px-3 py-1.5 text-xs font-medium bg-[#123B2A] text-white rounded-lg"
                          >
                            Approve &amp; Verify
                          </button>
                          <button
                            type="button"
                            onClick={() => setInspectProp(p)}
                            className="px-3 py-1.5 text-xs font-medium border border-neutral-300 rounded-lg"
                          >
                            Review Details
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'pending' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold text-[#123B2A] mb-4">
                Property Approval Queue ({pendingProps.length})
              </h2>
              {pendingProps.length === 0 ? (
                <p className="text-sm text-neutral-600">All submitted properties have been reviewed.</p>
              ) : (
                <div className="space-y-4">
                  {pendingProps.map((prop) => (
                    <div key={prop._id} className="border border-neutral-200 rounded-xl p-5 flex flex-col md:flex-row gap-4 justify-between">
                      <div className="flex gap-4">
                        <img
                          src={getCoverImage(prop.media?.images)}
                          alt={prop.title}
                          className="w-28 h-20 rounded-lg object-cover border border-neutral-200 shrink-0"
                        />
                        <div>
                          <p className="font-mono text-xs font-semibold text-[#123B2A]">{prop.propertyCode}</p>
                          <h3 className="font-display font-semibold text-base text-[#252B27]">{prop.title}</h3>
                          <p className="text-xs text-neutral-600 mt-0.5">
                            {prop.category} · {prop.subcategory} · {prop.location.locality}, {prop.location.city}
                          </p>
                          <p className="text-sm font-bold text-[#123B2A] mt-1 tabular-nums">
                            {formatINR(prop.pricing.expectedPrice, prop.purpose)}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0 self-start md:self-center">
                        <button
                          type="button"
                          onClick={() => setInspectProp(prop)}
                          className="px-3 py-2 text-xs font-medium border border-neutral-300 rounded-lg hover:bg-[#F6F8F5]"
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleApprove(prop, true)}
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold bg-[#123B2A] text-white rounded-lg hover:bg-[#0B261B]"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => setCorrectionTarget(prop)}
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium border border-amber-300 text-amber-800 rounded-lg hover:bg-amber-50"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" /> Corrections
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectTarget(prop)}
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium border border-red-200 text-red-700 rounded-lg hover:bg-red-50"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'properties' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold text-[#123B2A]">
                  All Properties ({filteredProps.length})
                </h2>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={propSearch}
                    onChange={(e) => setPropSearch(e.target.value)}
                    placeholder="Search code, title, city..."
                    className="px-3 py-1.5 text-sm border border-neutral-300 rounded-lg"
                  />
                  <select
                    value={propStatusFilter}
                    onChange={(e) => setPropStatusFilter(e.target.value)}
                    className="px-2.5 py-1.5 text-sm border border-neutral-300 rounded-lg bg-white"
                  >
                    <option value="ALL">All Status</option>
                    <option value="PENDING">PENDING</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="REJECTED">REJECTED</option>
                    <option value="CORRECTION_REQUESTED">CORRECTIONS</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-neutral-200 text-neutral-500">
                    <tr>
                      <th className="py-2.5 pr-3">Code / Title</th>
                      <th className="py-2.5 pr-3">City</th>
                      <th className="py-2.5 pr-3">Price</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {filteredProps.map((p) => (
                      <tr key={p._id}>
                        <td className="py-3 pr-3 max-w-xs">
                          <p className="font-mono font-semibold text-[#123B2A]">{p.propertyCode}</p>
                          <p className="truncate font-medium text-[#252B27]">{p.title}</p>
                        </td>
                        <td className="py-3 pr-3">{p.location.city}</td>
                        <td className="py-3 pr-3 tabular-nums font-medium">
                          {formatINR(p.pricing.expectedPrice, p.purpose)}
                        </td>
                        <td className="py-3 pr-3 font-semibold">{p.approvalStatus}</td>
                        <td className="py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {p.approvalStatus !== 'APPROVED' && (
                              <button
                                type="button"
                                onClick={() => void handleApprove(p, false)}
                                className="px-2 py-1 bg-[#123B2A] text-white rounded"
                              >
                                Approve
                              </button>
                            )}
                            {p.approvalStatus === 'APPROVED' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void handleToggleVerify(p)}
                                  className={`px-2 py-1 border rounded ${
                                    p.isVerified ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'border-neutral-300'
                                  }`}
                                >
                                  {p.isVerified ? 'Verified' : 'Verify'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleToggleFeature(p)}
                                  className={`px-2 py-1 border rounded ${
                                    p.isFeatured ? 'bg-amber-50 border-amber-300 text-amber-800' : 'border-neutral-300'
                                  }`}
                                >
                                  {p.isFeatured ? 'Featured' : 'Feature'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleSuspendProp(p)}
                                  className="px-2 py-1 border border-neutral-300 rounded text-neutral-600"
                                >
                                  Suspend
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleDeleteProp(p)}
                              className="px-2 py-1 border border-red-200 text-red-700 rounded"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold text-[#123B2A]">
                  User Management ({filteredUsers.length})
                </h2>
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search user name or email..."
                  className="px-3 py-1.5 text-sm border border-neutral-300 rounded-lg"
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-neutral-200 text-neutral-500">
                    <tr>
                      <th className="py-2.5 pr-3">Name / Email</th>
                      <th className="py-2.5 pr-3">Phone</th>
                      <th className="py-2.5 pr-3">Role</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5">Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {filteredUsers.map((u) => (
                      <tr key={u._id}>
                        <td className="py-3 pr-3">
                          <p className="font-medium text-[#252B27]">{u.name}</p>
                          <p className="text-neutral-500">{u.email}</p>
                        </td>
                        <td className="py-3 pr-3 tabular-nums">{u.phone}</td>
                        <td className="py-3 pr-3">
                          <select
                            value={u.role}
                            onChange={(e) => void handleUpdateUser(u._id, { role: e.target.value })}
                            className="px-2 py-1 border border-neutral-300 rounded bg-white"
                          >
                            {['buyer', 'seller', 'agent', 'builder', 'admin', 'super_admin'].map((r) => (
                              <option key={r}>{r}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 pr-3 font-medium">
                          {u.isSuspended ? 'Suspended' : u.isActive ? 'Active' : 'Inactive'}
                        </td>
                        <td className="py-3">
                          <button
                            type="button"
                            onClick={() => void handleUpdateUser(u._id, { isSuspended: !u.isSuspended })}
                            className="px-2.5 py-1 border border-neutral-300 rounded hover:bg-[#F6F8F5]"
                          >
                            {u.isSuspended ? 'Restore' : 'Suspend'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'inquiries' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-[#123B2A]">
                  Inquiry &amp; Lead CRM ({inquiries.length})
                </h2>
                <button
                  type="button"
                  onClick={() => void handleExportInquiries()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-neutral-300 rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-neutral-200 text-neutral-500">
                    <tr>
                      <th className="py-2 pr-3">Buyer</th>
                      <th className="py-2 pr-3">Property</th>
                      <th className="py-2 pr-3">Message</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {inquiries.map((inq) => (
                      <tr key={inq._id}>
                        <td className="py-3 pr-3">
                          <p className="font-medium">{inq.buyerName}</p>
                          <p className="text-neutral-500">{inq.buyerPhone}</p>
                        </td>
                        <td className="py-3 pr-3 font-mono text-[#123B2A]">{inq.propertyCode}</td>
                        <td className="py-3 pr-3 max-w-xs text-neutral-600">{inq.message}</td>
                        <td className="py-3">
                          <select
                            value={inq.status}
                            onChange={(e) => void handleUpdateInquiry(inq._id, { status: e.target.value })}
                            className="px-2 py-1 border border-neutral-300 rounded bg-white"
                          >
                            {['New', 'Contacted', 'Follow-up', 'Site Visit Scheduled', 'Interested', 'Converted', 'Closed'].map(
                              (s) => (
                                <option key={s}>{s}</option>
                              )
                            )}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Contact Us Form Submissions */}
              <div className="pt-6 mt-6 border-t border-neutral-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#123B2A]">
                      Contact Form Submissions ({contactMessages.length})
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Target recipient:{' '}
                      <span className="font-mono font-semibold text-[#123B2A]">
                        {emailConfig?.recipient || 'md.swics@gmail.com'}
                      </span>{' '}
                      · Email transport:{' '}
                      {emailConfig?.configured ? (
                        <span className="text-emerald-700 font-semibold">
                          Configured ({emailConfig.provider.toUpperCase()})
                        </span>
                      ) : (
                        <span className="text-amber-700 font-semibold">
                          Not Configured (Set SMTP_USER &amp; SMTP_PASS or RESEND_API_KEY in Secrets)
                        </span>
                      )}
                    </p>
                  </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setTab('email_logs')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-neutral-300 rounded-lg hover:bg-[#F6F8F5]"
                      >
                        View Email Activity Log
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleTestEmail()}
                        disabled={testingEmail}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#123B2A] text-white rounded-lg hover:bg-[#0B261B] disabled:opacity-50"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#C6A15B]" />
                        <span>{testingEmail ? 'Sending Test...' : 'Send Test Email'}</span>
                      </button>
                    </div>
                  </div>

                  {contactMessages.length === 0 ? (
                    <p className="text-xs text-neutral-500">No contact form submissions recorded yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="border-b border-neutral-200 text-neutral-500">
                          <tr>
                            <th className="py-2 pr-3">Sender</th>
                            <th className="py-2 pr-3">Subject &amp; Message</th>
                            <th className="py-2 pr-3">Email Delivery</th>
                            <th className="py-2 pr-3">Received</th>
                            <th className="py-2">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100">
                          {contactMessages.map((cm) => (
                            <tr key={cm._id}>
                              <td className="py-3 pr-3">
                                <p className="font-medium text-[#252B27]">{cm.name}</p>
                                <p className="text-neutral-500">{cm.email}</p>
                                {cm.phone && <p className="text-neutral-500 tabular-nums">{cm.phone}</p>}
                              </td>
                              <td className="py-3 pr-3 max-w-md">
                                <p className="font-semibold text-[#123B2A]">{cm.subject}</p>
                                <p className="text-neutral-600 mt-0.5 whitespace-pre-wrap">{cm.message}</p>
                              </td>
                              <td className="py-3 pr-3">
                                {cm.emailSent ? (
                                  <span className="text-emerald-700 font-semibold">
                                    Sent ({cm.emailProvider})
                                  </span>
                                ) : (
                                  <div className="space-y-0.5">
                                    <span className="text-amber-700 font-semibold">Not Emailed</span>
                                    {cm.emailError && (
                                      <p className="text-[11px] text-red-600 max-w-xs">{cm.emailError}</p>
                                    )}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 pr-3 text-neutral-500 tabular-nums">
                                {new Date(cm.createdAt).toLocaleString('en-IN')}
                              </td>
                              <td className="py-3">
                                {!cm.emailSent && (
                                  <button
                                    type="button"
                                    onClick={() => void handleRetryContactEmail(cm._id)}
                                    disabled={retryingId === cm._id}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold border border-[#123B2A]/30 text-[#123B2A] rounded hover:bg-[#F6F8F5] disabled:opacity-50"
                                  >
                                    <RefreshCw
                                      className={`w-3 h-3 ${retryingId === cm._id ? 'animate-spin' : ''}`}
                                    />
                                    <span>{retryingId === cm._id ? 'Retrying...' : 'Retry'}</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

          {tab === 'categories' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-6">
              <h2 className="font-display text-lg font-semibold text-[#123B2A]">Category Management</h2>
              <form onSubmit={handleAddCategory} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Category name"
                  className="px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                />
                <input
                  type="text"
                  value={newCatSubs}
                  onChange={(e) => setNewCatSubs(e.target.value)}
                  placeholder="Subcategories (comma separated)"
                  className="px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 px-4 py-2 bg-[#123B2A] text-white text-sm font-medium rounded-lg"
                >
                  <Plus className="w-4 h-4" /> Add Category
                </button>
              </form>
              <div className="space-y-3">
                {categories.map((c) => (
                  <div key={c._id} className="p-4 border border-neutral-200 rounded-lg flex justify-between items-start gap-4">
                    <div>
                      <p className="font-semibold text-sm text-[#123B2A]">{c.name}</p>
                      <p className="text-xs text-neutral-600 mt-1">{c.subcategories.join(' · ')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.delete(`/admin/categories/${c._id}`);
                        await loadAll();
                      }}
                      className="text-red-600 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'locations' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-6">
              <h2 className="font-display text-lg font-semibold text-[#123B2A]">Location Management</h2>
              <form onSubmit={handleAddLocation} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={newLocCity}
                  onChange={(e) => setNewLocCity(e.target.value)}
                  placeholder="City name (e.g., Ludhiana)"
                  className="px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                />
                <input
                  type="text"
                  required
                  value={newLocState}
                  onChange={(e) => setNewLocState(e.target.value)}
                  placeholder="State"
                  className="px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 px-4 py-2 bg-[#123B2A] text-white text-sm font-medium rounded-lg"
                >
                  <Plus className="w-4 h-4" /> Add City
                </button>
              </form>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {locations.map((loc) => (
                  <div key={loc._id} className="p-4 border border-neutral-200 rounded-lg flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-sm text-[#123B2A]">
                        {loc.city}, {loc.state}
                      </p>
                      <p className="text-xs text-neutral-500 mt-1">
                        {loc.localities.map((l) => l.name).join(', ') || 'No localities added yet'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.delete(`/admin/locations/${loc._id}`);
                        await loadAll();
                      }}
                      className="text-red-600 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'featured' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#123B2A]">
                Featured Property Management
              </h2>
              <div className="space-y-2.5">
                {properties
                  .filter((p) => p.approvalStatus === 'APPROVED')
                  .map((p) => (
                    <div key={p._id} className="p-3.5 border border-neutral-200 rounded-lg flex items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs text-[#123B2A]">{p.propertyCode}</p>
                        <p className="text-sm font-medium">{p.title}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleToggleFeature(p)}
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border ${
                          p.isFeatured
                            ? 'bg-[#C6A15B] text-[#123B2A] border-[#C6A15B]'
                            : 'bg-white text-neutral-600 border-neutral-300'
                        }`}
                      >
                        {p.isFeatured ? 'Featured on Homepage' : 'Mark Featured'}
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {tab === 'settings' && settings && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold text-[#123B2A] mb-4">
                Website Settings
              </h2>
              <form onSubmit={handleSaveSettings} className="space-y-4 max-w-xl text-sm">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Brand Name</label>
                  <input
                    type="text"
                    value={settings.brandName}
                    onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Contact Phone</label>
                    <input
                      type="text"
                      value={settings.phone}
                      onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Contact Email</label>
                    <input
                      type="email"
                      value={settings.email}
                      onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Office Address</label>
                  <input
                    type="text"
                    value={settings.officeAddress}
                    onChange={(e) => setSettings({ ...settings, officeAddress: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">SEO Meta Title</label>
                  <input
                    type="text"
                    value={settings.seoTitle}
                    onChange={(e) => setSettings({ ...settings, seoTitle: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-neutral-700">
                  <input
                    type="checkbox"
                    checked={settings.requireMobileOtp}
                    onChange={(e) => setSettings({ ...settings, requireMobileOtp: e.target.checked })}
                  />
                  <span>Enable Mobile OTP Verification Requirement</span>
                </label>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#123B2A] text-white text-sm font-semibold rounded-lg"
                >
                  Save Settings
                </button>
              </form>
            </div>
          )}

          {tab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-neutral-200 rounded-xl p-6">
                  <h3 className="font-display text-base font-semibold text-[#123B2A] mb-3">
                    Properties by Category
                  </h3>
                  <div className="space-y-2 text-sm">
                    {(analytics.byCategory || []).map((c: any) => (
                      <div key={c._id} className="flex justify-between py-1.5 border-b border-neutral-100">
                        <span>{c._id}</span>
                        <strong className="tabular-nums">{c.count}</strong>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="bg-white border border-neutral-200 rounded-xl p-6">
                  <h3 className="font-display text-base font-semibold text-[#123B2A] mb-3">
                    Properties by Location
                  </h3>
                  <div className="space-y-2 text-sm">
                    {(analytics.byCity || []).map((c: any) => (
                      <div key={c._id} className="flex justify-between py-1.5 border-b border-neutral-100">
                        <span>{c._id}</span>
                        <strong className="tabular-nums">{c.count}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {reports.length > 0 && (
                <div className="bg-white border border-neutral-200 rounded-xl p-6">
                  <h3 className="font-display text-base font-semibold text-[#123B2A] mb-3">
                    Flagged Property Reports
                  </h3>
                  <div className="space-y-2 text-xs">
                    {reports.map((r) => (
                      <div key={r._id} className="p-3 border border-neutral-200 rounded-lg flex justify-between">
                        <div>
                          <span className="font-mono font-semibold text-[#123B2A]">{r.propertyCode}</span> ·{' '}
                          <strong>{r.reason}</strong>: {r.details}
                        </div>
                        <span className="font-semibold">{r.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white border border-neutral-200 rounded-xl p-6">
                <h3 className="font-display text-base font-semibold text-[#123B2A] mb-3">
                  Admin Audit Logs
                </h3>
                <div className="space-y-2 text-xs">
                  {logs.slice(0, 20).map((l) => (
                    <div key={l._id} className="flex justify-between py-2 border-b border-neutral-100">
                      <span>
                        <strong>{l.adminName}</strong> · {l.action} · {l.details}
                      </span>
                      <span className="text-neutral-400 tabular-nums">
                        {new Date(l.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'email_logs' && (
            <div className="space-y-6">
              {/* Diagnostics & Transport Configuration Banner */}
              <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#123B2A]">
                      Email Delivery Activity Log
                    </h2>
                    <p className="text-xs text-neutral-600 mt-1">
                      Tracks every contact form notification, manual retry, and diagnostic test sent to{' '}
                      <span className="font-mono font-semibold text-[#123B2A]">
                        {emailConfig?.recipient || 'md.swics@gmail.com'}
                      </span>
                      .
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleRefreshEmailLogs()}
                      disabled={refreshingLogs}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-neutral-300 rounded-lg hover:bg-[#F6F8F5] disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${refreshingLogs ? 'animate-spin' : ''}`} />
                      <span>Refresh</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleTestEmail()}
                      disabled={testingEmail}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#123B2A] text-white rounded-lg hover:bg-[#0B261B] disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5 text-[#C6A15B]" />
                      <span>{testingEmail ? 'Sending Test...' : 'Send Test Email'}</span>
                    </button>
                  </div>
                </div>

                {/* Active Provider & Diagnostic Guidance */}
                <div
                  className={`p-4 rounded-lg border text-xs ${
                    emailConfig?.configured
                      ? hasRecentAuthFailure || hasRecentActivationRequired
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-300 text-amber-950'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-1">
                      <p className="font-semibold">
                        Transport Status:{' '}
                        {emailConfig?.configured
                          ? `Configured via ${emailConfig.provider.toUpperCase()}${
                              emailConfig.smtpHost
                                ? ` (${emailConfig.smtpHost}:${emailConfig.smtpPort})`
                                : ''
                            }`
                          : 'Credentials Not Configured (Console Fallback Active)'}
                      </p>
                      {emailConfig?.sender && (
                        <p className="text-[11px] opacity-85">
                          Active Sender: <span className="font-mono">{emailConfig.sender}</span> · Target:{' '}
                          <span className="font-mono">{emailConfig.recipient}</span>
                        </p>
                      )}
                      {!emailConfig?.configured && (
                        <p className="text-[11px] leading-relaxed">
                          Add <span className="font-mono font-semibold">SMTP_USER</span> and a 16-character
                          Google App Password as <span className="font-mono font-semibold">SMTP_PASS</span>{' '}
                          (or set <span className="font-mono font-semibold">RESEND_API_KEY</span>) in
                          environment secrets, then restart the server and click Retry on failed logs below.
                        </p>
                      )}
                      {emailConfig?.configured && hasRecentActivationRequired && (
                        <p className="text-[11px] leading-relaxed">
                          One-time Gmail activation pending: FormSubmit sent an{' '}
                          <span className="font-semibold">&ldquo;Activate Form&rdquo;</span> email to{' '}
                          <span className="font-mono font-semibold">
                            {emailConfig.recipient || 'md.swics@gmail.com'}
                          </span>
                          . Open that inbox (check Spam if needed), click{' '}
                          <span className="font-semibold">Activate Form</span> once, and then click{' '}
                          <span className="font-semibold">Retry</span> on any pending logs below.
                        </p>
                      )}
                      {emailConfig?.configured && hasRecentAuthFailure && (
                        <p className="text-[11px] leading-relaxed">
                          Recent <span className="font-mono font-semibold">EAUTH</span> authentication errors
                          detected. For Gmail SMTP, ensure 2-Step Verification is enabled and{' '}
                          <span className="font-mono font-semibold">SMTP_PASS</span> uses a generated Google
                          App Password rather than your normal account password.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Total Attempts',
                    value: emailLogStats.total,
                    tone: 'text-[#123B2A]',
                  },
                  {
                    label: 'Delivered (SENT)',
                    value: emailLogStats.sent,
                    tone: 'text-emerald-700',
                  },
                  {
                    label: 'Delivery Failed',
                    value: emailLogStats.failed,
                    tone: emailLogStats.failed > 0 ? 'text-red-700' : 'text-neutral-700',
                  },
                  {
                    label: 'Missing Credentials',
                    value: emailLogStats.notConfigured,
                    tone: emailLogStats.notConfigured > 0 ? 'text-amber-700' : 'text-neutral-700',
                  },
                ].map((card) => (
                  <div key={card.label} className="bg-white border border-neutral-200 rounded-xl p-4">
                    <p className="text-xs text-neutral-500">{card.label}</p>
                    <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${card.tone}`}>
                      {card.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Filter Bar & Activity Log Table */}
              <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { key: 'ALL', label: `All (${emailLogs.length})` },
                        { key: 'SENT', label: 'Sent' },
                        { key: 'FAILED', label: 'Failed' },
                        { key: 'NOT_CONFIGURED', label: 'Not Configured' },
                        { key: 'contact_form', label: 'Contact Form' },
                        { key: 'contact_retry', label: 'Retries' },
                        { key: 'test_email', label: 'Test Emails' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setEmailLogFilter(f.key)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                          emailLogFilter === f.key
                            ? 'bg-[#123B2A] text-white border-[#123B2A]'
                            : 'bg-white text-neutral-700 border-neutral-200 hover:bg-[#F6F8F5]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full lg:w-72">
                    <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={emailLogSearch}
                      onChange={(e) => setEmailLogSearch(e.target.value)}
                      placeholder="Search sender, error code, subject..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs border border-neutral-300 rounded-lg"
                    />
                  </div>
                </div>

                {filteredEmailLogs.length === 0 ? (
                  <div className="py-10 text-center text-xs text-neutral-500 border border-dashed border-neutral-200 rounded-lg">
                    No email activity logs match the current filter. Submit the Contact Us form or click
                    &ldquo;Send Test Email&rdquo; above to record a delivery trace.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="border-b border-neutral-200 text-neutral-500">
                        <tr>
                          <th className="py-2.5 pr-3">Timestamp (IST)</th>
                          <th className="py-2.5 pr-3">Type</th>
                          <th className="py-2.5 pr-3">Sender &amp; Recipient</th>
                          <th className="py-2.5 pr-3">Subject &amp; Preview</th>
                          <th className="py-2.5 pr-3">Transport</th>
                          <th className="py-2.5 pr-3">Status &amp; Error</th>
                          <th className="py-2.5">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {filteredEmailLogs.map((entry) => {
                          const categoryLabel =
                            entry.category === 'contact_form'
                              ? 'Contact Form'
                              : entry.category === 'contact_retry'
                              ? 'Manual Retry'
                              : entry.category === 'test_email'
                              ? 'Test Email'
                              : entry.category === 'inquiry'
                              ? 'Inquiry'
                              : 'System';

                          return (
                            <tr key={entry._id} className="align-top">
                              <td className="py-3 pr-3 whitespace-nowrap text-neutral-600 tabular-nums">
                                {new Date(entry.createdAt).toLocaleString('en-IN', {
                                  timeZone: 'Asia/Kolkata',
                                })}
                              </td>
                              <td className="py-3 pr-3 whitespace-nowrap">
                                <span className="inline-block px-2 py-0.5 rounded bg-[#F6F8F5] border border-neutral-200 font-medium text-[#123B2A]">
                                  {categoryLabel}
                                </span>
                              </td>
                              <td className="py-3 pr-3">
                                <p className="font-medium text-[#252B27]">
                                  {entry.senderName || 'Website Visitor'}
                                </p>
                                {entry.senderEmail && (
                                  <p className="text-neutral-500">{entry.senderEmail}</p>
                                )}
                                {entry.senderPhone && (
                                  <p className="text-neutral-500 tabular-nums">{entry.senderPhone}</p>
                                )}
                                <p className="text-[11px] text-[#123B2A] font-mono mt-0.5">
                                  → {entry.recipient}
                                </p>
                              </td>
                              <td className="py-3 pr-3 max-w-xs">
                                <p className="font-semibold text-[#252B27] truncate">{entry.subject}</p>
                                {entry.messagePreview && (
                                  <p className="text-neutral-500 line-clamp-2 mt-0.5">
                                    {entry.messagePreview}
                                  </p>
                                )}
                              </td>
                              <td className="py-3 pr-3 whitespace-nowrap">
                                <p className="font-mono font-semibold text-neutral-700 uppercase">
                                  {entry.provider}
                                </p>
                                {entry.smtpHost && (
                                  <p className="text-[11px] text-neutral-500 font-mono">
                                    {entry.smtpHost}:{entry.smtpPort}
                                  </p>
                                )}
                                {typeof entry.durationMs === 'number' && (
                                  <p className="text-[11px] text-neutral-400 tabular-nums">
                                    {entry.durationMs} ms
                                  </p>
                                )}
                              </td>
                              <td className="py-3 pr-3 max-w-xs">
                                {entry.status === 'SENT' ? (
                                  <div className="space-y-0.5">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                                      <Check className="w-3 h-3" /> SENT
                                    </span>
                                    {entry.providerMessageId && (
                                      <p className="text-[11px] font-mono text-neutral-500 truncate max-w-[180px]">
                                        {entry.providerMessageId}
                                      </p>
                                    )}
                                  </div>
                                ) : entry.status === 'FAILED' ? (
                                  <div className="space-y-0.5">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 border border-red-200 text-red-700 font-semibold">
                                      <X className="w-3 h-3" /> FAILED
                                      {entry.errorCode ? ` (${entry.errorCode})` : ''}
                                    </span>
                                    {entry.errorMessage && (
                                      <p className="text-[11px] text-red-600 line-clamp-2">
                                        {entry.errorMessage}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <div className="space-y-0.5">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
                                      <AlertTriangle className="w-3 h-3" /> NOT CONFIGURED
                                    </span>
                                    {entry.errorMessage && (
                                      <p className="text-[11px] text-amber-800 line-clamp-2">
                                        {entry.errorMessage}
                                      </p>
                                    )}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 whitespace-nowrap">
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setInspectEmailLog(entry)}
                                    className="inline-flex items-center gap-1 px-2 py-1 border border-neutral-300 rounded hover:bg-[#F6F8F5]"
                                  >
                                    <Eye className="w-3 h-3" /> Inspect
                                  </button>
                                  {entry.contactSubmissionId && entry.status !== 'SENT' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleRetryContactEmail(String(entry.contactSubmissionId))
                                      }
                                      disabled={retryingId === String(entry.contactSubmissionId)}
                                      className="inline-flex items-center gap-1 px-2 py-1 bg-[#123B2A] text-white rounded hover:bg-[#0B261B] disabled:opacity-50"
                                    >
                                      <RefreshCw
                                        className={`w-3 h-3 ${
                                          retryingId === String(entry.contactSubmissionId)
                                            ? 'animate-spin'
                                            : ''
                                        }`}
                                      />
                                      Retry
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Property Inspect Modal */}
      {inspectProp && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-neutral-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-[#123B2A]">{inspectProp.propertyCode}</p>
                <h3 className="font-display text-lg font-bold text-[#252B27]">{inspectProp.title}</h3>
              </div>
              <button type="button" onClick={() => setInspectProp(null)} className="p-1 text-neutral-500">
                <X className="w-5 h-5" />
              </button>
            </div>

            {inspectProp.media?.images?.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {inspectProp.media.images.map((img, i) => (
                  <img key={i} src={img.url} alt="" className="h-24 w-full object-cover rounded-lg border" />
                ))}
              </div>
            )}

            <p className="text-sm text-neutral-700">{inspectProp.description}</p>
            <div className="grid grid-cols-2 gap-3 text-xs bg-[#F6F8F5] p-4 rounded-lg">
              <p><strong>Location:</strong> {inspectProp.location.address}, {inspectProp.location.city}</p>
              <p><strong>Price:</strong> {formatINR(inspectProp.pricing.expectedPrice, inspectProp.purpose)}</p>
              <p><strong>Contact:</strong> {inspectProp.contact.name} ({inspectProp.contact.mobile})</p>
              <p><strong>Category:</strong> {inspectProp.category} / {inspectProp.subcategory}</p>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-neutral-200">
              <button
                type="button"
                onClick={() => void handleApprove(inspectProp, true)}
                className="inline-flex items-center gap-1 px-4 py-2 bg-[#123B2A] text-white text-xs font-semibold rounded-lg"
              >
                <ShieldCheck className="w-4 h-4" /> Approve &amp; Verify
              </button>
              <button
                type="button"
                onClick={() => setCorrectionTarget(inspectProp)}
                className="px-4 py-2 border border-amber-300 text-amber-800 text-xs font-medium rounded-lg"
              >
                Request Corrections
              </button>
              <button
                type="button"
                onClick={() => setRejectTarget(inspectProp)}
                className="px-4 py-2 border border-red-200 text-red-700 text-xs font-medium rounded-lg"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRejectSubmit}
            className="bg-white rounded-xl border border-neutral-200 max-w-md w-full p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-red-700">
              Reject {rejectTarget.propertyCode}
            </h3>
            <textarea
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Provide reason for rejection (sent to seller)..."
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 text-sm border border-neutral-300 rounded-lg"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg">
                Confirm Rejection
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Correction Modal */}
      {correctionTarget && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCorrectionSubmit}
            className="bg-white rounded-xl border border-neutral-200 max-w-md w-full p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-[#123B2A]">
              Request Corrections ({correctionTarget.propertyCode})
            </h3>
            <textarea
              rows={3}
              required
              value={correctionNotes}
              onChange={(e) => setCorrectionNotes(e.target.value)}
              placeholder="Specify what the owner should fix before approval..."
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCorrectionTarget(null)}
                className="px-4 py-2 text-sm border border-neutral-300 rounded-lg"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-sm bg-[#123B2A] text-white rounded-lg">
                Send Request
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inspect Email Activity Log Modal */}
      {inspectEmailLog && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-neutral-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono uppercase text-neutral-500">
                  {inspectEmailLog.category} · {inspectEmailLog.status}
                </p>
                <h3 className="font-display text-lg font-bold text-[#123B2A]">
                  {inspectEmailLog.subject}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectEmailLog(null)}
                className="p-1 text-neutral-500 hover:text-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#F6F8F5] p-4 rounded-lg border border-neutral-200">
              <p>
                <strong>Recipient:</strong>{' '}
                <span className="font-mono text-[#123B2A]">{inspectEmailLog.recipient}</span>
              </p>
              <p>
                <strong>Reply-To:</strong>{' '}
                <span className="font-mono">{inspectEmailLog.replyTo || '—'}</span>
              </p>
              <p>
                <strong>Sender Name:</strong> {inspectEmailLog.senderName || '—'}
              </p>
              <p>
                <strong>Sender Email:</strong> {inspectEmailLog.senderEmail || '—'}
              </p>
              <p>
                <strong>Sender Phone:</strong> {inspectEmailLog.senderPhone || '—'}
              </p>
              <p>
                <strong>Timestamp (IST):</strong>{' '}
                {new Date(inspectEmailLog.createdAt).toLocaleString('en-IN', {
                  timeZone: 'Asia/Kolkata',
                })}
              </p>
              <p>
                <strong>Provider:</strong>{' '}
                <span className="font-mono uppercase">{inspectEmailLog.provider}</span>
              </p>
              <p>
                <strong>Latency:</strong>{' '}
                {typeof inspectEmailLog.durationMs === 'number'
                  ? `${inspectEmailLog.durationMs} ms`
                  : '—'}
              </p>
              {inspectEmailLog.smtpHost && (
                <p>
                  <strong>SMTP Host:</strong>{' '}
                  <span className="font-mono">
                    {inspectEmailLog.smtpHost}:{inspectEmailLog.smtpPort}
                  </span>
                </p>
              )}
              {inspectEmailLog.providerMessageId && (
                <p className="sm:col-span-2">
                  <strong>Provider Message ID:</strong>{' '}
                  <span className="font-mono break-all">{inspectEmailLog.providerMessageId}</span>
                </p>
              )}
            </div>

            {inspectEmailLog.messagePreview && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-neutral-600">Message Preview</p>
                <div className="p-3 rounded-lg border border-neutral-200 bg-white text-xs text-neutral-700 whitespace-pre-wrap">
                  {inspectEmailLog.messagePreview}
                </div>
              </div>
            )}

            {(inspectEmailLog.errorCode || inspectEmailLog.errorMessage) && (
              <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-xs text-red-900 space-y-1">
                <p className="font-semibold">
                  Diagnostic Error{inspectEmailLog.errorCode ? `: ${inspectEmailLog.errorCode}` : ''}
                </p>
                <p className="whitespace-pre-wrap">{inspectEmailLog.errorMessage}</p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
              {inspectEmailLog.contactSubmissionId && inspectEmailLog.status !== 'SENT' && (
                <button
                  type="button"
                  onClick={() => {
                    const id = String(inspectEmailLog.contactSubmissionId);
                    setInspectEmailLog(null);
                    void handleRetryContactEmail(id);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#123B2A] text-white rounded-lg hover:bg-[#0B261B]"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Retry Delivery to md.swics@gmail.com
                </button>
              )}
              <button
                type="button"
                onClick={() => setInspectEmailLog(null)}
                className="px-4 py-2 text-xs font-medium border border-neutral-300 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
