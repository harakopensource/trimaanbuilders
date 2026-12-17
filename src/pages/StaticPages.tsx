import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Phone,
  Mail,
  Building2,
  CheckCircle2,
  Home,
  LandPlot,
  Trees,
  Globe2,
  Target,
  Compass,
  ChevronDown,
  ArrowRight,
} from 'lucide-react';
import api from '../lib/api';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { TestimonialSection } from '../components/TestimonialSection';
import { useToast } from '../context/ToastContext';
import type { LocationItem, Property } from '../types';

const ABOUT_SERVICES = [
  {
    num: '1',
    title: 'Residential Properties',
    desc: 'Explore apartments, flats, independent houses, villas, and residential projects suitable for individuals, families, and property investors.',
    icon: Home,
    to: '/residential',
  },
  {
    num: '2',
    title: 'Commercial Properties',
    desc: 'Discover commercial spaces, office buildings, retail shops, showrooms, and other business-oriented property opportunities.',
    icon: Building2,
    to: '/commercial',
  },
  {
    num: '3',
    title: 'Residential & Commercial Plots',
    desc: 'Find suitable land and plotted development opportunities for residential construction, commercial development, and long-term investment.',
    icon: LandPlot,
    to: '/plots-land',
  },
  {
    num: '4',
    title: 'Agricultural Land',
    desc: 'Explore agricultural land opportunities across Punjab and other relevant locations for farming, land ownership, and investment purposes.',
    icon: Trees,
    to: '/agricultural-land',
  },
  {
    num: '5',
    title: 'Dubai Real Estate',
    desc: 'Explore property opportunities in Dubai, including apartments, luxury residences, villas, commercial properties, and investment-oriented developments, subject to availability and applicable regulations.',
    icon: Globe2,
    to: '/contact',
  },
];

const WHY_CHOOSE_ITEMS = [
  {
    num: '1',
    title: 'Multiple Property Categories',
    desc: 'Explore residential, commercial, plotted, and agricultural property opportunities in one place.',
  },
  {
    num: '2',
    title: 'Location-Based Property Search',
    desc: 'Discover properties across Chandigarh, Mohali, Zirakpur, Panchkula, and different locations throughout Punjab, along with opportunities in Dubai.',
  },
  {
    num: '3',
    title: 'Buyer and Seller Connectivity',
    desc: 'We aim to bridge the gap between property seekers and property owners, sellers, and developers.',
  },
  {
    num: '4',
    title: 'Transparent Property Information',
    desc: 'We believe clear property details and honest communication are important for building trust in real estate.',
  },
  {
    num: '5',
    title: 'Investment-Oriented Approach',
    desc: 'We help customers explore opportunities according to their property requirements and investment preferences.',
  },
  {
    num: '6',
    title: 'Customer-Focused Assistance',
    desc: 'Our objective is to understand customer requirements and help them navigate the property discovery and transaction process.',
  },
];

const ABOUT_FAQS: Array<{ q: string; a: string; bullets?: string[] }> = [
  {
    q: '1. What is Trimaan Real Estate And Developer?',
    a: 'Trimaan Real Estate And Developer is a property marketplace and real estate advisory platform that helps buyers, sellers, and investors explore residential, commercial, plotted, and agricultural property opportunities across Chandigarh Tricity, Punjab, and Dubai.',
  },
  {
    q: '2. Which locations does Trimaan Real Estate And Developer cover?',
    a: 'We focus on Chandigarh Tricity, including Chandigarh, Mohali, Zirakpur, and Panchkula, along with other locations across Punjab and Dubai.',
  },
  {
    q: '3. What types of properties can I find on your platform?',
    a: 'You can explore different property categories, including:',
    bullets: [
      'Residential apartments and flats',
      'Independent houses and villas',
      'Commercial shops and office spaces',
      'Residential and commercial plots',
      'Agricultural land',
      'Dubai residential and commercial properties',
    ],
  },
  {
    q: '4. Can I buy residential property through Trimaan Real Estate And Developer?',
    a: 'Yes. You can explore available residential property opportunities and connect with the relevant property representative to discuss your requirements, pricing, location, and other details.',
  },
  {
    q: '5. Do you provide commercial property options?',
    a: 'Yes. We aim to help businesses, investors, and individuals explore commercial property opportunities such as shops, showrooms, office spaces, and other commercial units.',
  },
  {
    q: '6. Can I list or sell my property through Trimaan Real Estate And Developer?',
    a: 'Property owners and sellers can contact our team to discuss showcasing their residential, commercial, plotted, or agricultural properties on our platform.',
  },
  {
    q: '7. Does Trimaan Real Estate And Developer offer properties in Dubai?',
    a: 'Yes. We aim to connect interested buyers and investors with Dubai real estate opportunities, including apartments, villas, luxury residences, and commercial properties, subject to availability.',
  },
  {
    q: '8. Can I invest in agricultural land in Punjab?',
    a: 'You can explore agricultural land opportunities across Punjab. Buyers should independently verify land ownership, title documents, land-use permissions, and applicable state laws before completing any transaction.',
  },
  {
    q: '9. How can I enquire about a property?',
    a: "You can contact our team through the website's enquiry form, phone number, or WhatsApp (where available). Share your preferred location, property type, and budget so the relevant team member can assist you.",
  },
  {
    q: '10. Does Trimaan Real Estate And Developer help with property investment decisions?',
    a: 'We aim to help customers explore property opportunities according to their requirements and investment preferences. However, property investments involve risks, and customers should conduct independent due diligence before investing.',
  },
  {
    q: '11. Are the listed property details verified?',
    a: 'Property information should be checked with the relevant owner, seller, or authorised representative. Buyers are encouraged to independently verify ownership, legal documents, approvals, pricing, and other relevant details before making a purchase.',
  },
  {
    q: '12. Why should I choose Trimaan Real Estate And Developer?',
    a: 'Our focus on multiple property categories, location-based opportunities, transparent communication, and customer-oriented assistance makes us a platform for exploring real estate opportunities across Chandigarh Tricity, Punjab, and Dubai.',
  },
];

export function AboutPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="bg-white">
      <SeoHead
        title="About Trimaan Real Estate And Developer | Chandigarh Tricity, Punjab & Dubai"
        description="Your trusted real estate partner in Chandigarh Tricity, Punjab & Dubai. Explore residential, commercial, plotted, agricultural land, and Dubai real estate opportunities."
      />

      {/* Hero Intro */}
      <section className="bg-[#F6F8F5] border-b border-neutral-200 py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: 'About Us' }]} />
          <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-[#A98643]">
            Your Trusted Real Estate Partner in Chandigarh Tricity, Punjab &amp; Dubai
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#123B2A] leading-tight">
            About Trimaan Real Estate And Developer
          </h1>
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4 text-sm sm:text-base text-neutral-700 leading-relaxed">
              <p>
                Welcome to <strong>Trimaan Real Estate And Developer</strong>, a dedicated property
                marketplace and real estate advisory platform committed to making property buying,
                selling, and investment simpler, more transparent, and more convenient.
              </p>
              <p>
                We connect property buyers, sellers, investors, and developers through a platform
                designed to support a wide range of real estate requirements, including residential
                properties, commercial spaces, plots, and agricultural land.
              </p>
              <p>
                With a focus on Chandigarh Tricity, Punjab, and Dubai, our aim is to help people
                explore suitable property opportunities, make informed decisions, and move forward
                with greater confidence.
              </p>
              <p>
                Whether you are searching for your dream home, planning to purchase commercial
                property, investing in land, or exploring real estate opportunities in Dubai, Trimaan
                Real Estate And Developer aims to make your property journey easier.
              </p>
            </div>
            <div className="lg:col-span-5">
              <img
                src="/demo-media/hero_trimaan_estate_1794572371782.jpg"
                alt="Trimaan Real Estate And Developer developments"
                className="w-full rounded-xl border border-neutral-200 aspect-[16/11] object-cover shadow-sm"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Who We Are */}
      <section className="py-14 sm:py-16 bg-white border-b border-neutral-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#123B2A]">
              Who We Are
            </h2>
            <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
              Trimaan Real Estate And Developer is more than just a property listing platform. We
              aim to serve as a reliable real estate marketplace and advisory partner where people
              can discover property opportunities based on their requirements, preferences, and
              investment goals.
            </p>
            <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
              We understand that buying or selling property is an important financial decision. It
              requires proper information, market understanding, careful evaluation, and the right
              guidance.
            </p>
            <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
              That is why we focus on connecting interested buyers with relevant property
              opportunities while helping sellers and developers showcase their properties to
              potential customers.
            </p>
            <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
              Our platform brings together different property categories and locations, making it
              easier to explore real estate opportunities across India and international markets.
            </p>
          </div>
        </div>
      </section>

      {/* Our Real Estate Services */}
      <section className="py-14 sm:py-16 bg-[#F6F8F5] border-b border-neutral-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#123B2A]">
              Our Real Estate Services
            </h2>
            <p className="mt-2 text-sm sm:text-base text-neutral-600">
              We provide access to multiple property categories to meet different residential,
              commercial, and investment requirements.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ABOUT_SERVICES.map((svc) => (
              <Link
                key={svc.num}
                to={svc.to}
                className="bg-white border border-neutral-200 rounded-xl p-6 hover:border-[#123B2A] transition-colors flex flex-col"
              >
                <div className="flex items-center justify-between">
                  <svc.icon className="w-6 h-6 text-[#123B2A]" />
                  <span className="font-mono text-xs font-semibold text-[#A98643]">
                    0{svc.num}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-[#123B2A]">
                  {svc.num}. {svc.title}
                </h3>
                <p className="mt-2 text-sm text-neutral-600 leading-relaxed flex-1">{svc.desc}</p>
                <span className="mt-4 pt-3 border-t border-neutral-100 text-xs font-medium text-[#123B2A] inline-flex items-center gap-1">
                  Explore <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-14 sm:py-16 bg-white border-b border-neutral-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border border-neutral-200 rounded-xl p-6 sm:p-8 bg-[#F6F8F5] space-y-3">
            <Target className="w-6 h-6 text-[#123B2A]" />
            <h2 className="font-display text-2xl font-bold text-[#123B2A]">Our Mission</h2>
            <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
              Our mission is to make real estate transactions more transparent, accessible, and
              convenient by bringing property buyers, sellers, investors, and developers together on
              one platform.
            </p>
            <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
              We aim to simplify property discovery, provide relevant information, and support
              customers throughout their real estate journey.
            </p>
          </div>

          <div className="border border-neutral-200 rounded-xl p-6 sm:p-8 bg-[#F6F8F5] space-y-3">
            <Compass className="w-6 h-6 text-[#C6A15B]" />
            <h2 className="font-display text-2xl font-bold text-[#123B2A]">Our Vision</h2>
            <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
              Our vision is to become a trusted real estate marketplace and advisory destination
              connecting property opportunities across Chandigarh Tricity, Punjab, and international
              markets, including Dubai.
            </p>
            <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
              We want to build a platform where people can explore properties, compare
              opportunities, connect with relevant stakeholders, and make informed real estate
              decisions.
            </p>
          </div>
        </div>
      </section>

      {/* Why Choose Trimaan */}
      <section className="py-14 sm:py-16 bg-[#F6F8F5] border-b border-neutral-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#123B2A] mb-8">
            Why Choose Trimaan Real Estate And Developer?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_CHOOSE_ITEMS.map((item) => (
              <div
                key={item.num}
                className="bg-white border border-neutral-200 rounded-xl p-6 space-y-2"
              >
                <span className="font-mono text-xs font-semibold text-[#A98643]">
                  0{item.num}
                </span>
                <h3 className="font-display text-base font-semibold text-[#123B2A]">
                  {item.num}. {item.title}
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Our Commitment */}
      <section className="py-14 sm:py-16 bg-white border-b border-neutral-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#123B2A]">
            Our Commitment
          </h2>
          <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
            At Trimaan Real Estate And Developer, we believe every property decision deserves
            attention, transparency, and proper consideration.
          </p>
          <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
            We are committed to creating a dependable property marketplace where buyers can explore
            opportunities, sellers can showcase their properties, and investors can discover
            potential real estate options.
          </p>
          <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
            Our goal is not simply to connect people with properties but to help them take informed
            steps towards their real estate goals.
          </p>
          <div className="mt-6 p-6 rounded-xl bg-[#F6F8F5] border border-neutral-200">
            <p className="font-display text-base sm:text-lg font-bold text-[#123B2A]">
              Trimaan Real Estate And Developer – Connecting People With Property Opportunities.
            </p>
            <p className="mt-1 text-sm text-neutral-600">
              Explore properties. Discover opportunities. Make informed decisions.
            </p>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-14 sm:py-16 bg-[#F6F8F5] border-b border-neutral-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#123B2A] mb-2">
            Frequently Asked Questions (FAQs)
          </h2>
          <p className="text-sm text-neutral-600 mb-8">
            Answers to common questions about buying, selling, and investing across Chandigarh
            Tricity, Punjab, and Dubai.
          </p>

          <div className="space-y-3">
            {ABOUT_FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="bg-white border border-neutral-200 rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-neutral-50/70 transition-colors"
                  >
                    <span className="font-display text-sm sm:text-base font-semibold text-[#123B2A]">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#123B2A] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-sm text-neutral-700 leading-relaxed border-t border-neutral-100">
                      <p>{faq.a}</p>
                      {faq.bullets && (
                        <ul className="mt-2.5 space-y-1.5 list-disc list-inside text-neutral-700">
                          {faq.bullets.map((b) => (
                            <li key={b}>{b}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Client Testimonials */}
      <TestimonialSection />

      {/* Get in Touch With Us CTA */}
      <section className="py-14 sm:py-16 bg-[#123B2A] text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-2 max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold">Get in Touch With Us</h2>
            <p className="text-sm sm:text-base text-neutral-200">
              Looking to buy, sell, or invest in property? Connect with{' '}
              <strong className="text-white">Trimaan Real Estate And Developer</strong> and explore
              real estate opportunities that match your requirements.
            </p>
            <p className="text-sm font-semibold text-[#C6A15B] pt-1">
              Your Property Journey Starts Here!
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/contact"
              className="px-5 py-2.5 bg-[#C6A15B] text-[#123B2A] font-semibold text-sm rounded-lg hover:bg-[#b5914b] transition-colors whitespace-nowrap"
            >
              Contact Our Team
            </Link>
            <Link
              to="/search"
              className="px-5 py-2.5 border border-white/30 text-white font-medium text-sm rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              Explore Properties
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export function ContactPage() {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Property Inquiry');
  const [message, setMessage] = useState('');
  const [challengeAnswer, setChallengeAnswer] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [deliveryInfo, setDeliveryInfo] = useState<{
    emailDelivered: boolean;
    recipient: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/contact', {
        name,
        email,
        phone,
        subject,
        message,
        challengeAnswer,
        challengeExpected: '9',
        honeypot,
      });
      const recipient = res.data.recipient || 'md.swics@gmail.com';
      setDeliveryInfo({
        emailDelivered: Boolean(res.data.emailDelivered),
        recipient,
      });
      showToast(res.data.message || 'Thank you! Your message has been received.', 'success');
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      setChallengeAnswer('');
      setSent(true);
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Could not send message.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F6F8F5] min-h-screen py-12">
      <SeoHead
        title="Contact Us | Trimaan Real Estate And Developer"
        description="Reach the Trimaan Real Estate And Developer office in Mohali for property advisory, developer partnerships, or support."
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'Contact Us' }]} />
        <h1 className="mt-4 font-display text-3xl font-bold text-[#123B2A]">Contact Our Desk</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Speak with our property advisors or partner onboarding desk in Mohali.
        </p>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-[#123B2A]">Head Office</h2>
              <p className="mt-2 flex items-start gap-2 text-sm text-neutral-600 leading-relaxed">
                <MapPin className="w-4 h-4 text-[#C6A15B] shrink-0 mt-0.5" />
                <span>SCF 66, 3rd Floor, Phase 5, Sector 59, Sahibzada Ajit Singh Nagar, Punjab 160059</span>
              </p>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-neutral-500">Contact Us</h3>
              <a
                href="tel:+919814775557"
                className="mt-1 flex items-center gap-2 text-sm text-[#252B27] hover:text-[#123B2A] tabular-nums"
              >
                <Phone className="w-4 h-4 text-[#123B2A]" />
                <span>+91 98147 75557</span>
              </a>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-neutral-500">Email</h3>
              <a
                href="mailto:info@trimaan.com"
                className="mt-1 flex items-center gap-2 text-sm text-[#252B27] hover:text-[#123B2A]"
              >
                <Mail className="w-4 h-4 text-[#123B2A]" />
                <span>info@trimaan.com</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white border border-neutral-200 rounded-xl p-6 sm:p-8">
            {sent ? (
              <div className="text-center py-8 space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#123B2A] mx-auto" />
                <h2 className="font-display text-xl font-semibold text-[#123B2A]">
                  Message Received
                </h2>
                <p className="text-sm text-neutral-600 max-w-md mx-auto leading-relaxed">
                  {deliveryInfo?.emailDelivered ? (
                    <>
                      Thank you for contacting Trimaan Real Estate And Developer. Your inquiry has
                      been emailed directly to{' '}
                      <span className="font-semibold text-[#123B2A]">{deliveryInfo.recipient}</span>{' '}
                      and logged with our advisory desk.
                    </>
                  ) : (
                    <>
                      Thank you for contacting Trimaan Real Estate And Developer. Your inquiry has
                      been received and saved for our advisory team (
                      <span className="font-semibold text-[#123B2A]">
                        {deliveryInfo?.recipient || 'md.swics@gmail.com'}
                      </span>
                      ). A representative will reach out to you shortly.
                    </>
                  )}
                </p>
                <div>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="mt-2 px-4 py-2 text-xs font-semibold border border-[#123B2A]/30 text-[#123B2A] rounded-lg hover:bg-[#F6F8F5]"
                  >
                    Send Another Message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <input
                  type="text"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="hidden"
                  tabIndex={-1}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Email *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Subject</label>
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white"
                    >
                      <option>Property Inquiry</option>
                      <option>List Project as Builder</option>
                      <option>Partner Agency Onboarding</option>
                      <option>Support &amp; Listing Correction</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Message *</label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Spam Verification: What is 5 + 4? *
                  </label>
                  <input
                    type="text"
                    required
                    value={challengeAnswer}
                    onChange={(e) => setChallengeAnswer(e.target.value)}
                    className="w-40 px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 bg-[#123B2A] text-white text-sm font-semibold rounded-lg hover:bg-[#0B261B] disabled:opacity-50"
                >
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-5">
      <SeoHead
        title="Privacy Policy | Trimaan Real Estate And Developer"
        description="Privacy Policy detailing how Trimaan Real Estate And Developer collects, uses, and protects user and inquiry data."
      />
      <Breadcrumbs items={[{ label: 'Privacy Policy' }]} />
      <h1 className="font-display text-3xl font-bold text-[#123B2A]">Privacy Policy</h1>
      <p className="text-sm text-neutral-600 leading-relaxed">
        Trimaan Real Estate And Developer respects your privacy. Personal information collected during account registration, property submission, and buyer inquiries (such as name, email address, and phone number) is used solely to facilitate property discovery, listing verification, and direct buyer-seller communication.
      </p>
      <p className="text-sm text-neutral-600 leading-relaxed">
        Passwords are stored using cryptographic hashing, and private contact details are never exposed publicly when a property owner disables public phone visibility. Interactive map and address autocomplete features integrate Google Maps Platform services and are subject to Google’s Privacy Policy.
      </p>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-5">
      <SeoHead
        title="Terms and Conditions | Trimaan Real Estate And Developer"
        description="Terms and conditions governing property submissions, buyer inquiries, and usage of Trimaan Real Estate And Developer."
      />
      <Breadcrumbs items={[{ label: 'Terms and Conditions' }]} />
      <h1 className="font-display text-3xl font-bold text-[#123B2A]">Terms and Conditions</h1>
      <p className="text-sm text-neutral-600 leading-relaxed">
        All property listings submitted to Trimaan Real Estate And Developer are subject to administrative review before public listing. Material edits to an approved property automatically return the listing to pending status for re-verification.
      </p>
      <p className="text-sm text-neutral-600 leading-relaxed">
        Users must provide accurate property dimensions, title details, and pricing. Buyers and tenants are advised to conduct independent legal title verification and inspect official RERA/municipal approvals prior to executing sale or lease agreements.
      </p>
    </div>
  );
}

export function SitemapPage() {
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);

  useEffect(() => {
    void api.get('/locations').then((r) => setLocations(r.data.items || []));
    void api.get('/properties?limit=30').then((r) => setProperties(r.data.items || []));
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <SeoHead
        title="Sitemap | Trimaan Real Estate And Developer"
        description="HTML directory of property categories, city landing pages, and live approved listings on Trimaan."
      />
      <Breadcrumbs items={[{ label: 'Sitemap' }]} />
      <h1 className="font-display text-3xl font-bold text-[#123B2A]">HTML Sitemap</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
        <div>
          <h2 className="font-display font-semibold text-[#123B2A] mb-3">Categories</h2>
          <ul className="space-y-2 text-neutral-600">
            <li><Link to="/buy" className="hover:underline">Buy Property</Link></li>
            <li><Link to="/rent" className="hover:underline">Rent Property</Link></li>
            <li><Link to="/commercial" className="hover:underline">Commercial Property</Link></li>
            <li><Link to="/residential" className="hover:underline">Residential Property</Link></li>
            <li><Link to="/plots-land" className="hover:underline">Plot &amp; Land</Link></li>
            <li><Link to="/agricultural-land" className="hover:underline">Agricultural Land</Link></li>
            <li><Link to="/compare" className="hover:underline">Compare Properties</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="font-display font-semibold text-[#123B2A] mb-3">Locations</h2>
          <ul className="space-y-2 text-neutral-600">
            {locations.map((l) => (
              <li key={l._id}>
                <Link to={`/property/buy/${l.slug}`} className="hover:underline">
                  Buy Property in {l.city}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-display font-semibold text-[#123B2A] mb-3">Approved Listings</h2>
          <ul className="space-y-2 text-neutral-600">
            {properties.map((p) => (
              <li key={p._id}>
                <Link to={`/property/${p.slug}`} className="hover:underline line-clamp-1">
                  {p.propertyCode} – {p.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center">
      <SeoHead title="Page Not Found | Trimaan Real Estate" description="Requested page was not found." noIndex />
      <p className="font-mono text-sm font-semibold text-[#C6A15B]">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-[#123B2A]">Page Not Found</h1>
      <p className="mt-2 text-sm text-neutral-600">
        The property or page you are looking for does not exist or has moved.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block px-5 py-2.5 bg-[#123B2A] text-white text-sm font-medium rounded-lg"
      >
        Return to Homepage
      </Link>
    </div>
  );
}
