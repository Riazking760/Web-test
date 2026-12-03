import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { DEFAULT_PRODUCT, DEFAULT_REVIEWS } from '../src/data/defaultStorefront.ts';
import type {
  AdminDashboardData,
  CatalogProduct,
  Order,
  OrderStatus,
  ProductConfig,
  Review,
  StorefrontPublicData,
} from '../src/types/store.ts';

interface AdminCredential {
  salt: string;
  hash: string;
  claimedAt: string;
}

export interface PersistedStore {
  product: ProductConfig;
  catalogProducts: CatalogProduct[];
  orders: Order[];
  reviews: Review[];
  adminCredential: AdminCredential | null;
  nextOrderNumber: number;
}

export const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'ambar-data')
  : path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

function createFreshStore(): PersistedStore {
  return {
    product: structuredClone(DEFAULT_PRODUCT),
    catalogProducts: [],
    orders: [],
    reviews: structuredClone(DEFAULT_REVIEWS),
    adminCredential: null,
    nextOrderNumber: 1001,
  };
}

function ensureStoreFile(): PersistedStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const initial = createFreshStore();
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    return {
      product: {
        ...structuredClone(DEFAULT_PRODUCT),
        ...(parsed.product ?? {}),
        socialLinks: Array.isArray(parsed.product?.socialLinks)
          ? parsed.product.socialLinks
          : [],
      },
      catalogProducts: Array.isArray(parsed.catalogProducts) ? parsed.catalogProducts : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      reviews: Array.isArray(parsed.reviews)
        ? parsed.reviews
        : structuredClone(DEFAULT_REVIEWS),
      adminCredential: parsed.adminCredential ?? null,
      nextOrderNumber:
        typeof parsed.nextOrderNumber === 'number' ? parsed.nextOrderNumber : 1001,
    };
  } catch {
    return createFreshStore();
  }
}

let storeCache: PersistedStore = ensureStoreFile();

function saveStore(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(storeCache, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch {
    // Continue safely with in-memory cache if filesystem is ephemeral/read-only
  }
}

export function getPublicStorefront(): StorefrontPublicData {
  return {
    product: storeCache.product,
    catalogProducts: storeCache.catalogProducts.filter((p) => p.visible),
    reviews: storeCache.reviews.filter((r) => r.visible),
  };
}

export function getAdminDashboard(): AdminDashboardData {
  const validOrders = storeCache.orders.filter((o) => o.status !== 'Cancelled');
  const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
  const totalUnitsSold = validOrders.reduce(
    (sum, o) => sum + o.items.reduce((itemSum, i) => itemSum + i.quantity, 0),
    0
  );
  const pendingOrders = storeCache.orders.filter(
    (o) => o.status === 'Pending' || o.status === 'Processing'
  ).length;
  const lowStockVariants =
    storeCache.product.variants.filter((v) => v.stock <= 10).length +
    storeCache.catalogProducts.filter((p) => p.stock <= 10).length;

  return {
    product: storeCache.product,
    catalogProducts: storeCache.catalogProducts,
    orders: storeCache.orders,
    reviews: storeCache.reviews,
    summary: {
      totalRevenue,
      totalOrders: storeCache.orders.length,
      pendingOrders,
      averageOrderValue: validOrders.length > 0 ? totalRevenue / validOrders.length : 0,
      totalUnitsSold,
      lowStockVariants,
    },
  };
}

export function getExportableStoreData(): Omit<PersistedStore, 'adminCredential'> {
  return {
    product: storeCache.product,
    catalogProducts: storeCache.catalogProducts,
    orders: [],
    reviews: storeCache.reviews,
    nextOrderNumber: 1001,
  };
}

export function updateProductConfig(next: ProductConfig): ProductConfig {
  storeCache.product = next;
  saveStore();
  return storeCache.product;
}

export function addCatalogProduct(input: Omit<CatalogProduct, 'id'>): CatalogProduct {
  const item: CatalogProduct = {
    ...input,
    id: `cat-${crypto.randomUUID().slice(0, 8)}`,
  };
  storeCache.catalogProducts.unshift(item);
  saveStore();
  return item;
}

export function updateCatalogProduct(
  id: string,
  input: Partial<Omit<CatalogProduct, 'id'>>
): CatalogProduct | null {
  const idx = storeCache.catalogProducts.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  storeCache.catalogProducts[idx] = {
    ...storeCache.catalogProducts[idx],
    ...input,
  };
  saveStore();
  return storeCache.catalogProducts[idx];
}

export function deleteCatalogProduct(id: string): boolean {
  const prevLen = storeCache.catalogProducts.length;
  storeCache.catalogProducts = storeCache.catalogProducts.filter((p) => p.id !== id);
  if (storeCache.catalogProducts.length === prevLen) return false;
  saveStore();
  return true;
}

export function createOrder(input: {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  paymentMethod: 'Card' | 'Cash on Delivery';
  items: Array<{ variantId: string; quantity: number }>;
  notes?: string;
}): { order?: Order; error?: string } {
  if (!input.items.length) {
    return { error: 'Your bag is empty.' };
  }

  const resolvedItems: Order['items'] = [];
  for (const reqItem of input.items) {
    const qty = Math.max(1, Math.min(20, Math.floor(reqItem.quantity)));
    const variant = storeCache.product.variants.find((v) => v.id === reqItem.variantId);
    if (variant) {
      if (variant.stock < qty) {
        return {
          error: `Only ${variant.stock} unit(s) remaining for ${variant.label} (${variant.volume}).`,
        };
      }
      resolvedItems.push({
        variantId: variant.id,
        variantLabel: `${storeCache.product.productName} — ${variant.label}`,
        volume: variant.volume,
        unitPrice: variant.price,
        quantity: qty,
      });
      continue;
    }

    const catProd = storeCache.catalogProducts.find(
      (p) => p.id === reqItem.variantId && p.visible
    );
    if (!catProd) {
      return { error: `Selected option (${reqItem.variantId}) is no longer available.` };
    }
    if (catProd.stock < qty) {
      return {
        error: `Only ${catProd.stock} unit(s) remaining for ${catProd.name}.`,
      };
    }
    resolvedItems.push({
      variantId: catProd.id,
      variantLabel: catProd.name,
      volume: catProd.volume,
      unitPrice: catProd.price,
      quantity: qty,
    });
  }

  for (const item of resolvedItems) {
    const variant = storeCache.product.variants.find((v) => v.id === item.variantId);
    if (variant) {
      variant.stock = Math.max(0, variant.stock - item.quantity);
      continue;
    }
    const catProd = storeCache.catalogProducts.find((p) => p.id === item.variantId);
    if (catProd) {
      catProd.stock = Math.max(0, catProd.stock - item.quantity);
    }
  }

  const subtotal = resolvedItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const shipping =
    subtotal >= storeCache.product.freeShippingThreshold
      ? 0
      : storeCache.product.shippingFee;

  const orderId = `AMB-${storeCache.nextOrderNumber}`;
  storeCache.nextOrderNumber += 1;

  const newOrder: Order = {
    id: orderId,
    createdAt: new Date().toISOString(),
    customerName: input.customerName.trim(),
    customerEmail: input.customerEmail.trim(),
    customerPhone: input.customerPhone.trim(),
    shippingAddress: input.shippingAddress.trim(),
    city: input.city.trim(),
    postalCode: input.postalCode.trim(),
    paymentMethod: input.paymentMethod,
    items: resolvedItems,
    subtotal,
    shipping,
    total: subtotal + shipping,
    status: 'Pending',
    notes: input.notes?.trim() || undefined,
  };

  storeCache.orders.unshift(newOrder);
  saveStore();
  return { order: newOrder };
}

export function trackOrder(orderId: string, contact: string): Order | null {
  const cleanId = orderId.trim().toUpperCase();
  const cleanContact = contact.trim().toLowerCase();
  if (!cleanId || !cleanContact) return null;

  const found = storeCache.orders.find((o) => {
    if (o.id.toUpperCase() !== cleanId) return false;
    const emailMatch = o.customerEmail.toLowerCase() === cleanContact;
    const phoneDigits = o.customerPhone.replace(/\D/g, '');
    const inputDigits = cleanContact.replace(/\D/g, '');
    const phoneMatch = inputDigits.length >= 4 && phoneDigits.endsWith(inputDigits);
    return emailMatch || phoneMatch;
  });

  return found ?? null;
}

export function updateOrderStatus(orderId: string, status: OrderStatus): Order | null {
  const target = storeCache.orders.find((o) => o.id === orderId);
  if (!target) return null;
  target.status = status;
  saveStore();
  return target;
}

export function deleteOrder(orderId: string): boolean {
  const prevLen = storeCache.orders.length;
  storeCache.orders = storeCache.orders.filter((o) => o.id !== orderId);
  if (storeCache.orders.length === prevLen) return false;
  saveStore();
  return true;
}

export function addReview(input: {
  author: string;
  location: string;
  skinType: string;
  rating: number;
  headline: string;
  body: string;
  verified?: boolean;
  visible?: boolean;
}): Review {
  const review: Review = {
    id: `rev-${crypto.randomUUID().slice(0, 8)}`,
    author: input.author.trim(),
    location: input.location.trim(),
    skinType: input.skinType.trim(),
    rating: Math.max(1, Math.min(5, Math.round(input.rating))),
    headline: input.headline.trim(),
    body: input.body.trim(),
    verified: input.verified ?? true,
    visible: input.visible ?? true,
    createdAt: new Date().toISOString(),
  };
  storeCache.reviews.unshift(review);
  saveStore();
  return review;
}

export function toggleReviewVisibility(reviewId: string, visible: boolean): Review | null {
  const target = storeCache.reviews.find((r) => r.id === reviewId);
  if (!target) return null;
  target.visible = visible;
  saveStore();
  return target;
}

export function deleteReview(reviewId: string): boolean {
  const prevLen = storeCache.reviews.length;
  storeCache.reviews = storeCache.reviews.filter((r) => r.id !== reviewId);
  if (storeCache.reviews.length === prevLen) return false;
  saveStore();
  return true;
}

export function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE ?? '').trim();
}

export function getAuthStatus(): {
  mode: 'env_configured' | 'needs_claim' | 'claimed';
  claimed: boolean;
} {
  if (getEnvAdminPasscode().length > 0) {
    return { mode: 'env_configured', claimed: true };
  }
  if (storeCache.adminCredential) {
    return { mode: 'claimed', claimed: true };
  }
  return { mode: 'needs_claim', claimed: false };
}

export function claimAdminPassword(password: string): { ok: boolean; error?: string } {
  if (getEnvAdminPasscode().length > 0) {
    return { ok: false, error: 'Admin passcode is already managed by environment secrets.' };
  }
  if (storeCache.adminCredential) {
    return { ok: false, error: 'Admin access has already been claimed.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  storeCache.adminCredential = {
    salt,
    hash,
    claimedAt: new Date().toISOString(),
  };
  saveStore();
  return { ok: true };
}

export function verifyAdminPassword(password: string): boolean {
  const envPass = getEnvAdminPasscode();
  if (envPass.length > 0) {
    const a = crypto.createHash('sha256').update(password).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }
  const cred = storeCache.adminCredential;
  if (!cred) return false;
  const derived = crypto.scryptSync(password, cred.salt, 64);
  const stored = Buffer.from(cred.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}
