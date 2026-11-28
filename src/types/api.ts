export interface StoreSettings {
  store_name: string;
  store_tagline: string;
  owner_name: string;
  phone: string;
  whatsapp: string;
  instagram_handle: string;
  address: string;
  service_area: string;
  announcement_enabled: boolean;
  announcement_text: string;
  shipping_method_title: string;
  shipping_is_postpaid: boolean;
  shipping_description: string;
  cart_reservation_minutes: number;
  card_to_card_number: string;
  card_to_card_holder: string;
  card_to_card_bank_name: string;
  card_to_card_shaba: string;
  card_to_card_instructions: string;
  default_meta_title: string;
  default_meta_description: string;
}

export interface NavigationItem {
  id: number;
  label: string;
  url: string;
  location: "HEADER" | "FOOTER";
  is_active: boolean;
  sort_order: number;
}

export interface SocialLink {
  id: number;
  platform: string;
  label: string;
  url: string;
  is_active: boolean;
  sort_order: number;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  parent: number | null;
  description: string;
  image: string | null;
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
  meta_title?: string;
  meta_description?: string;
  product_count: number;
  children: Category[];
}

export interface StoreBootstrap {
  settings: StoreSettings;
  header_navigation: NavigationItem[];
  footer_navigation: NavigationItem[];
  social_links: SocialLink[];
  categories: Category[];
}

export interface Banner {
  id: number;
  title: string;
  subtitle: string;
  cta_text: string;
  cta_url: string;
  image: string;
  mobile_image: string | null;
  position: "HERO" | "PROMO";
  is_active: boolean;
  sort_order: number;
}

export interface HomepageSection {
  id: number;
  section_type:
    | "HERO"
    | "FEATURED_CATEGORIES"
    | "BESTSELLERS"
    | "NEW_ARRIVALS"
    | "SPECIAL_OFFERS"
    | "BRAND_STORY"
    | "SHIPPING_INFO"
    | "CONTACT_CHANNELS";
  title: string;
  subtitle: string;
  is_enabled: boolean;
  sort_order: number;
  config_json: Record<string, unknown>;
}

export interface ProductVariant {
  id: number;
  title: string;
  sku: string;
  price: number;
  compare_at_price: number | null;
  weight_grams: number | null;
  is_default: boolean;
  is_active: boolean;
  stock_quantity: number;
  reserved_quantity: number;
  available_quantity: number;
  in_stock: boolean;
}

export interface ProductImage {
  id: number;
  image: string;
  alt_text: string;
  is_primary: boolean;
  sort_order: number;
}

export interface ProductAttributeValue {
  id: number;
  attribute: number;
  attribute_name: string;
  value: string;
}

export interface ProductSummary {
  id: number;
  name: string;
  slug: string;
  category: number;
  category_name: string;
  category_slug: string;
  short_description: string;
  status: string;
  is_featured: boolean;
  is_bestseller: boolean;
  sales_count: number;
  primary_image: string | null;
  min_price: number;
  compare_at_price: number | null;
  default_variant_id: number | null;
  available_quantity: number;
  in_stock: boolean;
  variants_count: number;
  created_at: string;
}

export interface ProductDetail extends ProductSummary {
  description: string;
  images: ProductImage[];
  variants: ProductVariant[];
  attributes: ProductAttributeValue[];
  tags: { id: number; name: string; slug: string }[];
  meta_title: string;
  meta_description: string;
  updated_at: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface HomepageData {
  sections: HomepageSection[];
  banners: Banner[];
  featured_categories: Category[];
  bestsellers: ProductSummary[];
  new_arrivals: ProductSummary[];
  special_offers: ProductSummary[];
}

export interface StaticPage {
  id: number;
  slug: string;
  title: string;
  content: string;
  meta_title: string;
  meta_description: string;
  is_published: boolean;
  updated_at: string;
}

export interface User {
  id: number;
  phone: string;
  full_name: string;
  email: string | null;
  role: "CUSTOMER" | "ORDER_OPERATOR" | "STORE_MANAGER" | "SUPER_ADMIN";
  phone_verified: boolean;
  is_admin_panel_user: boolean;
  national_code?: string;
  created_at: string;
}

export interface Address {
  id: number;
  title: string;
  recipient_name: string;
  recipient_phone: string;
  province: string;
  city: string;
  full_address: string;
  postal_code: string;
  is_default: boolean;
}

export interface CartItem {
  id: number;
  variant_id: number;
  variant_title: string;
  sku: string;
  product_id: number;
  product_name: string;
  product_slug: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  max_available: number;
  image: string | null;
}

export interface Cart {
  id: number;
  token: string;
  status: string;
  expires_at: string | null;
  remaining_seconds: number;
  reservation_minutes_setting: number;
  items: CartItem[];
  items_count: number;
  subtotal_amount: number;
  shipping_info: {
    method: string;
    is_postpaid: boolean;
    shipping_cost_added_to_online_total: number;
    note: string;
  };
}

export interface PaymentProvider {
  id: number;
  provider: "CARD_TO_CARD" | "SNAPPPAY" | "TOROBPAY" | "DIGIPAY";
  display_name: string;
  description: string;
  is_enabled: boolean;
  is_configured: boolean;
  approval_status: string;
  approval_status_display: string;
  is_available_for_checkout: boolean;
  sort_order: number;
  required_credentials: string[];
}

export interface PaymentReceipt {
  id: number;
  receipt_image: string;
  tracking_code: string;
  payer_note: string;
  submitted_at: string;
  review_status: "PENDING_REVIEW" | "APPROVED" | "REJECTED";
  review_status_display: string;
  reviewed_at: string | null;
  rejection_reason: string;
}

export interface Payment {
  id: string;
  method: "CARD_TO_CARD" | "SNAPPPAY" | "TOROBPAY" | "DIGIPAY";
  method_display: string;
  amount: number;
  status: string;
  status_display: string;
  verified_at: string | null;
  receipt: PaymentReceipt | null;
  created_at: string;
}

export interface OrderItem {
  id: number;
  variant: number;
  product_name_snapshot: string;
  variant_title_snapshot: string;
  sku_snapshot: string;
  unit_price_snapshot: number;
  quantity: number;
  line_total: number;
}

export interface OrderStatusHistoryItem {
  id: number;
  from_status: string;
  from_status_display: string;
  to_status: string;
  to_status_display: string;
  note: string;
  actor_name: string;
  created_at: string;
}

export interface OrderSummary {
  id: number;
  order_number: string;
  status: string;
  status_display: string;
  recipient_name: string;
  city: string;
  province: string;
  shipping_method_title: string;
  shipping_payment_type: string;
  postal_tracking_code: string;
  subtotal_amount: number;
  payable_amount: number;
  items_count: number;
  latest_payment: Payment | null;
  created_at: string;
}

export interface OrderDetail extends OrderSummary {
  recipient_phone: string;
  full_address: string;
  postal_code: string;
  shipping_method: string;
  shipping_note: string;
  customer_note: string;
  items: OrderItem[];
  status_history: OrderStatusHistoryItem[];
  payments: Payment[];
  updated_at: string;
}
