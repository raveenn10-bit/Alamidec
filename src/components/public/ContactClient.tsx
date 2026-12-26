'use client';

import { time12 } from '@/lib/dates';
import { BrandName, withBrand } from '@/components/public/Brand';
import { trackConversion } from '@/components/platform/ConsentAnalytics';
import InstagramIcon from './InstagramIcon';

import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, MapPin, Search } from 'lucide-react';
import type { PropertySettings, WebsiteContent } from '@/lib/types';

export default function ContactClient({
  settings,
  content,
}: {
  settings: PropertySettings;
  content: WebsiteContent;
}) {
  const [faqQuery, setFaqQuery] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [inquiryType, setInquiryType] = useState<'Contact' | 'Honeymoon' | 'Booking Inquiry'>('Contact');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return content.faqs;
    return content.faqs.filter(
      (f) =>
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
    );
  }, [content.faqs, faqQuery]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiry_type: inquiryType,
          guest_name: name,
          guest_email: email,
          guest_phone: phone,
          subject,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not send inquiry.');
        return;
      }
      trackConversion('contact_form');
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch {
      setError('Network error while sending inquiry.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-24">
      {/* Contact & Inquiry Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-[11px] uppercase tracking-[0.3em] text-champagne font-semibold">
            GET IN TOUCH
          </p>
          <h2 className="font-editorial text-4xl text-espresso">Direct Villa Concierge</h2>
          <p className="text-sm sm:text-base text-espresso/80 leading-relaxed">
            Questions about your stay, honeymoon arrangements, or availability? Send us a message
            and our team in Mihiripenna will respond personally.
          </p>

          <div className="space-y-4 border-t border-sand pt-6 text-sm">
            <p className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-champagne shrink-0 mt-1" />
              <span>{settings.address}</span>
            </p>
            <p className="flex items-center gap-3">
              <Clock className="h-4 w-4 text-champagne shrink-0" />
              <span>Check-in: {time12(settings.checkin_time)} · Check-out: {time12(settings.checkout_time)} ({settings.timezone})</span>
            </p>
            {settings.contact_email && (
              <p>
                <span className="text-espresso/65">Email: </span>
                <a href={`mailto:${settings.contact_email}`} className="underline text-olive">
                  {settings.contact_email}
                </a>
              </p>
            )}
            {settings.contact_phone && (
              <p>
                <span className="text-espresso/65">Phone: </span>
                <span>{settings.contact_phone}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={settings.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-olive/35 px-4 py-2.5 text-xs uppercase tracking-[0.2em] text-olive hover:border-espresso transition"
            >
              <InstagramIcon className="h-3.5 w-3.5" />
              Instagram
            </a>
            <a
              href={settings.google_maps_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-olive/35 px-4 py-2.5 text-xs uppercase tracking-[0.2em] text-olive hover:border-espresso transition"
            >
              <MapPin className="h-3.5 w-3.5" />
              Google Maps
            </a>
          </div>
        </div>

        <div className="lg:col-span-7 border border-sand bg-ivory p-6 sm:p-10">
          {sent ? (
            <div className="py-10 text-center space-y-4">
              <CheckCircle2 className="h-10 w-10 text-champagne mx-auto" />
              <h3 className="font-editorial text-3xl text-espresso">Inquiry Sent</h3>
              <p className="text-sm text-espresso/80 max-w-md mx-auto">
                Thank you for reaching out to <BrandName />. Our team has received your message and
                will reply shortly.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="border border-olive px-6 py-2.5 text-xs uppercase tracking-[0.2em] text-olive hover:bg-olive hover:text-ivory transition"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5 text-xs uppercase tracking-wider text-espresso/75">
                  Your Name *
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="border border-sand bg-white/70 px-3.5 py-2.5 text-sm text-espresso focus:border-olive focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs uppercase tracking-wider text-espresso/75">
                  Email Address *
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="border border-sand bg-white/70 px-3.5 py-2.5 text-sm text-espresso focus:border-olive focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs uppercase tracking-wider text-espresso/75">
                  Phone / WhatsApp
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="border border-sand bg-white/70 px-3.5 py-2.5 text-sm text-espresso focus:border-olive focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs uppercase tracking-wider text-espresso/75">
                  Inquiry Topic
                  <select
                    value={inquiryType}
                    onChange={(e) =>
                      setInquiryType(e.target.value as 'Contact' | 'Honeymoon' | 'Booking Inquiry')
                    }
                    className="border border-sand bg-white/70 px-3.5 py-2.5 text-sm text-espresso focus:border-olive focus:outline-none"
                  >
                    <option value="Contact">General Question</option>
                    <option value="Honeymoon">Honeymoon Arrangements</option>
                    <option value="Booking Inquiry">Dates &amp; Rates</option>
                  </select>
                </label>
              </div>
              <label className="flex flex-col gap-1.5 text-xs uppercase tracking-wider text-espresso/75">
                Subject
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="How can we assist you?"
                  className="border border-sand bg-white/70 px-3.5 py-2.5 text-sm text-espresso focus:border-olive focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs uppercase tracking-wider text-espresso/75">
                Message *
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="border border-sand bg-white/70 px-3.5 py-2.5 text-sm text-espresso focus:border-olive focus:outline-none"
                />
              </label>
              {error && <p className="text-xs text-red-700">{error}</p>}
              <button
                type="submit"
                disabled={sending}
                className="w-full bg-espresso text-ivory py-3.5 text-xs font-semibold uppercase tracking-[0.24em] hover:bg-olive transition disabled:opacity-50"
              >
                {sending ? 'Sending...' : 'Send Inquiry'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <section id="faq" className="space-y-8 border-t border-sand pt-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-champagne font-semibold">
              FREQUENTLY ASKED QUESTIONS
            </p>
            <h2 className="font-editorial text-4xl text-espresso mt-1">Good to Know</h2>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-espresso/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Search questions..."
              className="w-full border border-sand bg-white/70 pl-9 pr-3 py-2 text-sm text-espresso focus:border-olive focus:outline-none"
            />
          </div>
        </div>

        <div className="divide-y divide-sand border-y border-sand">
          {filteredFaqs.map((faq) => (
            <details key={faq.id} className="group py-5">
              <summary className="flex cursor-pointer items-center justify-between gap-4 font-editorial text-2xl text-espresso list-none">
                <span>{withBrand(faq.question)}</span>
                <span className="text-champagne text-xl group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-espresso/80 max-w-3xl">
                {withBrand(faq.answer)}
              </p>
            </details>
          ))}
          {filteredFaqs.length === 0 && (
            <p className="py-8 text-sm text-espresso/65">No matching questions found.</p>
          )}
        </div>
      </section>

      {/* Policies */}
      <section id="policies" className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-sand pt-14">
        <div className="border border-sand bg-ivory-dark/50 p-6 space-y-2.5">
          <h3 className="font-editorial text-2xl text-espresso">Booking Policy</h3>
          <p className="text-sm leading-relaxed text-espresso/80">{withBrand(content.booking_policy)}</p>
        </div>
        <div className="border border-sand bg-ivory-dark/50 p-6 space-y-2.5">
          <h3 className="font-editorial text-2xl text-espresso">Cancellation Policy</h3>
          <p className="text-sm leading-relaxed text-espresso/80">{withBrand(content.cancellation_policy)}</p>
        </div>
      </section>
    </div>
  );
}
