export type ThemeAccent = 'blood-orange' | 'tangerine-gold' | 'crimson-amber';

export type OrderStatus =
  | 'Pending'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'Card' | 'Cash on Delivery';

export interface ProductVariant {
  id: string;
  label: string;
  volume: string;
  price: number;
  stock: number;
  sku: string;
  note?: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ClinicalPillar {
  title: string;
  metric: string;
  description: string;
}

export interface SocialLink {
  id: string;
  label: string;
  url: string;
}

export interface CatalogProduct {
  id: string;
  name: string;
  subtitle: string;
  price: number;
  volume: string;
  stock: number;
  sku: string;
  imageUrl?: string;
  description: string;
  visible: boolean;
}

export interface ProductConfig {
  brandName: string;
  productName: string;
  productTagline: string;
  heroImageUrl?: string;
  heroHeadline: string;
  heroSubcopy: string;
  storyOrangeHeadline: string;
  storyOrangeCopy: string;
  storyMacroHeadline: string;
  storyMacroCopy: string;
  storyApplyHeadline: string;
  storyResultHeadline: string;
  storyResultCopy: string;
  currency: string;
  freeShippingThreshold: number;
  shippingFee: number;
  announcementText: string;
  announcementVisible: boolean;
  themeAccent: ThemeAccent;
  specs: ProductSpec[];
  clinicalPillars: ClinicalPillar[];
  variants: ProductVariant[];
  socialLinks: SocialLink[];
}

export interface OrderItem {
  variantId: string;
  variantLabel: string;
  volume: string;
  unitPrice: number;
  quantity: number;
}

export interface Order {
  id: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  notes?: string;
}

export interface Review {
  id: string;
  author: string;
  location: string;
  skinType: string;
  rating: number;
  headline: string;
  body: string;
  verified: boolean;
  visible: boolean;
  createdAt: string;
}

export interface StorefrontPublicData {
  product: ProductConfig;
  catalogProducts: CatalogProduct[];
  reviews: Review[];
}

export interface AdminDashboardData {
  product: ProductConfig;
  catalogProducts: CatalogProduct[];
  orders: Order[];
  reviews: Review[];
  summary: {
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    averageOrderValue: number;
    totalUnitsSold: number;
    lowStockVariants: number;
  };
}

export interface AdminAuthStatus {
  mode: 'env_configured' | 'needs_claim' | 'claimed';
  claimed: boolean;
}
