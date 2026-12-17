import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Plus,
  MessageSquare,
  Calendar,
  Bell,
  Settings,
  Download,
  Edit3,
  Trash2,
  Eye,
  CreditCard,
  Users,
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SeoHead } from '../components/SeoHead';
import { formatINR } from '../lib/format';
import type { Property, InquiryItem, SiteVisitItem, NotificationItem, PlanItem } from '../types';

type Tab = 'overview' | 'listings' | 'leads' | 'visits' | 'notifications' | 'business' | 'plans';

const STATUS_OPTIONS = [
  'New',
  'Contacted',
  'Follow-up',
  'Site Visit Scheduled',
  'Interested',
  'Converted',
  'Closed',
];

export function SellerDashboard({ isPartnerMode = false }: { isPartnerMode?: boolean }) {
  const { user, refreshUser } = useAuth();
  const { showToast, confirmAction } = useToast();

  const [tab, setTab] = useState<Tab>('overview');
  const [listingFilter, setListingFilter] = useState<string>('ALL');
  const [properties, setProperties] = useState<Property[]>([]);
  const [leads, setLeads] = useState<InquiryItem[]>([]);
  const [visits, setVisits] = useState<SiteVisitItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [activeSub, setActiveSub] = useState<any>(null);

  // Business Profile state
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [companyName, setCompanyName] = useState(user?.companyName || '');
  const [officeAddress, setOfficeAddress] = useState(user?.officeAddress || '');
  const [reraNumber, setReraNumber] = useState(user?.reraNumber || '');
  const [companyLogo, setCompanyLogo] = useState(user?.companyLogo || '');

  const loadData = useCallback(async () => {
    try {
      const [propRes, leadRes, visRes, notRes, planRes, subRes] = await Promise.all([
        api.get('/properties/my'),
        api.get('/inquiries/leads'),
        api.get('/visits/manage'),
        api.get('/notifications'),
        api.get('/plans'),
        api.get('/subscriptions/my'),
      ]);
      setProperties(propRes.data.items || []);
      setLeads(leadRes.data.items || []);
      setVisits(visRes.data.items || []);
      setNotifications(notRes.data.items || []);
      setPlans(planRes.data.items || []);
      setActiveSub(subRes.data.subscription || null);
    } catch {
      showToast('Failed to refresh dashboard data.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleDeleteProperty = async (prop: Property) => {
    const ok = await confirmAction({
      title: 'Delete Property Listing',
      message: `Are you sure you want to permanently remove ${prop.propertyCode} (${prop.title})?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/properties/${prop._id}`);
      setProperties((prev) => prev.filter((p) => p._id !== prop._id));
      showToast('Property listing deleted.', 'success');
    } catch {
      showToast('Could not delete listing.', 'error');
    }
  };

  const handleLeadStatusChange = async (leadId: string, status: string, internalNotes?: string) => {
    try {
      const res = await api.patch(`/inquiries/${leadId}`, { status, internalNotes });
      setLeads((prev) => prev.map((l) => (l._id === leadId ? res.data.inquiry : l)));
      showToast('Lead updated.', 'success');
    } catch {
      showToast('Could not update lead.', 'error');
    }
  };

  const handleVisitStatusChange = async (visitId: string, status: string) => {
    try {
      const res = await api.patch(`/visits/${visitId}`, { status });
      setVisits((prev) => prev.map((v) => (v._id === visitId ? res.data.visit : v)));
      showToast(`Visit marked ${status}.`, 'success');
    } catch {
      showToast('Could not update site visit.', 'error');
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/inquiries/export', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'trimaan-leads.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      showToast('Failed to export CSV.', 'error');
    }
  };

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', {
        name,
        phone,
        companyName,
        officeAddress,
        reraNumber,
        companyLogo,
      });
      await refreshUser();
      showToast('Profile settings saved.', 'success');
    } catch {
      showToast('Could not save profile.', 'error');
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const fd = new FormData();
    fd.append('files', file);
    try {
      const res = await api.post('/upload', fd);
      if (res.data.files?.[0]?.url) {
        setCompanyLogo(res.data.files[0].url);
        showToast('Company logo uploaded.', 'success');
      }
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Logo upload failed.', 'error');
    }
  };

  const handleSubscribePlan = async (planId: string) => {
    try {
      await api.post('/subscriptions/subscribe', { planId });
      await loadData();
      showToast('Partner plan activated.', 'success');
    } catch {
      showToast('Could not activate plan.', 'error');
    }
  };

  const filteredProps = properties.filter((p) =>
    listingFilter === 'ALL' ? true : p.approvalStatus === listingFilter
  );

  const totalViews = properties.reduce((acc, p) => acc + (p.viewsCount || 0), 0);
  const pendingCount = properties.filter((p) => p.approvalStatus === 'PENDING').length;
  const approvedCount = properties.filter((p) => p.approvalStatus === 'APPROVED').length;
  const rejectedCount = properties.filter((p) => p.approvalStatus === 'REJECTED').length;

  return (
    <div className="bg-[#F6F8F5] min-h-screen py-8">
      <SeoHead
        title={isPartnerMode ? 'Agent & Builder Dashboard | Trimaan' : 'Seller Dashboard | Trimaan'}
        description="Manage your property listings, buyer leads, and site visits."
        noIndex
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-8">
        <aside className="lg:w-64 shrink-0 bg-white border border-neutral-200 rounded-xl p-4 h-fit">
          <div className="pb-4 mb-3 border-b border-neutral-100">
            <p className="font-display font-semibold text-[#123B2A] truncate">
              {user?.companyName || user?.name}
            </p>
            <p className="text-xs text-neutral-500 capitalize">{user?.role} Dashboard</p>
          </div>
          <nav className="space-y-1">
            {[
              { key: 'overview', label: 'Overview', icon: LayoutDashboard },
              { key: 'listings', label: `My Properties (${properties.length})`, icon: Building2 },
              { key: 'leads', label: `Leads & Inquiries (${leads.length})`, icon: MessageSquare },
              { key: 'visits', label: `Site Visits (${visits.length})`, icon: Calendar },
              { key: 'notifications', label: 'Notifications', icon: Bell },
              { key: 'business', label: isPartnerMode ? 'Business Profile' : 'Profile Settings', icon: Settings },
              ...(isPartnerMode ? [{ key: 'plans', label: 'Subscription Plans', icon: CreditCard }] : []),
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key as Tab)}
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

          <Link
            to="/post-property"
            className="mt-4 w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 bg-[#C6A15B] text-[#123B2A] text-xs font-semibold rounded-lg hover:bg-[#b5914b]"
          >
            <Plus className="w-4 h-4" />
            <span>Post New Property</span>
          </Link>
        </aside>

        <main className="flex-1 min-w-0 space-y-6">
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {[
                  { label: 'Total Listings', value: properties.length },
                  { label: 'Pending Review', value: pendingCount },
                  { label: 'Approved Live', value: approvedCount },
                  { label: 'Rejected', value: rejectedCount },
                  { label: 'Total Views', value: totalViews },
                ].map((s) => (
                  <div key={s.label} className="bg-white border border-neutral-200 rounded-xl p-4">
                    <p className="text-xs text-neutral-500">{s.label}</p>
                    <p className="mt-1 font-display text-2xl font-bold text-[#123B2A] tabular-nums">
                      {s.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-neutral-200 rounded-xl p-6">
                <h2 className="font-display text-lg font-semibold text-[#123B2A] mb-4">
                  Recent Buyer Inquiries
                </h2>
                {leads.length === 0 ? (
                  <p className="text-sm text-neutral-600">No leads received yet.</p>
                ) : (
                  <div className="space-y-3">
                    {leads.slice(0, 5).map((l) => (
                      <div key={l._id} className="p-3.5 border border-neutral-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium text-[#252B27]">
                            {l.buyerName} · <span className="text-xs text-neutral-500">{l.buyerPhone}</span>
                          </p>
                          <p className="text-xs text-neutral-600 mt-0.5">
                            {l.propertyCode}: {l.message}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#123B2A] shrink-0">{l.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'listings' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <h2 className="font-display text-lg font-semibold text-[#123B2A]">
                  My Property Listings
                </h2>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {['ALL', 'PENDING', 'APPROVED', 'CORRECTION_REQUESTED', 'REJECTED'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setListingFilter(st)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                        listingFilter === st
                          ? 'bg-[#123B2A] text-white border-[#123B2A]'
                          : 'bg-white text-neutral-600 border-neutral-200'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {filteredProps.length === 0 ? (
                <p className="text-sm text-neutral-600">No properties in this status.</p>
              ) : (
                <div className="space-y-3">
                  {filteredProps.map((prop) => (
                    <div
                      key={prop._id}
                      className="border border-neutral-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-neutral-500">
                          <span className="font-mono font-semibold text-[#123B2A]">{prop.propertyCode}</span>
                          <span>·</span>
                          <span
                            className={`font-semibold ${
                              prop.approvalStatus === 'APPROVED'
                                ? 'text-emerald-700'
                                : prop.approvalStatus === 'REJECTED'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            {prop.approvalStatus}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Eye className="w-3.5 h-3.5" /> {prop.viewsCount} views
                          </span>
                        </div>
                        <h3 className="font-display font-semibold text-[#252B27]">{prop.title}</h3>
                        <p className="text-xs text-neutral-600">
                          {prop.location.locality}, {prop.location.city} ·{' '}
                          <strong className="tabular-nums">
                            {formatINR(prop.pricing.expectedPrice, prop.purpose)}
                          </strong>
                        </p>
                        {prop.rejectionReason && (
                          <p className="text-xs text-red-700 mt-1">
                            Rejection reason: {prop.rejectionReason}
                          </p>
                        )}
                        {prop.correctionNotes && (
                          <p className="text-xs text-amber-800 mt-1">
                            Requested corrections: {prop.correctionNotes}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {prop.approvalStatus === 'APPROVED' && (
                          <Link
                            to={`/property/${prop.slug}`}
                            className="px-3 py-1.5 text-xs font-medium border border-neutral-300 rounded-lg hover:bg-[#F6F8F5]"
                          >
                            View Live
                          </Link>
                        )}
                        <Link
                          to={`/edit-property/${prop._id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#123B2A] text-[#123B2A] rounded-lg hover:bg-[#F6F8F5]"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProperty(prop)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-red-200 text-red-700 rounded-lg hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'leads' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-semibold text-[#123B2A]">
                  Leads &amp; Buyer Inquiries
                </h2>
                <button
                  type="button"
                  onClick={() => void handleExportCsv()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-neutral-300 rounded-lg hover:bg-[#F6F8F5]"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
              </div>
              {leads.length === 0 ? (
                <p className="text-sm text-neutral-600">No leads received yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-neutral-200 text-xs text-neutral-500">
                      <tr>
                        <th className="py-2.5 pr-4">Buyer</th>
                        <th className="py-2.5 pr-4">Property</th>
                        <th className="py-2.5 pr-4">Message</th>
                        <th className="py-2.5">CRM Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {leads.map((l) => (
                        <tr key={l._id}>
                          <td className="py-3 pr-4">
                            <p className="font-medium text-[#252B27]">{l.buyerName}</p>
                            <p className="text-xs text-neutral-500">{l.buyerPhone}</p>
                            <p className="text-xs text-neutral-500">{l.buyerEmail}</p>
                          </td>
                          <td className="py-3 pr-4">
                            <p className="font-mono text-xs text-[#123B2A]">{l.propertyCode}</p>
                            <p className="text-xs text-neutral-500 line-clamp-1">{l.propertyTitle}</p>
                          </td>
                          <td className="py-3 pr-4 text-xs text-neutral-600 max-w-xs">{l.message}</td>
                          <td className="py-3">
                            <select
                              value={l.status}
                              onChange={(e) => void handleLeadStatusChange(l._id, e.target.value)}
                              className="px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
                            >
                              {STATUS_OPTIONS.map((opt) => (
                                <option key={opt}>{opt}</option>
                              ))}
                            </select>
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
                Site Visit Requests
              </h2>
              {visits.length === 0 ? (
                <p className="text-sm text-neutral-600">No site visit requests yet.</p>
              ) : (
                <div className="space-y-3">
                  {visits.map((v) => (
                    <div key={v._id} className="border border-neutral-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono text-[#123B2A]">{v.propertyCode}</p>
                        <p className="font-medium text-sm">
                          {v.visitorName} · {v.visitorPhone}
                        </p>
                        <p className="text-xs text-neutral-500 tabular-nums">
                          Preferred: {v.preferredDate} at {v.preferredTime}
                        </p>
                      </div>
                      <select
                        value={v.status}
                        onChange={(e) => void handleVisitStatusChange(v._id, e.target.value)}
                        className="px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
                      >
                        {['Requested', 'Confirmed', 'Rescheduled', 'Completed', 'Cancelled'].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'notifications' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-2.5">
              <h2 className="font-display text-lg font-semibold text-[#123B2A] mb-3">Notifications</h2>
              {notifications.map((n) => (
                <div key={n._id} className="p-3.5 border border-neutral-200 rounded-lg">
                  <p className="text-sm font-medium text-[#123B2A]">{n.title}</p>
                  <p className="text-xs text-neutral-600 mt-0.5">{n.message}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'business' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-6">
              <h2 className="font-display text-lg font-semibold text-[#123B2A]">
                {isPartnerMode ? 'Business & Agency Profile' : 'Profile Settings'}
              </h2>
              <form onSubmit={handleSaveBusiness} className="space-y-4 max-w-lg">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Contact Name</label>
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
                {isPartnerMode && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Company Name</label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Office Address</label>
                      <input
                        type="text"
                        value={officeAddress}
                        onChange={(e) => setOfficeAddress(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">RERA Number</label>
                      <input
                        type="text"
                        value={reraNumber}
                        onChange={(e) => setReraNumber(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1">Company Logo</label>
                      <input type="file" accept="image/*" onChange={(e) => void handleLogoUpload(e)} className="text-xs" />
                      {companyLogo && (
                        <img src={companyLogo} alt="Company Logo" className="mt-2 h-12 rounded border border-neutral-200" />
                      )}
                    </div>
                  </>
                )}
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#123B2A] text-white text-sm font-medium rounded-lg"
                >
                  Save Changes
                </button>
              </form>

              {isPartnerMode && user?.teamMembers && user.teamMembers.length > 0 && (
                <div className="pt-5 border-t border-neutral-200">
                  <h3 className="font-display text-sm font-semibold text-[#123B2A] flex items-center gap-2 mb-3">
                    <Users className="w-4 h-4" /> Team Advisors (Admin-Controlled)
                  </h3>
                  <div className="space-y-2">
                    {user.teamMembers.map((tm, idx) => (
                      <div key={idx} className="text-xs p-3 bg-[#F6F8F5] rounded-lg border border-neutral-200">
                        <strong>{tm.name}</strong> · {tm.designation} · {tm.phone} ({tm.email})
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'plans' && isPartnerMode && (
            <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-6">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#123B2A]">
                  Partner &amp; Developer Subscription Plans
                </h2>
                {activeSub && (
                  <p className="text-xs text-emerald-700 font-medium mt-1">
                    Active Plan: {activeSub.planId?.name} (Valid until{' '}
                    {new Date(activeSub.endDate).toLocaleDateString()})
                  </p>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {plans.map((plan) => (
                  <div key={plan._id} className="border border-neutral-200 rounded-xl p-5 flex flex-col">
                    <p className="text-xs font-medium text-[#A98643] uppercase">{plan.targetRole}</p>
                    <h3 className="font-display text-lg font-bold text-[#123B2A] mt-1">{plan.name}</h3>
                    <p className="mt-2 font-display text-2xl font-bold text-[#252B27] tabular-nums">
                      ₹ {plan.priceMonthly.toLocaleString('en-IN')}
                      <span className="text-xs font-normal text-neutral-500"> / mo</span>
                    </p>
                    <ul className="mt-4 space-y-2 text-xs text-neutral-600 flex-1">
                      {plan.features.map((f) => (
                        <li key={f}>· {f}</li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => void handleSubscribePlan(plan._id)}
                      className="mt-5 w-full py-2 bg-[#123B2A] text-white text-xs font-semibold rounded-lg hover:bg-[#0B261B]"
                    >
                      Activate Plan
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
