import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import JSZip from 'jszip';
import path from 'path';
import {
  UPLOADS_DIR,
  addCatalogProduct,
  addReview,
  claimAdminPassword,
  createOrder,
  deleteCatalogProduct,
  deleteOrder,
  deleteReview,
  getAdminDashboard,
  getAuthStatus,
  getExportableStoreData,
  getPublicStorefront,
  toggleReviewVisibility,
  trackOrder,
  updateCatalogProduct,
  updateOrderStatus,
  updateProductConfig,
  verifyAdminPassword,
} from './store.ts';
import type { OrderStatus, ProductConfig, SocialLink } from '../src/types/store.ts';

dotenv.config();

const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 12;

interface SessionPayload {
  role: 'admin';
  exp: number;
}

function signSessionToken(): string {
  const payload: SessionPayload = {
    role: 'admin',
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  next();
}

const VALID_ORDER_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'Pending',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
]);

function isNonEmptyString(val: unknown, maxLen = 400): val is string {
  return typeof val === 'string' && val.trim().length > 0 && val.trim().length <= maxLen;
}

function sanitizeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function sanitizeImagePathOrUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/uploads/') && !trimmed.includes('..')) {
    return trimmed;
  }
  const httpUrl = sanitizeHttpUrl(trimmed);
  return httpUrl ?? undefined;
}

function detectImageExtension(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

const ZIP_IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  '.git',
  '.aistudio',
]);
const ZIP_IGNORED_ROOT_DIRS = new Set(['data', 'public']);
type ZipScope = 'full' | 'public' | 'admin';

const ZIP_IGNORED_FILES = new Set([
  '.env',
  '.env.local',
  'package-lock.json',
  'bun.lock',
  'PreviewToolbar.tsx',
]);

const PUBLIC_ONLY_FILES = new Set(['AdminPage.tsx']);
const ADMIN_ONLY_IGNORED_FILES = new Set([
  'StorefrontPage.tsx',
  'ScrollCinemaStage.tsx',
  'AmberBottleVisual.tsx',
  'BloodOrangeVisual.tsx',
  'SkinTransformationStage.tsx',
  'CartDrawer.tsx',
  'OrderTrackerModal.tsx',
]);

const STANDALONE_PUBLIC_APP_TSX = `import { useCallback, useEffect, useState } from 'react';
import { StorefrontPage } from './components/StorefrontPage';
import { DEFAULT_PUBLIC_STOREFRONT } from './data/defaultStorefront';
import type { StorefrontPublicData } from './types/store';

export default function App() {
  const [storefront, setStorefront] = useState<StorefrontPublicData>(DEFAULT_PUBLIC_STOREFRONT);

  const fetchStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (!res.ok) return;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) return;
      const data = (await res.json()) as StorefrontPublicData;
      if (data && data.product) {
        setStorefront(data);
      }
    } catch {
      // Static-only hosting fallback uses DEFAULT_PUBLIC_STOREFRONT
    }
  }, []);

  useEffect(() => {
    fetchStorefront();
  }, [fetchStorefront]);

  return (
    <StorefrontPage
      product={storefront.product}
      catalogProducts={storefront.catalogProducts}
      reviews={storefront.reviews}
      onRefreshStorefront={fetchStorefront}
    />
  );
}
`;

const STANDALONE_ADMIN_APP_TSX = `import { AdminPage } from './components/AdminPage';

export default function App() {
  return (
    <AdminPage
      onNavigate={(path) => {
        window.location.href = path;
      }}
      onStorefrontUpdated={() => {}}
    />
  );
}
`;

function stripPreviewOnlyCode(source: string): string {
  return source
    .replace(/^.*\/\/ __PREVIEW_ONLY__.*\r?\n?/gm, '')
    .replace(/\s*\{\/\* __PREVIEW_ONLY_START__ \*\/\}[\s\S]*?\{\/\* __PREVIEW_ONLY_END__ \*\/\}/g, '');
}

function addDirectoryToZip(
  zip: JSZip,
  dirPath: string,
  zipRelPrefix: string,
  scope: ZipScope
): void {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (ZIP_IGNORED_DIRS.has(entry.name)) continue;
      if (!zipRelPrefix && ZIP_IGNORED_ROOT_DIRS.has(entry.name)) continue;
      addDirectoryToZip(
        zip,
        path.join(dirPath, entry.name),
        zipRelPrefix ? `${zipRelPrefix}/${entry.name}` : entry.name,
        scope
      );
    } else if (entry.isFile()) {
      if (ZIP_IGNORED_FILES.has(entry.name)) continue;
      if (scope === 'public' && PUBLIC_ONLY_FILES.has(entry.name)) continue;
      if (scope === 'admin' && ADMIN_ONLY_IGNORED_FILES.has(entry.name)) continue;

      const fullPath = path.join(dirPath, entry.name);
      const relPath = zipRelPrefix ? `${zipRelPrefix}/${entry.name}` : entry.name;
      if (relPath === 'src/App.tsx') {
        if (scope === 'public') {
          zip.file(relPath, STANDALONE_PUBLIC_APP_TSX);
        } else if (scope === 'admin') {
          zip.file(relPath, STANDALONE_ADMIN_APP_TSX);
        } else {
          zip.file(relPath, stripPreviewOnlyCode(fs.readFileSync(fullPath, 'utf8')));
        }
      } else {
        zip.file(relPath, fs.readFileSync(fullPath));
      }
    }
  }
}

async function buildProjectZip(
  includeCurrentData: boolean,
  scope: ZipScope = 'full'
): Promise<Buffer> {
  const zip = new JSZip();
  const projectRoot = process.cwd();

  addDirectoryToZip(zip, projectRoot, '', scope);

  if (includeCurrentData) {
    const exportStore = getExportableStoreData();
    zip.file(
      'data/store.json',
      JSON.stringify({ ...exportStore, adminCredential: null }, null, 2)
    );
    if (fs.existsSync(UPLOADS_DIR)) {
      const files = fs.readdirSync(UPLOADS_DIR);
      for (const f of files) {
        const full = path.join(UPLOADS_DIR, f);
        if (fs.statSync(full).isFile()) {
          zip.file(`data/uploads/${f}`, fs.readFileSync(full));
        }
      }
    }
  }

  zip.file(
    'README.md',
    [
      '# Ámbar Botanical — Storefront & Admin Control Panel',
      '',
      `Package Scope: ${scope}`,
      '',
      '## Local Setup',
      '1. `npm install`',
      '2. `npm run dev`',
      '',
      '## Deploy on Render (Web Service)',
      '- Build Command: `npm install && npm run build`',
      '- Start Command: `npm start`',
      '',
      '## Deploy on Vercel',
      '- Included `vercel.json` and `api/index.ts` handle routing and API requests automatically.',
      '',
    ].join('\n')
  );

  return zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

export function createApiApp(): Express {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  try {
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
  } catch {
    // Ignore if filesystem is read-only
  }

  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/storefront', (_req, res) => {
    res.json(getPublicStorefront());
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body as Record<string, unknown>;
    if (
      !isNonEmptyString(body.customerName, 120) ||
      !isNonEmptyString(body.customerEmail, 160) ||
      !isNonEmptyString(body.customerPhone, 60) ||
      !isNonEmptyString(body.shippingAddress, 240) ||
      !isNonEmptyString(body.city, 100) ||
      !isNonEmptyString(body.postalCode, 40)
    ) {
      res.status(400).json({ error: 'Please complete all required delivery fields.' });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(body.customerEmail.trim())) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const paymentMethod =
      body.paymentMethod === 'Cash on Delivery' ? 'Cash on Delivery' : 'Card';

    if (!Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({ error: 'Your bag is empty.' });
      return;
    }

    const items = body.items
      .filter(
        (item): item is { variantId: string; quantity: number } =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as { variantId?: unknown }).variantId === 'string' &&
          typeof (item as { quantity?: unknown }).quantity === 'number' &&
          Number.isFinite((item as { quantity: number }).quantity)
      )
      .map((i) => ({ variantId: i.variantId, quantity: i.quantity }));

    const result = createOrder({
      customerName: body.customerName,
      customerEmail: body.customerEmail,
      customerPhone: body.customerPhone,
      shippingAddress: body.shippingAddress,
      city: body.city,
      postalCode: body.postalCode,
      paymentMethod,
      items,
      notes: typeof body.notes === 'string' ? body.notes.slice(0, 300) : undefined,
    });

    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ order: result.order });
  });

  app.get('/api/orders/track', (req, res) => {
    const id = typeof req.query.id === 'string' ? req.query.id : '';
    const contact = typeof req.query.contact === 'string' ? req.query.contact : '';
    if (!id.trim() || !contact.trim()) {
      res.status(400).json({ error: 'Order number and email or phone digits are required.' });
      return;
    }
    const order = trackOrder(id, contact);
    if (!order) {
      res.status(404).json({ error: 'No matching order found. Check your order ID and contact info.' });
      return;
    }
    res.json({ order });
  });

  app.get('/api/admin/auth/status', (_req, res) => {
    res.json(getAuthStatus());
  });

  app.post('/api/admin/auth/claim', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = claimAdminPassword(password);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    const token = signSessionToken();
    res.json({ token });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }
    if (!verifyAdminPassword(password)) {
      res.status(401).json({ error: 'Invalid admin password.' });
      return;
    }
    const token = signSessionToken();
    res.json({ token });
  });

  app.get('/api/admin/auth/verify', requireAdminAuth, (_req, res) => {
    res.json({ authenticated: true });
  });

  app.get('/api/admin/dashboard', requireAdminAuth, (_req, res) => {
    res.json(getAdminDashboard());
  });

  app.post('/api/admin/upload', requireAdminAuth, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Please upload a valid PNG, JPG, or WebP image.' });
      return;
    }
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size must be 5 MB or less.' });
      return;
    }
    const detected = detectImageExtension(buffer);
    if (!detected) {
      res.status(400).json({ error: 'Unsupported or corrupted image file.' });
      return;
    }

    const fileName = `${crypto.randomUUID()}.${detected.ext}`;
    const resolvedPath = path.resolve(UPLOADS_DIR, fileName);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }

    try {
      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }
      fs.writeFileSync(resolvedPath, buffer);
      res.status(201).json({ url: `/uploads/${fileName}` });
    } catch {
      res.status(500).json({ error: 'Upload storage is unavailable in this environment.' });
    }
  });

  app.put('/api/admin/product', requireAdminAuth, (req, res) => {
    const next = req.body as Partial<ProductConfig>;
    if (
      !isNonEmptyString(next.brandName, 80) ||
      !isNonEmptyString(next.productName, 120) ||
      !isNonEmptyString(next.heroHeadline, 200) ||
      !Array.isArray(next.variants) ||
      next.variants.length === 0
    ) {
      res.status(400).json({ error: 'Invalid product configuration payload.' });
      return;
    }

    const current = getPublicStorefront().product;
    const sanitizedVariants = next.variants.map((v, idx) => ({
      id: isNonEmptyString(v.id, 40) ? v.id.trim() : `var-${idx + 1}`,
      label: isNonEmptyString(v.label, 80) ? v.label.trim() : 'Variant',
      volume: isNonEmptyString(v.volume, 40) ? v.volume.trim() : '30 ml',
      price: Math.max(1, Number(v.price) || 68),
      stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
      sku: isNonEmptyString(v.sku, 40) ? v.sku.trim() : `SKU-${idx + 1}`,
      note: typeof v.note === 'string' ? v.note.trim().slice(0, 60) : undefined,
    }));

    const sanitizedSpecs = Array.isArray(next.specs)
      ? next.specs
          .filter((s) => isNonEmptyString(s.label, 60) && isNonEmptyString(s.value, 220))
          .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
      : current.specs;

    const sanitizedPillars = Array.isArray(next.clinicalPillars)
      ? next.clinicalPillars
          .filter(
            (p) =>
              isNonEmptyString(p.title, 80) &&
              isNonEmptyString(p.metric, 100) &&
              isNonEmptyString(p.description, 260)
          )
          .map((p) => ({
            title: p.title.trim(),
            metric: p.metric.trim(),
            description: p.description.trim(),
          }))
      : current.clinicalPillars;

    const sanitizedSocialLinks: SocialLink[] = Array.isArray(next.socialLinks)
      ? next.socialLinks
          .map((link, idx): SocialLink | null => {
            const safeUrl = sanitizeHttpUrl(link?.url);
            if (!safeUrl || !isNonEmptyString(link?.label, 40)) return null;
            return {
              id: isNonEmptyString(link.id, 40) ? link.id.trim() : `soc-${idx + 1}`,
              label: link.label.trim(),
              url: safeUrl,
            };
          })
          .filter((x): x is SocialLink => x !== null)
      : current.socialLinks;

    const themeAccent =
      next.themeAccent === 'tangerine-gold' || next.themeAccent === 'crimson-amber'
        ? next.themeAccent
        : 'blood-orange';

    const updated = updateProductConfig({
      brandName: next.brandName.trim(),
      productName: next.productName.trim(),
      productTagline: isNonEmptyString(next.productTagline, 100)
        ? next.productTagline.trim()
        : current.productTagline,
      heroImageUrl: sanitizeImagePathOrUrl(next.heroImageUrl),
      heroHeadline: next.heroHeadline.trim(),
      heroSubcopy:
        typeof next.heroSubcopy === 'string'
          ? next.heroSubcopy.trim().slice(0, 320)
          : current.heroSubcopy,
      storyOrangeHeadline: isNonEmptyString(next.storyOrangeHeadline, 120)
        ? next.storyOrangeHeadline.trim()
        : current.storyOrangeHeadline,
      storyOrangeCopy:
        typeof next.storyOrangeCopy === 'string'
          ? next.storyOrangeCopy.trim().slice(0, 320)
          : current.storyOrangeCopy,
      storyMacroHeadline: isNonEmptyString(next.storyMacroHeadline, 120)
        ? next.storyMacroHeadline.trim()
        : current.storyMacroHeadline,
      storyMacroCopy:
        typeof next.storyMacroCopy === 'string'
          ? next.storyMacroCopy.trim().slice(0, 320)
          : current.storyMacroCopy,
      storyApplyHeadline: isNonEmptyString(next.storyApplyHeadline, 120)
        ? next.storyApplyHeadline.trim()
        : current.storyApplyHeadline,
      storyResultHeadline: isNonEmptyString(next.storyResultHeadline, 120)
        ? next.storyResultHeadline.trim()
        : current.storyResultHeadline,
      storyResultCopy:
        typeof next.storyResultCopy === 'string'
          ? next.storyResultCopy.trim().slice(0, 320)
          : current.storyResultCopy,
      currency: isNonEmptyString(next.currency, 8) ? next.currency.trim() : '$',
      freeShippingThreshold: Math.max(0, Number(next.freeShippingThreshold) || 0),
      shippingFee: Math.max(0, Number(next.shippingFee) || 0),
      announcementText:
        typeof next.announcementText === 'string'
          ? next.announcementText.trim().slice(0, 200)
          : current.announcementText,
      announcementVisible: Boolean(next.announcementVisible),
      themeAccent,
      specs: sanitizedSpecs,
      clinicalPillars: sanitizedPillars,
      variants: sanitizedVariants,
      socialLinks: sanitizedSocialLinks,
    });

    res.json({ product: updated });
  });

  app.post('/api/admin/catalog', requireAdminAuth, (req, res) => {
    const body = req.body as Record<string, unknown>;
    if (!isNonEmptyString(body.name, 120)) {
      res.status(400).json({ error: 'Product name is required.' });
      return;
    }
    const created = addCatalogProduct({
      name: body.name.trim(),
      subtitle: typeof body.subtitle === 'string' ? body.subtitle.trim().slice(0, 120) : '',
      price: Math.max(1, Number(body.price) || 48),
      volume: isNonEmptyString(body.volume, 40) ? body.volume.trim() : '30 ml',
      stock: Math.max(0, Math.floor(Number(body.stock) || 0)),
      sku: isNonEmptyString(body.sku, 40) ? body.sku.trim() : `CAT-${Date.now().toString().slice(-4)}`,
      imageUrl: sanitizeImagePathOrUrl(body.imageUrl),
      description:
        typeof body.description === 'string' ? body.description.trim().slice(0, 360) : '',
      visible: body.visible !== false,
    });
    res.status(201).json({ product: created });
  });

  app.put('/api/admin/catalog/:id', requireAdminAuth, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const updated = updateCatalogProduct(req.params.id, {
      name: isNonEmptyString(body.name, 120) ? body.name.trim() : undefined,
      subtitle: typeof body.subtitle === 'string' ? body.subtitle.trim().slice(0, 120) : undefined,
      price: typeof body.price === 'number' ? Math.max(1, body.price) : undefined,
      volume: isNonEmptyString(body.volume, 40) ? body.volume.trim() : undefined,
      stock:
        typeof body.stock === 'number' ? Math.max(0, Math.floor(body.stock)) : undefined,
      sku: isNonEmptyString(body.sku, 40) ? body.sku.trim() : undefined,
      imageUrl:
        body.imageUrl === null || body.imageUrl === ''
          ? undefined
          : sanitizeImagePathOrUrl(body.imageUrl),
      description:
        typeof body.description === 'string' ? body.description.trim().slice(0, 360) : undefined,
      visible: typeof body.visible === 'boolean' ? body.visible : undefined,
    });
    if (!updated) {
      res.status(404).json({ error: 'Catalog product not found.' });
      return;
    }
    res.json({ product: updated });
  });

  app.delete('/api/admin/catalog/:id', requireAdminAuth, (req, res) => {
    const ok = deleteCatalogProduct(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Catalog product not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  app.patch('/api/admin/orders/:id', requireAdminAuth, (req, res) => {
    const status = req.body?.status as OrderStatus;
    if (!VALID_ORDER_STATUSES.has(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const updated = updateOrderStatus(req.params.id, status);
    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order: updated });
  });

  app.delete('/api/admin/orders/:id', requireAdminAuth, (req, res) => {
    const ok = deleteOrder(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  app.post('/api/admin/reviews', requireAdminAuth, (req, res) => {
    const body = req.body as Record<string, unknown>;
    if (
      !isNonEmptyString(body.author, 80) ||
      !isNonEmptyString(body.headline, 140) ||
      !isNonEmptyString(body.body, 500)
    ) {
      res.status(400).json({ error: 'Author, headline, and review text are required.' });
      return;
    }
    const review = addReview({
      author: body.author,
      location: isNonEmptyString(body.location, 80) ? body.location : 'Verified Buyer',
      skinType: isNonEmptyString(body.skinType, 80) ? body.skinType : 'All Skin Types',
      rating: typeof body.rating === 'number' ? body.rating : 5,
      headline: body.headline,
      body: body.body,
      verified: body.verified !== false,
      visible: body.visible !== false,
    });
    res.status(201).json({ review });
  });

  app.patch('/api/admin/reviews/:id', requireAdminAuth, (req, res) => {
    const visible = Boolean(req.body?.visible);
    const updated = toggleReviewVisibility(req.params.id, visible);
    if (!updated) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ review: updated });
  });

  app.delete('/api/admin/reviews/:id', requireAdminAuth, (req, res) => {
    const ok = deleteReview(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  app.get('/api/starter-zip', async (req, res) => {
    const rawScope = req.query.scope;
    const scope: ZipScope =
      rawScope === 'public' || rawScope === 'admin' ? rawScope : 'full';
    const zipBuffer = await buildProjectZip(false, scope);
    const filename =
      scope === 'admin'
        ? 'ambar-admin-panel.zip'
        : scope === 'public'
        ? 'ambar-public-storefront.zip'
        : 'ambar-storefront-fresh.zip';
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(zipBuffer);
  });

  app.get('/api/admin/export-zip', requireAdminAuth, async (req, res) => {
    const includeCurrentData = req.query.mode === 'with-data';
    const rawScope = req.query.scope;
    const scope: ZipScope =
      rawScope === 'public' || rawScope === 'admin' ? rawScope : 'full';
    const zipBuffer = await buildProjectZip(includeCurrentData, scope);
    const filename =
      scope === 'admin'
        ? 'ambar-admin-panel.zip'
        : scope === 'public'
        ? 'ambar-public-storefront.zip'
        : includeCurrentData
        ? 'ambar-storefront-customized.zip'
        : 'ambar-storefront-fresh.zip';

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(zipBuffer);
  });

  return app;
}
