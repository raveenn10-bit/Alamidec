/**
 * ALAMI platform modules (AI concierge, marketing/SEO, integrations, CMS pages,
 * onboarding checklist, project admin, feature flags, privacy).
 * Each module is stored as one JSON document (see ./store.ts).
 * Secrets are NEVER stored here — they live in server environment variables.
 */

export type ChannelId =
  | 'web'
  | 'whatsapp'
  | 'instagram'
  | 'messenger'
  | 'airbnb'
  | 'bookingcom'
  | 'agoda';

export const CHANNELS: { id: ChannelId; label: string; note: string }[] = [
  { id: 'web', label: 'Website live chat', note: 'Built in. Needs GEMINI_API_KEY.' },
  { id: 'whatsapp', label: 'WhatsApp Business Cloud API', note: 'Needs WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, META_APP_SECRET, META_VERIFY_TOKEN.' },
  { id: 'instagram', label: 'Instagram Direct', note: 'Needs META_PAGE_TOKEN with instagram_manage_messages, META_APP_SECRET.' },
  { id: 'messenger', label: 'Facebook Messenger', note: 'Needs META_PAGE_TOKEN with pages_messaging, META_APP_SECRET.' },
  { id: 'airbnb', label: 'Airbnb messaging', note: 'Only via an approved channel manager (Beds24/Smoobu API). Not directly available.' },
  { id: 'bookingcom', label: 'Booking.com messaging', note: 'Only via an approved connectivity partner / channel manager.' },
  { id: 'agoda', label: 'Agoda messaging', note: 'Only where officially supported through a channel manager.' },
];

export interface AiSettings {
  enabled: boolean;
  provider: 'gemini';
  model: string;
  assistant_name: string;
  personality: string;
  tone: string;
  system_instructions: string;
  languages: string[];
  business_hours_start: string;
  business_hours_end: string;
  night_mode: 'ai_full' | 'ai_with_followup' | 'off';
  max_response_words: number;
  history_messages: number;
  escalation_keywords: string[];
  daily_message_limit: number;
  monthly_budget_usd: number;
  channels: Record<ChannelId, boolean>;
}

export const KB_CATEGORIES = [
  'Villa information',
  'Rooms',
  'Facilities & amenities',
  'Nightly rates',
  'Seasonal rates',
  'Check-in & check-out',
  'Booking procedure',
  'Cancellation policy',
  'Refund policy',
  'Honeymoon packages',
  'Romantic dinner',
  'Breakfast',
  'Airport transfers',
  'Taxi services',
  'Tours & experiences',
  'Nearby attractions',
  'Directions',
  'FAQ',
  'Photos & videos',
  'Special offers',
  'House rules',
] as const;

export interface KbEntry {
  id: string;
  category: string;
  title: string;
  content: string;
  status: 'draft' | 'published';
  source: 'manual' | 'document';
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  role: 'guest' | 'ai' | 'staff' | 'system';
  text: string;
  at: string;
  author?: string;
}

export type ConversationStatus = 'Open' | 'Needs human' | 'Waiting guest' | 'Closed';

export interface Conversation {
  id: string;
  channel: ChannelId;
  external_id: string;
  guest_name: string;
  guest_contact: string;
  language: string;
  status: ConversationStatus;
  ai_paused: boolean;
  escalated: boolean;
  escalation_reason: string;
  assigned_to: string;
  internal_notes: string;
  unread: number;
  booking_interest: { checkin?: string; checkout?: string; guests?: number } | null;
  messages: ChatMessage[];
  created_at: string;
  last_activity: string;
}

export interface AiUsage {
  day: string;
  day_count: number;
  month: string;
  month_count: number;
  month_cost_usd: number;
  last_error: string;
}

export interface SeoPage {
  path: string;
  title: string;
  description: string;
  canonical: string;
  og_title: string;
  og_description: string;
  og_image: string;
  noindex: boolean;
}

export interface Marketing {
  social: {
    instagram: string;
    facebook: string;
    tiktok: string;
    whatsapp: string;
    airbnb: string;
    bookingcom: string;
    agoda: string;
    google_maps: string;
    google_business: string;
  };
  instagram_embed_urls: string[];
  analytics: {
    ga4_id: string;
    gtm_id: string;
    meta_pixel_id: string;
    cf_beacon_token: string;
    search_console_verification: string;
  };
  seo_pages: SeoPage[];
  indexing_enabled: boolean;
  robots_disallow: string[];
  redirects: { from: string; to: string; permanent: boolean }[];
  structured_data_enabled: boolean;
}

export interface IntegrationConfig {
  enabled: Record<string, boolean>;
  last_test: Record<string, { ok: boolean; at: string; message: string }>;
}

export const LEGAL_PAGES = [
  { slug: 'about', title: 'About ALAMI Villas' },
  { slug: 'privacy-policy', title: 'Privacy Policy' },
  { slug: 'terms', title: 'Terms & Conditions' },
  { slug: 'cancellation-policy', title: 'Cancellation Policy' },
  { slug: 'refund-policy', title: 'Refund Policy' },
  { slug: 'house-rules', title: 'House Rules' },
  { slug: 'guidebook', title: 'Guest Guidebook' },
  { slug: 'reviews', title: 'Guest Reviews' },
] as const;

export interface CmsPage {
  slug: string;
  title: string;
  draft: string;
  published: string;
  published_at: string | null;
  revisions: { at: string; by: string; body: string }[];
}

export interface Brand {
  tagline: string;
  description: string;
  logo_url: string;
  logo_alt_url: string;
  favicon_url: string;
  color_primary: string;
  color_accent: string;
  copyright: string;
}

export type ChecklistStatus = 'Pending' | 'Submitted' | 'Verified' | 'Approved';
export interface ChecklistItem {
  id: string;
  label: string;
  status: ChecklistStatus;
  notes: string;
  attachment_url: string;
  completed_at: string | null;
}

export const CHECKLIST_LABELS = [
  'Original villa logo',
  'Villa exterior photographs',
  'Villa interior photographs',
  'Bedroom photographs',
  'Bathroom photographs',
  'Swimming pool photographs',
  'Garden photographs',
  'Cinematic villa videos',
  'Google Maps link',
  'Instagram profile',
  'Airbnb listing',
  'Booking.com listing',
  'Agoda listing',
  'Official WhatsApp number',
  'Official email address',
  'Nightly rates in LKR and USD',
  'Seasonal pricing',
  'Long-stay discounts',
  'Amenities list',
  'Breakfast prices',
  'Romantic dinner prices',
  'Airport pickup prices',
  'Tour prices',
  'Cancellation policies',
  'Refund policies',
  'House rules',
  'Guest guidebook',
  'PayHere merchant account',
  'Channel manager account',
  'Meta Business permissions',
  'Approved guest reviews',
];

export interface ProjectQuote {
  id: string;
  name: string;
  version: string;
  total_lkr: number;
  advance_lkr: number;
  monthly_min_lkr: number;
  monthly_max_lkr: number;
  notes: string;
  historical: boolean;
}

export interface ProjectAdmin {
  selected_quote_id: string;
  client_approval: 'Not requested' | 'Awaiting client' | 'Approved' | 'Declined';
  quotes: ProjectQuote[];
  milestones: { id: string; title: string; done: boolean; due: string }[];
  payments: { id: string; date: string; amount_lkr: number; note: string }[];
  addons: { id: string; title: string; amount_lkr: number; status: 'Proposed' | 'Approved' | 'Declined' }[];
  subscriptions: { id: string; service: string; monthly_lkr: number; renews_on: string; active: boolean }[];
}

export interface FeatureFlags {
  dynamic_pricing: boolean;
  ai_travel_planner: boolean;
  upsells: boolean;
  loyalty: boolean;
  multilingual: boolean;
}

export interface Upsell {
  id: string;
  title: string;
  description: string;
  image_url: string;
  price: number | null;
  currency: 'USD' | 'LKR';
  availability: string;
  max_capacity: number;
  advance_notice_hours: number;
  confirmed: boolean;
  active: boolean;
}

export interface Promotion {
  id: string;
  code: string;
  kind: 'returning_guest' | 'referral' | 'birthday' | 'anniversary' | 'seasonal';
  percent: number;
  active: boolean;
  notes: string;
}

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'si', label: 'සිංහල' },
  { code: 'de', label: 'Deutsch' },
  { code: 'fr', label: 'Français' },
  { code: 'ru', label: 'Русский' },
  { code: 'zh', label: '简体中文' },
] as const;

export interface Translations {
  /** key -> lang -> { text, approved } */
  entries: Record<string, Record<string, { text: string; approved: boolean }>>;
}

export interface ConsentRecord {
  id: string;
  visitor: string;
  analytics: boolean;
  marketing: boolean;
  at: string;
}

export interface PlatformDocs {
  ai_settings: AiSettings;
  knowledge_base: KbEntry[];
  conversations: Conversation[];
  ai_usage: AiUsage;
  marketing: Marketing;
  integrations: IntegrationConfig;
  pages: CmsPage[];
  brand: Brand;
  checklist: ChecklistItem[];
  project: ProjectAdmin;
  feature_flags: FeatureFlags;
  upsells: Upsell[];
  promotions: Promotion[];
  translations: Translations;
  consent_log: ConsentRecord[];
}

export type DocKey = keyof PlatformDocs;

/** Docs only owner / developer may read or write. */
export const RESTRICTED_DOCS: DocKey[] = ['project'];
/** Docs staff may read but only owner/manager/developer may write. */
export const MANAGER_WRITE_DOCS: DocKey[] = [
  'ai_settings',
  'marketing',
  'integrations',
  'brand',
  'feature_flags',
  'pages',
  'knowledge_base',
  'upsells',
  'promotions',
  'translations',
  'checklist',
];

const SEO_PATHS = ['/', '/villa', '/villa/plan', '/experiences', '/gallery', '/location', '/book', '/contact', '/faq', '/links'];

export function defaultDocs(): PlatformDocs {
  return {
    ai_settings: {
      enabled: false,
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      assistant_name: 'ALAMI Concierge',
      personality: 'Warm, discreet, gracious boutique-villa host',
      tone: 'Elegant and concise',
      system_instructions:
        'Answer only from the approved villa knowledge provided. If something is not in the knowledge, say you will check with the host. Never invent prices, availability, discounts, facilities or policies. Never confirm a booking or payment — only create an inquiry for the host.',
      languages: ['English'],
      business_hours_start: '08:00',
      business_hours_end: '21:00',
      night_mode: 'ai_with_followup',
      max_response_words: 120,
      history_messages: 12,
      escalation_keywords: [
        'refund',
        'complaint',
        'complain',
        'dispute',
        'chargeback',
        'discount',
        'cheaper',
        'lower price',
        'exception',
        'manager',
        'lawyer',
        'unhappy',
        'scam',
      ],
      daily_message_limit: 200,
      monthly_budget_usd: 5,
      channels: { web: true, whatsapp: false, instagram: false, messenger: false, airbnb: false, bookingcom: false, agoda: false },
    },
    knowledge_base: [],
    conversations: [],
    ai_usage: { day: '', day_count: 0, month: '', month_count: 0, month_cost_usd: 0, last_error: '' },
    marketing: {
      social: { instagram: '', facebook: '', tiktok: '', whatsapp: '', airbnb: '', bookingcom: '', agoda: '', google_maps: '', google_business: '' },
      instagram_embed_urls: [],
      analytics: { ga4_id: '', gtm_id: '', meta_pixel_id: '', cf_beacon_token: '', search_console_verification: '' },
      seo_pages: SEO_PATHS.map((p) => ({ path: p, title: '', description: '', canonical: '', og_title: '', og_description: '', og_image: '', noindex: false })),
      indexing_enabled: true,
      robots_disallow: ['/admin', '/api/'],
      redirects: [],
      structured_data_enabled: true,
    },
    integrations: { enabled: {}, last_test: {} },
    pages: LEGAL_PAGES.map((p) => ({ slug: p.slug, title: p.title, draft: '', published: '', published_at: null, revisions: [] })),
    brand: {
      tagline: 'Where Love Meets Paradise.',
      description: '',
      logo_url: '/images/brand/alami-logo-v2.webp',
      logo_alt_url: '',
      favicon_url: '',
      color_primary: '#3B2F2A',
      color_accent: '#C8A97E',
      copyright: '',
    },
    checklist: CHECKLIST_LABELS.map((label, i) => ({
      id: `chk-${i + 1}`,
      label,
      status: 'Pending',
      notes: '',
      attachment_url: '',
      completed_at: null,
    })),
    project: {
      selected_quote_id: '',
      client_approval: 'Not requested',
      quotes: [
        { id: 'q-original', name: 'Original quotation (website + additional dev)', version: 'v1', total_lkr: 23000, advance_lkr: 3000, monthly_min_lkr: 0, monthly_max_lkr: 0, notes: 'Website LKR 20,000 − discount 2,000 = 18,000; additional development 5,000. Remaining 20,000.', historical: true },
        { id: 'q-alloc', name: 'Revised allocation — Website + CMS', version: 'v2', total_lkr: 33000, advance_lkr: 0, monthly_min_lkr: 0, monthly_max_lkr: 0, notes: 'Website development 25,000 + CMS development 8,000.', historical: true },
        { id: 'q-a', name: 'Package A — Full Paid (incl. SEO)', version: 'v3', total_lkr: 133000, advance_lkr: 3000, monthly_min_lkr: 18000, monthly_max_lkr: 32000, notes: 'Historical proposal — not a confirmed invoice.', historical: true },
        { id: 'q-b', name: 'Package B — Budget (incl. SEO)', version: 'v3', total_lkr: 60000, advance_lkr: 3000, monthly_min_lkr: 0, monthly_max_lkr: 1000, notes: 'Historical proposal — not a confirmed invoice.', historical: true },
        { id: 'q-c', name: 'Package C — Hybrid (incl. SEO)', version: 'v3', total_lkr: 103000, advance_lkr: 3000, monthly_min_lkr: 13000, monthly_max_lkr: 25000, notes: 'Historical proposal — not a confirmed invoice.', historical: true },
      ],
      milestones: [],
      payments: [{ id: 'pay-advance', date: '', amount_lkr: 3000, note: 'Recorded advance' }],
      addons: [],
      subscriptions: [],
    },
    feature_flags: { dynamic_pricing: false, ai_travel_planner: false, upsells: false, loyalty: false, multilingual: false },
    upsells: [],
    promotions: [],
    translations: { entries: {} },
    consent_log: [],
  };
}
