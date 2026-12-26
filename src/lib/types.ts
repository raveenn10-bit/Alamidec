export type BookingStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Checked In'
  | 'Checked Out'
  | 'Cancelled'
  | 'No Show';

export type BookingSource = 'Website' | 'WhatsApp' | 'Airbnb' | 'Booking.com' | 'Manual';
export type CurrencyCode = 'USD' | 'LKR';
export type PaymentStatus = 'Unpaid' | 'Partially Paid' | 'Paid' | 'Refunded';
export type AdminRole = 'owner' | 'manager' | 'staff' | 'developer';
export type InquiryStatus = 'New' | 'Contacted' | 'Resolved';

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  password_hash: string;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PropertySettings {
  id: number;
  brand_name: string;
  address: string;
  bedrooms: number;
  bathrooms: number;
  max_guests: number;
  checkin_time: string;
  checkout_time: string;
  timezone: string;
  google_maps_url: string;
  instagram_url: string;
  whatsapp_number: string;
  contact_email: string;
  contact_phone: string;
  default_currency: CurrencyCode;
  lkr_per_usd: number;
  inquiry_only_pricing: boolean;
  base_nightly_usd: number | null;
  base_nightly_lkr: number | null;
  weekend_nightly_usd: number | null;
  weekend_nightly_lkr: number | null;
  min_stay_nights: number;
  advance_payment_percent: number;
  cleaning_fee_usd: number;
  service_charge_percent: number;
  airbnb_ical_url: string;
  bookingcom_ical_url: string;
  notify_admin_email: boolean;
  notify_guest_email: boolean;
  updated_at: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface WebsiteContent {
  id: number;
  hero_headline: string;
  hero_supporting: string;
  hero_cta_label: string;
  hero_desktop_image: string;
  hero_mobile_image: string;
  hero_video_url: string;
  about_eyebrow: string;
  about_headline: string;
  about_body: string;
  villa_overview: string;
  bedroom_one_desc: string;
  bedroom_two_desc: string;
  bathroom_desc: string;
  honeymoon_intro: string;
  location_intro: string;
  booking_policy: string;
  cancellation_policy: string;
  faqs: FAQItem[];
  seo_title: string;
  seo_description: string;
  footer_tagline: string;
  updated_at: string;
}

export interface Amenity {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  is_verified: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface Experience {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image_url: string;
  is_honeymoon_highlight: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface Guest {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  whatsapp: string;
  country: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  booking_ref: string;
  guest_id: string | null;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  guest_country: string;
  checkin_date: string;
  checkout_date: string;
  nights: number;
  guests_count: number;
  status: BookingStatus;
  source: BookingSource;
  currency: CurrencyCode;
  total_amount: number | null;
  advance_amount: number;
  payment_status: PaymentStatus;
  special_requests: string;
  internal_notes: string;
  policy_accepted: boolean;
  created_at: string;
  updated_at: string;
}

export interface AvailabilityBlock {
  id: string;
  start_date: string;
  end_date: string;
  reason: string;
  source: 'Manual' | 'Airbnb' | 'Booking.com' | 'Maintenance';
  notes: string;
  /** Mirrored from an Airbnb / Booking.com calendar; replaced on every sync. */
  external?: boolean;
  created_at: string;
}

export interface PricingRule {
  id: string;
  name: string;
  rule_type: 'seasonal' | 'special_date' | 'discount';
  start_date: string;
  end_date: string;
  nightly_usd: number | null;
  nightly_lkr: number | null;
  discount_percent: number;
  min_stay_nights: number;
  is_active: boolean;
  created_at: string;
}

export interface Payment {
  id: string;
  booking_id: string;
  amount: number;
  currency: CurrencyCode;
  payment_date: string;
  payment_method: string;
  payment_reference: string;
  notes: string;
  recorded_by: string;
  created_at: string;
}

export interface GalleryAsset {
  id: string;
  title: string;
  caption: string;
  alt_text: string;
  category: string;
  image_url: string;
  is_featured: boolean;
  is_factual_property_photo: boolean;
  sort_order: number;
  created_at: string;
}

export interface Inquiry {
  id: string;
  inquiry_type: 'Contact' | 'Booking Inquiry' | 'Honeymoon';
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  subject: string;
  message: string;
  status: InquiryStatus;
  internal_notes: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationLog {
  id: string;
  channel: string;
  recipient: string;
  subject: string;
  status: string;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_email: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface AlamiDatabase {
  admin_users: AdminUser[];
  property_settings: PropertySettings;
  website_content: WebsiteContent;
  amenities: Amenity[];
  experiences: Experience[];
  guests: Guest[];
  bookings: Booking[];
  availability_blocks: AvailabilityBlock[];
  pricing_rules: PricingRule[];
  payments: Payment[];
  gallery_assets: GalleryAsset[];
  inquiries: Inquiry[];
  notification_logs: NotificationLog[];
  audit_logs: AuditLog[];
}
