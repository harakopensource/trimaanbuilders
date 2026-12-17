import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-[#123B2A] text-white border-t border-[#0B261B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <Link
            to="/"
            className="inline-block bg-white rounded-xl px-3.5 py-2 border border-white/20 shadow-sm"
            aria-label="Trimaan Real Estate & Developers Home"
          >
            <img
              src="/assets/aistudio/logo_762e72be.webp"
              alt="Trimaan Real Estate & Developers"
              className="h-12 w-auto object-contain"
            />
          </Link>
          <p className="mt-3 text-sm text-neutral-300 leading-relaxed">
            Trimaan Real Estate And Developer connects property buyers, tenants, owners, and developers across Chandigarh Tricity and Punjab with admin-reviewed listings.
          </p>
          <div className="mt-5 space-y-2 text-xs text-neutral-300">
            <p className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#C6A15B] shrink-0 mt-0.5" />
              <span>SCF 66, 3rd Floor, Phase 5, Sector 59, Sahibzada Ajit Singh Nagar, Punjab 160059</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-[#C6A15B] shrink-0" />
              <a href="tel:+919814775557" className="hover:text-white transition-colors">
                +91 98147 75557
              </a>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[#C6A15B] shrink-0" />
              <a href="mailto:info@trimaan.com" className="hover:text-white transition-colors">
                info@trimaan.com
              </a>
            </p>
          </div>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-[#C6A15B]">Browse Categories</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-neutral-300">
            <li><Link to="/buy" className="hover:text-white transition-colors">Buy Property</Link></li>
            <li><Link to="/rent" className="hover:text-white transition-colors">Rent Property</Link></li>
            <li><Link to="/residential" className="hover:text-white transition-colors">Residential Property</Link></li>
            <li><Link to="/commercial" className="hover:text-white transition-colors">Commercial Property</Link></li>
            <li><Link to="/plots-land" className="hover:text-white transition-colors">Plot &amp; Land</Link></li>
            <li><Link to="/agricultural-land" className="hover:text-white transition-colors">Agricultural Land</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-[#C6A15B]">Popular Locations</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-neutral-300">
            <li><Link to="/property/buy/mohali" className="hover:text-white transition-colors">Properties in Mohali</Link></li>
            <li><Link to="/property/buy/chandigarh" className="hover:text-white transition-colors">Properties in Chandigarh</Link></li>
            <li><Link to="/property/buy/zirakpur" className="hover:text-white transition-colors">Properties in Zirakpur</Link></li>
            <li><Link to="/property/buy/panchkula" className="hover:text-white transition-colors">Properties in Panchkula</Link></li>
            <li><Link to="/property/buy/kharar" className="hover:text-white transition-colors">Properties in Kharar</Link></li>
            <li><Link to="/property/buy/patiala" className="hover:text-white transition-colors">Properties in Patiala</Link></li>
            <li><Link to="/property/buy/dubai" className="hover:text-white transition-colors">Properties in Dubai</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-[#C6A15B]">Company &amp; Legal</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-neutral-300">
            <li><Link to="/compare" className="hover:text-white transition-colors">Compare Properties</Link></li>
            <li><Link to="/about" className="hover:text-white transition-colors">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
            <li><Link to="/post-property" className="hover:text-white transition-colors">Post Property</Link></li>
            <li><Link to="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-white transition-colors">Terms &amp; Conditions</Link></li>
            <li><Link to="/sitemap" className="hover:text-white transition-colors">Sitemap</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-300">
          <p>© {new Date().getFullYear()} Trimaan Real Estate And Developer. All rights reserved.</p>
          <p>Sample seed listings are marked as Demo Listings for platform evaluation.</p>
        </div>
      </div>
    </footer>
  );
}
