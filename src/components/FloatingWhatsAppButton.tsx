import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import api from '../lib/api';
import { useActiveProperty } from '../context/ActivePropertyContext';
import { useCompare } from '../context/CompareContext';

const DEFAULT_WHATSAPP = '+91 98147 75557';

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '919814775557';
  return digits.length === 10 ? `91${digits}` : digits;
}

function isPropertyDetailRoute(pathname: string): boolean {
  if (!pathname.startsWith('/property/')) return false;
  if (
    pathname.startsWith('/property/buy') ||
    pathname.startsWith('/property/rent') ||
    pathname.startsWith('/property/commercial')
  ) {
    return false;
  }
  return true;
}

export function FloatingWhatsAppButton() {
  const { pathname } = useLocation();
  const { activeProperty } = useActiveProperty();
  const { items: compareItems } = useCompare();
  const [whatsappNumber, setWhatsappNumber] = useState(DEFAULT_WHATSAPP);

  useEffect(() => {
    let active = true;
    api
      .get('/settings')
      .then((res) => {
        if (!active) return;
        const num = res.data?.settings?.whatsappNumber || res.data?.settings?.phone;
        if (typeof num === 'string' && num.trim()) {
          setWhatsappNumber(num.trim());
        }
      })
      .catch(() => {
        // Keep default Trimaan WhatsApp number
      });
    return () => {
      active = false;
    };
  }, []);

  const onDetailPage = isPropertyDetailRoute(pathname);
  const propertyTitle = onDetailPage ? activeProperty?.title : undefined;
  const propertyCode = onDetailPage ? activeProperty?.propertyCode : undefined;

  const message = propertyTitle
    ? `Hello Trimaan Real Estate And Developer, I am interested in "${propertyTitle}"${
        propertyCode ? ` (${propertyCode})` : ''
      }. Please share more details.`
    : 'Hello Trimaan Real Estate And Developer, I would like to chat with your team regarding a property inquiry.';

  const href = `https://wa.me/${normalizePhone(whatsappNumber)}?text=${encodeURIComponent(message)}`;
  const trayVisible = compareItems.length > 0 && pathname !== '/compare';

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={
        propertyTitle
          ? `Chat with Us on WhatsApp about ${propertyTitle}`
          : 'Chat with Us on WhatsApp'
      }
      title={
        propertyTitle
          ? `Chat on WhatsApp about: ${propertyTitle}`
          : 'Chat with Trimaan Real Estate on WhatsApp'
      }
      className={`fixed right-4 sm:right-6 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-display text-xs sm:text-sm font-semibold border border-white/25 shadow-[0_10px_28px_rgba(18,59,42,0.28)] transition-all duration-200 hover:-translate-y-0.5 ${
        trayVisible ? 'bottom-28 sm:bottom-24' : 'bottom-5 sm:bottom-6'
      }`}
    >
      <MessageCircle className="w-5 h-5 fill-white/15 shrink-0" />
      <span className="whitespace-nowrap">Chat with Us</span>
    </a>
  );
}
