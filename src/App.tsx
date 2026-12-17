import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { APIProvider } from '@vis.gl/react-google-maps';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { CompareProvider } from './context/CompareContext';
import { ActivePropertyProvider } from './context/ActivePropertyContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CompareTray } from './components/CompareTray';
import { FloatingWhatsAppButton } from './components/FloatingWhatsAppButton';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MAPS_API_KEY } from './components/MapsView';

import { HomePage } from './pages/HomePage';
import { SearchListingsPage } from './pages/SearchListingsPage';
import { PropertyDetailPage } from './pages/PropertyDetailPage';
import { PostPropertyPage } from './pages/PostPropertyPage';
import { ComparePage } from './pages/ComparePage';
import { LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage } from './pages/AuthPages';
import {
  AboutPage,
  ContactPage,
  PrivacyPolicyPage,
  TermsPage,
  SitemapPage,
  NotFoundPage,
} from './pages/StaticPages';
import { BuyerDashboard } from './pages/BuyerDashboard';
import { SellerDashboard } from './pages/SellerDashboard';
import { AdminDashboard } from './pages/AdminDashboard';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function AppShell() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handler = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#252B27]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Header />

      <main className="flex-1">
        <Routes>
          {/* Public Core & Category Pages */}
          <Route path="/" element={<HomePage />} />
          <Route
            path="/buy"
            element={
              <SearchListingsPage
                presetPurpose="sell"
                pageTitle="Buy Property | Trimaan Real Estate And Developer"
                pageDescription="Explore admin-approved flats, independent kothis, villas, builder floors, and plots for sale."
              />
            }
          />
          <Route
            path="/rent"
            element={
              <SearchListingsPage
                presetPurpose="rent"
                pageTitle="Rent Property | Trimaan Real Estate And Developer"
                pageDescription="Find apartments, independent houses, and commercial spaces for rent across Chandigarh Tricity."
              />
            }
          />
          <Route
            path="/commercial"
            element={
              <SearchListingsPage
                presetCategory="Commercial"
                pageTitle="Commercial Property | Trimaan Real Estate And Developer"
                pageDescription="Search office spaces, retail showrooms, shops, warehouses, and co-working spaces."
              />
            }
          />
          <Route
            path="/residential"
            element={
              <SearchListingsPage
                presetCategory="Residential"
                pageTitle="Residential Properties & Projects | Trimaan Real Estate And Developer"
                pageDescription="Discover modern apartments, villas, builder floors, and residential plots."
              />
            }
          />
          <Route
            path="/plots-land"
            element={
              <SearchListingsPage
                presetSubcategory="Plot"
                pageTitle="Plots & Land | Trimaan Real Estate And Developer"
                pageDescription="Browse verified residential and commercial plots across Mohali, Zirakpur, Kharar, and Patiala."
              />
            }
          />
          <Route
            path="/agricultural-land"
            element={
              <SearchListingsPage
                presetCategory="Agricultural"
                pageTitle="Agricultural & Farm Land | Trimaan Real Estate And Developer"
                pageDescription="Explore fertile agricultural land, farmhouses, orchards, and plantation estates."
              />
            }
          />
          <Route path="/search" element={<SearchListingsPage />} />

          {/* SEO Location Routes (must precede /property/:slugOrId) */}
          <Route
            path="/property/buy/:city?"
            element={<SearchListingsPage presetPurpose="sell" />}
          />
          <Route
            path="/property/rent/:city?"
            element={<SearchListingsPage presetPurpose="rent" />}
          />
          <Route
            path="/property/commercial/:city?"
            element={<SearchListingsPage presetCategory="Commercial" />}
          />

          {/* Property Details & Comparison */}
          <Route path="/property/:slugOrId" element={<PropertyDetailPage />} />
          <Route path="/compare" element={<ComparePage />} />

          {/* Property Submission */}
          <Route path="/post-property" element={<PostPropertyPage />} />
          <Route
            path="/edit-property/:id"
            element={
              <ProtectedRoute>
                <PostPropertyPage />
              </ProtectedRoute>
            }
          />

          {/* Informational & Legal Pages */}
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/sitemap" element={<SitemapPage />} />

          {/* Authentication */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Role-Based Dashboards */}
          <Route
            path="/dashboard/buyer"
            element={
              <ProtectedRoute>
                <BuyerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/seller"
            element={
              <ProtectedRoute roles={['seller', 'buyer', 'admin', 'super_admin']}>
                <SellerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/partner"
            element={
              <ProtectedRoute roles={['agent', 'builder', 'admin', 'super_admin']}>
                <SellerDashboard isPartnerMode />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin', 'super_admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* 404 Fallback */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <FloatingWhatsAppButton />
      <CompareTray />
      <Footer />
    </div>
  );
}

export default function App() {
  const core = (
    <BrowserRouter>
      <ScrollToTop />
      <ToastProvider>
        <CompareProvider>
          <ActivePropertyProvider>
            <AuthProvider>
              <AppShell />
            </AuthProvider>
          </ActivePropertyProvider>
        </CompareProvider>
      </ToastProvider>
    </BrowserRouter>
  );

  if (MAPS_API_KEY) {
    return (
      <APIProvider apiKey={MAPS_API_KEY} language="en" region="IN">
        {core}
      </APIProvider>
    );
  }

  return core;
}
