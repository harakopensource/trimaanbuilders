import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, User as UserIcon, LogOut, LayoutDashboard, Plus, ShieldCheck, Scale } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';

export function Header() {
  const { user, logout } = useAuth();
  const { items: compareItems } = useCompare();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const dashboardPath = user
    ? ['admin', 'super_admin'].includes(user.role)
      ? '/admin'
      : ['agent', 'builder'].includes(user.role)
        ? '/dashboard/partner'
        : user.role === 'seller'
          ? '/dashboard/seller'
          : '/dashboard/buyer'
    : '/login';

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
      isActive
        ? 'text-[#123B2A] border-[#C6A15B]'
        : 'text-[#252B27] border-transparent hover:text-[#123B2A] hover:border-neutral-300'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Logo */}
        <Link
          to="/"
          className="whitespace-nowrap shrink-0 flex items-center py-1"
          aria-label="Trimaan Real Estate & Developers Home"
        >
          <img
            src="/assets/aistudio/logo_762e72be.webp"
            alt="Trimaan Real Estate & Developers"
            className="h-11 sm:h-12 w-auto object-contain"
          />
        </Link>

        {/* Zone 2: Primary Navigation Links */}
        <nav className="hidden lg:flex items-center gap-6" aria-label="Main navigation">
          <NavLink to="/" end className={navClass}>
            Home
          </NavLink>
          <NavLink to="/buy" className={navClass}>
            Buy
          </NavLink>
          <NavLink to="/rent" className={navClass}>
            Rent
          </NavLink>
          <NavLink to="/commercial" className={navClass}>
            Commercial
          </NavLink>
          <NavLink to="/residential" className={navClass}>
            Projects
          </NavLink>
          <NavLink to="/about" className={navClass}>
            About Us
          </NavLink>
          <NavLink to="/contact" className={navClass}>
            Contact
          </NavLink>
        </nav>

        {/* Zone 3: Actions */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <Link
            to={
              compareItems.length > 0
                ? `/compare?ids=${compareItems.map((i) => i._id).join(',')}`
                : '/compare'
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#123B2A] border border-neutral-200 rounded-lg hover:bg-[#F6F8F5] transition-colors whitespace-nowrap shrink-0"
            title="Compare properties side-by-side"
          >
            <Scale className="w-4 h-4 text-[#C6A15B]" />
            <span>Compare</span>
            {compareItems.length > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 text-[11px] font-bold bg-[#123B2A] text-white rounded tabular-nums leading-none">
                {compareItems.length}
              </span>
            )}
          </Link>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-[#252B27] border border-neutral-200 rounded-lg hover:bg-[#F6F8F5] transition-colors whitespace-nowrap shrink-0"
              >
                <UserIcon className="w-4 h-4 text-[#123B2A]" />
                <span className="max-w-[120px] truncate">{user.name.split(' ')[0]}</span>
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-neutral-200 rounded-xl shadow-lg py-1.5 z-50">
                  <div className="px-4 py-2 border-b border-neutral-100">
                    <p className="text-xs font-semibold text-[#123B2A] truncate">{user.name}</p>
                    <p className="text-[11px] text-neutral-500 capitalize">{user.role.replace('_', ' ')}</p>
                  </div>
                  <Link
                    to={dashboardPath}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-[#252B27] hover:bg-[#F6F8F5]"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#123B2A]" />
                    <span>Dashboard</span>
                  </Link>
                  {['admin', 'super_admin'].includes(user.role) && (
                    <Link
                      to="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-[#252B27] hover:bg-[#F6F8F5]"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#C6A15B]" />
                      <span>Admin Panel</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-700 hover:bg-red-50 text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="px-3.5 py-2 text-sm font-medium text-[#123B2A] border border-[#123B2A]/25 rounded-lg hover:bg-[#F6F8F5] transition-colors whitespace-nowrap shrink-0"
            >
              Login / Register
            </Link>
          )}

          <Link
            to="/post-property"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-[#123B2A] text-white rounded-lg hover:bg-[#0B261B] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 text-[#C6A15B]" />
            <span>Post Property</span>
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="lg:hidden p-2 rounded-lg border border-neutral-200 text-[#123B2A] hover:bg-[#F6F8F5]"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-neutral-200 px-4 py-4 space-y-2">
          {[
            { to: '/', label: 'Home' },
            { to: '/buy', label: 'Buy Property' },
            { to: '/rent', label: 'Rent Property' },
            { to: '/commercial', label: 'Commercial' },
            { to: '/residential', label: 'Residential Projects' },
            { to: '/plots-land', label: 'Plot & Land' },
            { to: '/agricultural-land', label: 'Agricultural Land' },
            {
              to:
                compareItems.length > 0
                  ? `/compare?ids=${compareItems.map((i) => i._id).join(',')}`
                  : '/compare',
              label:
                compareItems.length > 0
                  ? `Compare Properties (${compareItems.length})`
                  : 'Compare Properties',
            },
            { to: '/about', label: 'About Us' },
            { to: '/contact', label: 'Contact Us' },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block py-2 px-3 rounded-lg text-sm font-medium text-[#252B27] hover:bg-[#F6F8F5]"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-3 border-t border-neutral-200 flex flex-col gap-2">
            <Link
              to="/post-property"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center py-2.5 px-4 text-sm font-medium bg-[#123B2A] text-white rounded-lg"
            >
              Post Property
            </Link>
            {user ? (
              <>
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center py-2.5 px-4 text-sm font-medium border border-neutral-300 rounded-lg text-[#123B2A]"
                >
                  My Dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="w-full text-center py-2 text-sm font-medium text-red-700"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center py-2.5 px-4 text-sm font-medium border border-[#123B2A] text-[#123B2A] rounded-lg"
              >
                Login / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
