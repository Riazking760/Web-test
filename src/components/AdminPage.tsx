import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileArchive,
  ImagePlus,
  LayoutDashboard,
  Link2,
  Lock,
  LogOut,
  Menu,
  MessageSquareQuote,
  Package,
  Plus,
  RefreshCw,
  Save,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AdminAuthStatus,
  AdminDashboardData,
  CatalogProduct,
  OrderStatus,
  ProductConfig,
  ThemeAccent,
} from '../types/store';

interface AdminPageProps {
  onNavigate: (path: string) => void;
  onStorefrontUpdated: () => void;
}

type AdminTab = 'overview' | 'orders' | 'catalog' | 'customize' | 'reviews' | 'export';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const STATUS_STYLES: Record<OrderStatus, string> = {
  Pending: 'text-amber-700 bg-amber-50 border-amber-200',
  Processing: 'text-orange-700 bg-orange-50 border-orange-200',
  Shipped: 'text-sky-700 bg-sky-50 border-sky-200',
  Delivered: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  Cancelled: 'text-stone-500 bg-stone-100 border-stone-200',
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export const AdminPage: React.FC<AdminPageProps> = ({
  onNavigate,
  onStorefrontUpdated,
}) => {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [token, setToken] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Orders filter
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');

  // Product / Storefront customization draft
  const [productDraft, setProductDraft] = useState<ProductConfig | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingHeroImg, setUploadingHeroImg] = useState(false);

  // Social link quick-add state
  const [newSocialLabel, setNewSocialLabel] = useState('');
  const [newSocialUrl, setNewSocialUrl] = useState('');

  // Catalog product upload state
  const [catName, setCatName] = useState('');
  const [catSubtitle, setCatSubtitle] = useState('');
  const [catPrice, setCatPrice] = useState('54');
  const [catVolume, setCatVolume] = useState('30 ml');
  const [catStock, setCatStock] = useState('25');
  const [catSku, setCatSku] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catImgUrl, setCatImgUrl] = useState<string | undefined>(undefined);
  const [uploadingCatImg, setUploadingCatImg] = useState(false);
  const [creatingCatalog, setCreatingCatalog] = useState(false);

  // Reviews form state
  const [showNewReview, setShowNewReview] = useState(false);
  const [newRevAuthor, setNewRevAuthor] = useState('');
  const [newRevLocation, setNewRevLocation] = useState('');
  const [newRevSkinType, setNewRevSkinType] = useState('');
  const [newRevRating, setNewRevRating] = useState(5);
  const [newRevHeadline, setNewRevHeadline] = useState('');
  const [newRevBody, setNewRevBody] = useState('');

  // Code zip export state
  const [exportingMode, setExportingMode] = useState<'fresh' | 'with-data' | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    fetch('/api/admin/auth/status')
      .then((r) => r.json())
      .then((data: AdminAuthStatus) => setAuthStatus(data))
      .catch(() => setAuthError('Could not connect to admin authentication service.'));
  }, []);

  const loadDashboard = useCallback(async (authToken: string) => {
    setLoadingDash(true);
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken('');
        setDashboard(null);
        return;
      }
      const data = (await res.json()) as AdminDashboardData;
      setDashboard(data);
      setProductDraft(structuredClone(data.product));
    } catch {
      showToast('err', 'Failed to refresh dashboard data.');
    } finally {
      setLoadingDash(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      loadDashboard(token);
    }
  }, [token, loadDashboard]);

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authStatus) return;

    if (authStatus.mode === 'needs_claim') {
      if (passwordInput.length < 6) {
        setAuthError('Please choose a password of at least 6 characters.');
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      const endpoint =
        authStatus.mode === 'needs_claim'
          ? '/api/admin/auth/claim'
          : '/api/admin/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setPasswordInput('');
      setConfirmPasswordInput('');
      setToken(data.token);
      setAuthStatus({ mode: 'claimed', claimed: true });
    } catch {
      setAuthError('Network error during authentication.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const uploadImageFile = async (file: File): Promise<string | null> => {
    if (!token) return null;
    if (file.size > 5 * 1024 * 1024) {
      showToast('err', 'Image file must be 5 MB or smaller.');
      return null;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Image upload failed.');
        return null;
      }
      return data.url as string;
    } catch {
      showToast('err', 'Network error while uploading image.');
      return null;
    }
  };

  const handleHeroImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !productDraft) return;
    setUploadingHeroImg(true);
    const url = await uploadImageFile(file);
    setUploadingHeroImg(false);
    e.target.value = '';
    if (url) {
      const next = { ...productDraft, heroImageUrl: url };
      setProductDraft(next);
      showToast('ok', 'Flagship image uploaded. Save changes to publish live.');
    }
  };

  const handleCatalogImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCatImg(true);
    const url = await uploadImageFile(file);
    setUploadingCatImg(false);
    e.target.value = '';
    if (url) {
      setCatImgUrl(url);
      showToast('ok', 'Product photo uploaded.');
    }
  };

  const handleSaveProduct = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!token || !productDraft) return;
    setSavingProduct(true);
    try {
      const res = await fetch('/api/admin/product', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(productDraft),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Failed to save storefront settings.');
        return;
      }
      await loadDashboard(token);
      onStorefrontUpdated();
      showToast('ok', 'Storefront updated live.');
    } catch {
      showToast('err', 'Network error saving storefront settings.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleAddSocialLink = () => {
    if (!productDraft) return;
    const label = newSocialLabel.trim();
    const url = newSocialUrl.trim();
    if (!label || !url) {
      showToast('err', 'Enter both a platform name and URL.');
      return;
    }
    try {
      const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        showToast('err', 'URL must start with https:// or http://');
        return;
      }
      const nextLinks = [
        ...productDraft.socialLinks,
        {
          id: `soc-${Date.now().toString(36)}`,
          label,
          url: parsed.toString(),
        },
      ];
      setProductDraft({ ...productDraft, socialLinks: nextLinks });
      setNewSocialLabel('');
      setNewSocialUrl('');
    } catch {
      showToast('err', 'Please enter a valid URL.');
    }
  };

  const handleRemoveSocialLink = (id: string) => {
    if (!productDraft) return;
    setProductDraft({
      ...productDraft,
      socialLinks: productDraft.socialLinks.filter((l) => l.id !== id),
    });
  };

  const handleCreateCatalogProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setCreatingCatalog(true);
    try {
      const res = await fetch('/api/admin/catalog', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: catName,
          subtitle: catSubtitle,
          price: Number(catPrice) || 48,
          volume: catVolume || '30 ml',
          stock: Number(catStock) || 0,
          sku: catSku,
          description: catDesc,
          imageUrl: catImgUrl,
          visible: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Could not upload product.');
        return;
      }
      setCatName('');
      setCatSubtitle('');
      setCatPrice('54');
      setCatVolume('30 ml');
      setCatStock('25');
      setCatSku('');
      setCatDesc('');
      setCatImgUrl(undefined);
      await loadDashboard(token);
      onStorefrontUpdated();
      showToast('ok', 'New product added to public storefront.');
    } catch {
      showToast('err', 'Network error while uploading product.');
    } finally {
      setCreatingCatalog(false);
    }
  };

  const handleToggleCatalogVisibility = async (item: CatalogProduct) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/catalog/${encodeURIComponent(item.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ visible: !item.visible }),
      });
      if (!res.ok) return;
      await loadDashboard(token);
      onStorefrontUpdated();
      showToast('ok', item.visible ? 'Product hidden from storefront.' : 'Product published live.');
    } catch {
      showToast('err', 'Could not update product visibility.');
    }
  };

  const handleDeleteCatalogProduct = async (id: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/catalog/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      await loadDashboard(token);
      onStorefrontUpdated();
      showToast('ok', 'Product removed.');
    } catch {
      showToast('err', 'Failed to delete product.');
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        showToast('err', 'Could not update order status.');
        return;
      }
      await loadDashboard(token);
      showToast('ok', `Order ${orderId} marked ${status}.`);
    } catch {
      showToast('err', 'Failed to update order status.');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        showToast('err', 'Failed to delete order.');
        return;
      }
      await loadDashboard(token);
      showToast('ok', `Order ${orderId} removed.`);
    } catch {
      showToast('err', 'Network error while removing order.');
    }
  };

  const handleCreateReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          author: newRevAuthor,
          location: newRevLocation,
          skinType: newRevSkinType,
          rating: newRevRating,
          headline: newRevHeadline,
          body: newRevBody,
        }),
      });
      if (!res.ok) {
        showToast('err', 'Please complete all required review fields.');
        return;
      }
      setNewRevAuthor('');
      setNewRevLocation('');
      setNewRevSkinType('');
      setNewRevRating(5);
      setNewRevHeadline('');
      setNewRevBody('');
      setShowNewReview(false);
      await loadDashboard(token);
      onStorefrontUpdated();
      showToast('ok', 'Review published to storefront.');
    } catch {
      showToast('err', 'Could not publish review.');
    }
  };

  const handleToggleReviewVisibility = async (reviewId: string, visible: boolean) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(reviewId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ visible }),
      });
      if (!res.ok) return;
      await loadDashboard(token);
      onStorefrontUpdated();
      showToast('ok', visible ? 'Review visible on storefront.' : 'Review hidden from storefront.');
    } catch {
      showToast('err', 'Could not update review visibility.');
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(reviewId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      await loadDashboard(token);
      onStorefrontUpdated();
      showToast('ok', 'Review deleted.');
    } catch {
      showToast('err', 'Failed to delete review.');
    }
  };

  const handleDownloadCodeZip = async (mode: 'fresh' | 'with-data') => {
    if (!token) return;
    setExportingMode(mode);
    try {
      const res = await fetch(`/api/admin/export-zip?mode=${mode}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        showToast('err', 'Failed to package source code zip.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        mode === 'with-data'
          ? 'ambar-storefront-customized.zip'
          : 'ambar-storefront-fresh.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('ok', 'Source code archive downloaded.');
    } catch {
      showToast('err', 'Network error generating code zip.');
    } finally {
      setExportingMode(null);
    }
  };

  const filteredOrders = useMemo(() => {
    if (!dashboard) return [];
    const q = orderSearch.trim().toLowerCase();
    return dashboard.orders.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q)
      );
    });
  }, [dashboard, orderSearch, statusFilter]);

  // --- AUTHENTICATION GATE ---
  if (!token) {
    const isClaimMode = authStatus?.mode === 'needs_claim';
    return (
      <div className="flex min-h-screen flex-col justify-between bg-gradient-to-br from-[#D93B00] via-[#E84A00] to-[#941F00] p-6 text-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center gap-2 text-sm font-medium text-orange-100 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Storefront</span>
          </a>
          <span className="font-display text-2xl font-semibold">Ámbar</span>
        </div>

        <div className="mx-auto my-12 w-full max-w-md rounded-3xl border border-stone-200/80 bg-[#FAF7F3] p-8 text-stone-900 shadow-2xl">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-[#E84A00]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold text-stone-900">
                {isClaimMode ? 'Claim Admin Access' : 'Control Panel Sign In'}
              </h1>
              <p className="text-xs text-stone-500">
                {isClaimMode
                  ? 'Set your private passcode to manage products, social links, and export code.'
                  : 'Enter your administrator passcode to open the control panel.'}
              </p>
            </div>
          </div>

          {authError && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
              {authError}
            </div>
          )}

          <form onSubmit={handleClaimOrLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                {isClaimMode ? 'Create Admin Password' : 'Admin Password'}
              </label>
              <input
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none focus:border-[#E84A00]"
              />
            </div>

            {isClaimMode && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none focus:border-[#E84A00]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting || !authStatus}
              className="w-full cursor-pointer rounded-xl bg-[#E84A00] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#C83D00] disabled:opacity-60"
            >
              {authSubmitting
                ? 'Verifying...'
                : isClaimMode
                ? 'Set Password & Enter Panel'
                : 'Open Control Panel'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-orange-100/80">
          Dedicated Store Administration · Separate from Public App
        </p>
      </div>
    );
  }

  const currency = dashboard?.product.currency ?? '$';

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'orders', label: 'Orders', icon: <Package className="h-4 w-4" /> },
    { id: 'catalog', label: 'Upload Products', icon: <Upload className="h-4 w-4" /> },
    {
      id: 'customize',
      label: 'Customize & Social',
      icon: <SlidersHorizontal className="h-4 w-4" />,
    },
    { id: 'reviews', label: 'Reviews', icon: <MessageSquareQuote className="h-4 w-4" /> },
    { id: 'export', label: 'Download Code (.zip)', icon: <FileArchive className="h-4 w-4" /> },
  ];

  const tabTitles: Record<AdminTab, string> = {
    overview: 'Overview',
    orders: 'Orders Management',
    catalog: 'Product Upload & Catalog',
    customize: 'Customize Storefront & Social Links',
    reviews: 'Customer Reviews',
    export: 'Full Code Export (.zip)',
  };

  return (
    <div className="flex min-h-screen bg-[#F8F5F1] text-stone-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-stone-200 bg-white lg:flex">
        <div>
          <div className="flex h-16 items-center justify-between border-b border-stone-200 px-6">
            <span className="font-display text-2xl font-semibold text-stone-900">
              {dashboard?.product.brandName ?? 'Ámbar'}
            </span>
            <span className="text-xs font-semibold text-[#E84A00]">Admin</span>
          </div>

          <nav className="space-y-1 p-4" aria-label="Admin sections">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-orange-50 text-[#C83D00] font-semibold'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-stone-200 p-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="flex w-full items-center gap-2.5 rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>View Public App</span>
          </a>
          <button
            type="button"
            onClick={() => setToken('')}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-stone-950/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col justify-between bg-white p-4 shadow-2xl">
            <div>
              <div className="mb-6 flex items-center justify-between border-b border-stone-200 pb-4">
                <span className="font-display text-2xl font-semibold">
                  {dashboard?.product.brandName ?? 'Ámbar'}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-lg p-1 text-stone-500"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      activeTab === item.id
                        ? 'bg-orange-50 text-[#C83D00] font-semibold'
                        : 'text-stone-600'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>
            <div className="space-y-2 border-t border-stone-200 pt-4">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/');
                }}
                className="flex items-center gap-2 rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs font-semibold text-stone-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>View Public App</span>
              </a>
              <button
                type="button"
                onClick={() => setToken('')}
                className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium text-stone-500"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-stone-200 bg-white/90 px-6 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-stone-200 text-stone-600 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-stone-400">Admin Panel</span>
              <span className="text-stone-300">/</span>
              <span className="font-semibold text-stone-900 truncate">
                {tabTitles[activeTab]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleDownloadCodeZip('fresh')}
              disabled={exportingMode !== null}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E84A00] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#C83D00] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>
                {exportingMode === 'fresh' ? 'Zipping...' : 'Download Code (.zip)'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => loadDashboard(token)}
              disabled={loadingDash}
              aria-label="Refresh dashboard"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 transition-colors hover:bg-stone-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingDash ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </header>

        {/* Feedback Toast */}
        {toast && (
          <div className="mx-6 mt-4 lg:mx-8">
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
                toast.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{toast.text}</span>
            </div>
          </div>
        )}

        <main className="flex-1 p-6 lg:p-8">
          {!dashboard ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-2xl border border-stone-200 bg-white"
                />
              ))}
            </div>
          ) : (
            <>
              {/* TAB 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl border border-stone-200 bg-white p-5">
                      <p className="text-xs font-medium text-stone-500">Gross Revenue</p>
                      <p className="mt-2 font-mono-tabular text-3xl font-semibold text-stone-900">
                        {currency}
                        {dashboard.summary.totalRevenue.toLocaleString(undefined, {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 2,
                        })}
                      </p>
                      <p className="mt-1 text-xs text-stone-500">
                        Excluding cancelled orders
                      </p>
                    </div>

                    <div className="rounded-2xl border border-stone-200 bg-white p-5">
                      <p className="text-xs font-medium text-stone-500">Total Orders</p>
                      <p className="mt-2 font-mono-tabular text-3xl font-semibold text-stone-900">
                        {dashboard.summary.totalOrders}
                      </p>
                      <p className="mt-1 text-xs text-orange-700 font-medium">
                        {dashboard.summary.pendingOrders} awaiting fulfillment
                      </p>
                    </div>

                    <div className="rounded-2xl border border-stone-200 bg-white p-5">
                      <p className="text-xs font-medium text-stone-500">Uploaded Catalog</p>
                      <p className="mt-2 font-mono-tabular text-3xl font-semibold text-stone-900">
                        {dashboard.catalogProducts.length + dashboard.product.variants.length}
                      </p>
                      <p className="mt-1 text-xs text-stone-500">
                        {dashboard.catalogProducts.length} additional products
                      </p>
                    </div>

                    <div className="rounded-2xl border border-stone-200 bg-white p-5">
                      <p className="text-xs font-medium text-stone-500">Social Links</p>
                      <p className="mt-2 font-mono-tabular text-3xl font-semibold text-stone-900">
                        {dashboard.product.socialLinks.length}
                      </p>
                      <p className="mt-1 text-xs text-stone-500">
                        {dashboard.product.socialLinks.length === 0
                          ? 'Clean system · no external links'
                          : 'Active in public footer'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
                    <section className="rounded-2xl border border-stone-200 bg-white p-6 xl:col-span-5">
                      <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-base font-semibold text-stone-900">
                          Flagship Stock Levels
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('customize')}
                          className="cursor-pointer text-xs font-semibold text-[#E84A00] hover:underline"
                        >
                          Edit Pricing & Stock
                        </button>
                      </div>
                      <div className="divide-y divide-stone-100">
                        {dashboard.product.variants.map((v) => (
                          <div
                            key={v.id}
                            className="flex items-center justify-between py-3.5 text-sm"
                          >
                            <div>
                              <p className="font-semibold text-stone-900">
                                {v.label} ({v.volume})
                              </p>
                              <p className="font-mono-tabular text-xs text-stone-500">
                                SKU {v.sku} · {currency}
                                {v.price}
                              </p>
                            </div>
                            <span
                              className={`font-mono-tabular text-xs font-semibold ${
                                v.stock <= 10 ? 'text-amber-700' : 'text-emerald-700'
                              }`}
                            >
                              {v.stock} in stock
                            </span>
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="rounded-2xl border border-stone-200 bg-white p-6 xl:col-span-7">
                      <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-base font-semibold text-stone-900">
                          Recent Orders
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('orders')}
                          className="cursor-pointer text-xs font-semibold text-[#E84A00] hover:underline"
                        >
                          Manage All Orders
                        </button>
                      </div>
                      {dashboard.orders.length === 0 ? (
                        <div className="py-10 text-center">
                          <p className="text-sm font-medium text-stone-900">No orders yet</p>
                          <p className="mt-1 text-xs text-stone-500">
                            Fresh storefront active. New customer orders placed on the public app will appear here.
                          </p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead>
                              <tr className="border-b border-stone-200 text-xs font-semibold text-stone-500">
                                <th className="pb-3 pr-4">Order</th>
                                <th className="pb-3 pr-4">Customer</th>
                                <th className="pb-3 pr-4">Status</th>
                                <th className="pb-3 text-right">Total</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-100">
                              {dashboard.orders.slice(0, 6).map((order) => (
                                <tr key={order.id} className="hover:bg-stone-50/70">
                                  <td className="py-3 pr-4 font-mono-tabular text-xs font-semibold text-stone-900">
                                    {order.id}
                                  </td>
                                  <td className="py-3 pr-4">
                                    <div className="font-medium text-stone-900">
                                      {order.customerName}
                                    </div>
                                    <div className="text-xs text-stone-500">{order.city}</div>
                                  </td>
                                  <td className="py-3 pr-4">
                                    <span
                                      className={`inline-block rounded-md border px-2 py-0.5 text-xs font-medium ${
                                        STATUS_STYLES[order.status]
                                      }`}
                                    >
                                      {order.status}
                                    </span>
                                  </td>
                                  <td className="py-3 text-right font-mono-tabular font-semibold text-stone-900">
                                    {currency}
                                    {order.total.toFixed(2)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </section>
                  </div>
                </div>
              )}

              {/* TAB 2: ORDERS */}
              {activeTab === 'orders' && (
                <div className="space-y-6">
                  <div className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Search by ID, name, email, or city..."
                        className="w-full rounded-xl border border-stone-200 bg-[#FAF7F3] py-2 pr-4 pl-10 text-sm outline-none focus:border-[#E84A00]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1 rounded-xl bg-stone-100 p-1">
                      {(['All', ...ORDER_STATUSES] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setStatusFilter(status)}
                          className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            statusFilter === status
                              ? 'bg-white text-stone-900 shadow-xs'
                              : 'text-stone-600 hover:text-stone-900'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                    {filteredOrders.length === 0 ? (
                      <div className="p-12 text-center">
                        <p className="text-sm font-medium text-stone-900">
                          {dashboard.orders.length === 0
                            ? 'No customer orders placed yet'
                            : 'No orders match your current filter'}
                        </p>
                        <p className="mt-1 text-xs text-stone-500">
                          {dashboard.orders.length === 0
                            ? 'Orders submitted from the public shopping bag will appear here automatically.'
                            : 'Adjust your search query or status filter.'}
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="border-b border-stone-200 bg-stone-50/70 text-xs font-semibold text-stone-500">
                              <th className="px-5 py-3.5">Order ID</th>
                              <th className="px-5 py-3.5">Customer & Address</th>
                              <th className="px-5 py-3.5">Items</th>
                              <th className="px-5 py-3.5">Payment</th>
                              <th className="px-5 py-3.5 text-right">Total</th>
                              <th className="px-5 py-3.5">Fulfillment</th>
                              <th className="px-5 py-3.5 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100">
                            {filteredOrders.map((order) => (
                              <tr key={order.id} className="hover:bg-stone-50/60">
                                <td className="px-5 py-4 align-top">
                                  <div className="font-mono-tabular text-xs font-semibold text-stone-900">
                                    {order.id}
                                  </div>
                                  <div className="mt-0.5 font-mono-tabular text-[11px] text-stone-400">
                                    {new Date(order.createdAt).toLocaleDateString()}
                                  </div>
                                </td>
                                <td className="px-5 py-4 align-top">
                                  <div className="font-semibold text-stone-900">
                                    {order.customerName}
                                  </div>
                                  <div className="text-xs text-stone-500">
                                    {order.customerEmail} · {order.customerPhone}
                                  </div>
                                  <div className="mt-0.5 text-xs text-stone-500">
                                    {order.shippingAddress}, {order.city} {order.postalCode}
                                  </div>
                                </td>
                                <td className="px-5 py-4 align-top text-xs text-stone-700">
                                  {order.items.map((item) => (
                                    <div key={item.variantId}>
                                      {item.quantity} × {item.variantLabel} ({item.volume})
                                    </div>
                                  ))}
                                </td>
                                <td className="px-5 py-4 align-top text-xs text-stone-600">
                                  {order.paymentMethod}
                                </td>
                                <td className="px-5 py-4 align-top text-right font-mono-tabular font-semibold text-stone-900">
                                  {currency}
                                  {order.total.toFixed(2)}
                                </td>
                                <td className="px-5 py-4 align-top">
                                  <select
                                    aria-label={`Status for order ${order.id}`}
                                    value={order.status}
                                    onChange={(e) =>
                                      handleOrderStatusChange(
                                        order.id,
                                        e.target.value as OrderStatus
                                      )
                                    }
                                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none ${
                                      STATUS_STYLES[order.status]
                                    }`}
                                  >
                                    {ORDER_STATUSES.map((s) => (
                                      <option key={s} value={s}>
                                        {s}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td className="px-5 py-4 align-top text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteOrder(order.id)}
                                    title="Delete order"
                                    aria-label={`Delete order ${order.id}`}
                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-700"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: PRODUCT UPLOAD & CATALOG */}
              {activeTab === 'catalog' && productDraft && (
                <div className="space-y-8 max-w-5xl">
                  {/* Flagship Hero Product Image Upload */}
                  <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 pb-4">
                      <div>
                        <h2 className="text-base font-semibold text-stone-900">
                          Flagship Hero Bottle Image
                        </h2>
                        <p className="text-xs text-stone-500">
                          Upload your own transparent PNG or studio bottle photo for the main scroll showcase, or keep the default 3D amber bottle.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveProduct()}
                        disabled={savingProduct}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#E84A00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C83D00] disabled:opacity-60"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>{savingProduct ? 'Saving...' : 'Save Image Choice'}</span>
                      </button>
                    </div>

                    <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
                      <div className="flex h-36 w-36 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-stone-200 bg-[#FAF7F3] p-3">
                        {productDraft.heroImageUrl ? (
                          <img
                            src={productDraft.heroImageUrl}
                            alt="Uploaded flagship product"
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="text-center text-xs font-medium text-stone-500">
                            Default 3D Amber Bottle
                          </span>
                        )}
                      </div>

                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-50">
                            <ImagePlus className="h-4 w-4 text-[#E84A00]" />
                            <span>
                              {uploadingHeroImg ? 'Uploading...' : 'Upload Bottle Photo'}
                            </span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={handleHeroImageUpload}
                              className="sr-only"
                            />
                          </label>
                          {productDraft.heroImageUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setProductDraft({ ...productDraft, heroImageUrl: undefined })
                              }
                              className="cursor-pointer rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs font-medium text-stone-600 hover:bg-stone-100"
                            >
                              Revert to Default 3D Bottle
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-stone-500">
                          Supports PNG, JPG, or WebP up to 5 MB. Click Save Image Choice after uploading.
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Upload Additional Storefront Products */}
                  <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5">
                    <div>
                      <h2 className="text-base font-semibold text-stone-900">
                        Upload New Product to Collection
                      </h2>
                      <p className="text-xs text-stone-500">
                        Products added here automatically publish to the Collection grid on your public storefront.
                      </p>
                    </div>

                    <form onSubmit={handleCreateCatalogProduct} className="space-y-4">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-stone-700">
                            Product Name
                          </label>
                          <input
                            type="text"
                            required
                            value={catName}
                            onChange={(e) => setCatName(e.target.value)}
                            placeholder="Blood Orange Mist"
                            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#E84A00]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-stone-700">
                            Subtitle / Active Ingredient
                          </label>
                          <input
                            type="text"
                            value={catSubtitle}
                            onChange={(e) => setCatSubtitle(e.target.value)}
                            placeholder="Niacinamide + Citrus Dew"
                            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#E84A00]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-stone-700">
                            Volume / Size
                          </label>
                          <input
                            type="text"
                            value={catVolume}
                            onChange={(e) => setCatVolume(e.target.value)}
                            placeholder="50 ml"
                            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#E84A00]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-stone-700">
                            Price ({currency})
                          </label>
                          <input
                            type="number"
                            min={1}
                            required
                            value={catPrice}
                            onChange={(e) => setCatPrice(e.target.value)}
                            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 font-mono-tabular text-sm outline-none focus:border-[#E84A00]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-stone-700">
                            Stock Units
                          </label>
                          <input
                            type="number"
                            min={0}
                            required
                            value={catStock}
                            onChange={(e) => setCatStock(e.target.value)}
                            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 font-mono-tabular text-sm outline-none focus:border-[#E84A00]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-stone-700">
                            SKU Code (Optional)
                          </label>
                          <input
                            type="text"
                            value={catSku}
                            onChange={(e) => setCatSku(e.target.value)}
                            placeholder="AMB-MST-50"
                            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 font-mono-tabular text-sm outline-none focus:border-[#E84A00]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-stone-700">
                          Description
                        </label>
                        <textarea
                          rows={2}
                          value={catDesc}
                          onChange={(e) => setCatDesc(e.target.value)}
                          placeholder="Brief product benefits and texture description..."
                          className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#E84A00]"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-stone-100 pt-4">
                        <div className="flex items-center gap-3">
                          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50">
                            <ImagePlus className="h-4 w-4 text-[#E84A00]" />
                            <span>
                              {uploadingCatImg
                                ? 'Uploading...'
                                : catImgUrl
                                ? 'Change Product Photo'
                                : 'Upload Product Photo'}
                            </span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={handleCatalogImageUpload}
                              className="sr-only"
                            />
                          </label>
                          {catImgUrl && (
                            <img
                              src={catImgUrl}
                              alt="Uploaded preview"
                              className="h-10 w-10 rounded-lg border border-stone-200 object-contain bg-stone-50 p-1"
                            />
                          )}
                        </div>

                        <button
                          type="submit"
                          disabled={creatingCatalog || uploadingCatImg}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#E84A00] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#C83D00] disabled:opacity-60"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{creatingCatalog ? 'Publishing...' : 'Publish Product'}</span>
                        </button>
                      </div>
                    </form>
                  </section>

                  {/* Uploaded Catalog List */}
                  <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
                    <h2 className="text-base font-semibold text-stone-900">
                      Uploaded Collection Products ({dashboard.catalogProducts.length})
                    </h2>
                    {dashboard.catalogProducts.length === 0 ? (
                      <p className="py-6 text-center text-xs text-stone-500">
                        No additional products uploaded yet. The public storefront currently highlights your flagship serum only.
                      </p>
                    ) : (
                      <div className="divide-y divide-stone-100">
                        {dashboard.catalogProducts.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                          >
                            <div className="flex items-center gap-4">
                              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-[#FAF7F3] p-1">
                                {item.imageUrl ? (
                                  <img
                                    src={item.imageUrl}
                                    alt={item.name}
                                    className="h-full w-full object-contain"
                                  />
                                ) : (
                                  <Package className="h-5 w-5 text-stone-400" />
                                )}
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-stone-900">
                                  {item.name}
                                </p>
                                <p className="font-mono-tabular text-xs text-stone-500">
                                  {currency}
                                  {item.price} · {item.volume} · {item.stock} in stock · SKU{' '}
                                  {item.sku}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleToggleCatalogVisibility(item)}
                                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                                  item.visible
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                    : 'border-stone-200 bg-stone-100 text-stone-600'
                                }`}
                              >
                                {item.visible ? (
                                  <>
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>Published</span>
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="h-3.5 w-3.5" />
                                    <span>Hidden</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCatalogProduct(item.id)}
                                aria-label={`Delete ${item.name}`}
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* TAB 4: CUSTOMIZE STOREFRONT & SOCIAL LINKS */}
              {activeTab === 'customize' && productDraft && (
                <form onSubmit={handleSaveProduct} className="space-y-8 max-w-5xl">
                  <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 pb-4">
                      <div>
                        <h2 className="text-base font-semibold text-stone-900">
                          Storefront Identity & Visual Theme
                        </h2>
                        <p className="text-xs text-stone-500">
                          Customize every headline, color palette, and shipping rule.
                        </p>
                      </div>
                      <button
                        type="submit"
                        disabled={savingProduct}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#E84A00] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#C83D00] disabled:opacity-60"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>{savingProduct ? 'Saving...' : 'Save All Changes'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                          Brand Name
                        </label>
                        <input
                          type="text"
                          required
                          value={productDraft.brandName}
                          onChange={(e) =>
                            setProductDraft({ ...productDraft, brandName: e.target.value })
                          }
                          className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#E84A00]"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                          Product Title
                        </label>
                        <input
                          type="text"
                          required
                          value={productDraft.productName}
                          onChange={(e) =>
                            setProductDraft({ ...productDraft, productName: e.target.value })
                          }
                          className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#E84A00]"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                          Hero Tagline
                        </label>
                        <input
                          type="text"
                          required
                          value={productDraft.productTagline}
                          onChange={(e) =>
                            setProductDraft({
                              ...productDraft,
                              productTagline: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#E84A00]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                          Hero Headline
                        </label>
                        <input
                          type="text"
                          required
                          value={productDraft.heroHeadline}
                          onChange={(e) =>
                            setProductDraft({ ...productDraft, heroHeadline: e.target.value })
                          }
                          className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#E84A00]"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                          Color Theme
                        </label>
                        <select
                          value={productDraft.themeAccent}
                          onChange={(e) =>
                            setProductDraft({
                              ...productDraft,
                              themeAccent: e.target.value as ThemeAccent,
                            })
                          }
                          className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#E84A00]"
                        >
                          <option value="blood-orange">Blood Orange (Original Signature)</option>
                          <option value="tangerine-gold">Tangerine Gold</option>
                          <option value="crimson-amber">Deep Crimson Amber</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                        Hero Subcopy
                      </label>
                      <textarea
                        rows={2}
                        value={productDraft.heroSubcopy}
                        onChange={(e) =>
                          setProductDraft({ ...productDraft, heroSubcopy: e.target.value })
                        }
                        className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#E84A00]"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 border-t border-stone-100 pt-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                          Currency Symbol
                        </label>
                        <input
                          type="text"
                          maxLength={4}
                          value={productDraft.currency}
                          onChange={(e) =>
                            setProductDraft({ ...productDraft, currency: e.target.value })
                          }
                          className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 font-mono-tabular text-sm outline-none focus:border-[#E84A00]"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                          Free Shipping Threshold
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={productDraft.freeShippingThreshold}
                          onChange={(e) =>
                            setProductDraft({
                              ...productDraft,
                              freeShippingThreshold: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 font-mono-tabular text-sm outline-none focus:border-[#E84A00]"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                          Standard Shipping Fee
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={productDraft.shippingFee}
                          onChange={(e) =>
                            setProductDraft({
                              ...productDraft,
                              shippingFee: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 font-mono-tabular text-sm outline-none focus:border-[#E84A00]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-stone-700 shrink-0">
                        <input
                          type="checkbox"
                          checked={productDraft.announcementVisible}
                          onChange={(e) =>
                            setProductDraft({
                              ...productDraft,
                              announcementVisible: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-[#E84A00]"
                        />
                        <span>Show Top Banner</span>
                      </label>
                      <input
                        type="text"
                        value={productDraft.announcementText}
                        onChange={(e) =>
                          setProductDraft({
                            ...productDraft,
                            announcementText: e.target.value,
                          })
                        }
                        placeholder="Optional announcement text..."
                        className="flex-1 rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none focus:border-[#E84A00]"
                      />
                    </div>
                  </section>

                  {/* Social Links Manager */}
                  <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
                    <div className="flex items-center gap-2.5">
                      <Link2 className="h-4 w-4 text-[#E84A00]" />
                      <div>
                        <h2 className="text-base font-semibold text-stone-900">
                          Social & External Links
                        </h2>
                        <p className="text-xs text-stone-500">
                          Fresh system starts with zero links. Add social links here if you want them shown in the public storefront footer, then click Save All Changes.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                      <input
                        type="text"
                        value={newSocialLabel}
                        onChange={(e) => setNewSocialLabel(e.target.value)}
                        placeholder="Label (e.g. Instagram, WhatsApp)"
                        className="rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm sm:col-span-4 outline-none focus:border-[#E84A00]"
                      />
                      <input
                        type="url"
                        value={newSocialUrl}
                        onChange={(e) => setNewSocialUrl(e.target.value)}
                        placeholder="https://instagram.com/yourbrand"
                        className="rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm sm:col-span-6 outline-none focus:border-[#E84A00]"
                      />
                      <button
                        type="button"
                        onClick={handleAddSocialLink}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-[#FAF7F3] px-4 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-100 sm:col-span-2"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add</span>
                      </button>
                    </div>

                    {productDraft.socialLinks.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-stone-200 py-5 text-center text-xs text-stone-500">
                        No social links added. Public storefront footer has zero external links.
                      </p>
                    ) : (
                      <div className="divide-y divide-stone-100 border-t border-stone-100">
                        {productDraft.socialLinks.map((link) => (
                          <div
                            key={link.id}
                            className="flex items-center justify-between gap-4 py-3 text-sm"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-stone-900">
                                {link.label}
                              </span>
                              <span className="ml-3 truncate text-xs text-stone-500">
                                {link.url}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveSocialLink(link.id)}
                              aria-label={`Remove ${link.label}`}
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Bottle Variants & Stock */}
                  <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
                    <h2 className="text-base font-semibold text-stone-900">
                      Flagship Bottle Sizes, Pricing & Inventory
                    </h2>
                    <div className="space-y-3">
                      {productDraft.variants.map((variant, idx) => (
                        <div
                          key={variant.id}
                          className="grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-[#FAF7F3] p-4 sm:grid-cols-5"
                        >
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-stone-500">
                              Option Name
                            </label>
                            <input
                              type="text"
                              value={variant.label}
                              onChange={(e) => {
                                const next = [...productDraft.variants];
                                next[idx] = { ...variant, label: e.target.value };
                                setProductDraft({ ...productDraft, variants: next });
                              }}
                              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#E84A00]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-stone-500">
                              Volume
                            </label>
                            <input
                              type="text"
                              value={variant.volume}
                              onChange={(e) => {
                                const next = [...productDraft.variants];
                                next[idx] = { ...variant, volume: e.target.value };
                                setProductDraft({ ...productDraft, variants: next });
                              }}
                              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#E84A00]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-stone-500">
                              Price ({productDraft.currency})
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={variant.price}
                              onChange={(e) => {
                                const next = [...productDraft.variants];
                                next[idx] = {
                                  ...variant,
                                  price: Math.max(1, Number(e.target.value) || 1),
                                };
                                setProductDraft({ ...productDraft, variants: next });
                              }}
                              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono-tabular text-xs font-semibold outline-none focus:border-[#E84A00]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-stone-500">
                              Stock Units
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={variant.stock}
                              onChange={(e) => {
                                const next = [...productDraft.variants];
                                next[idx] = {
                                  ...variant,
                                  stock: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                                };
                                setProductDraft({ ...productDraft, variants: next });
                              }}
                              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono-tabular text-xs font-semibold outline-none focus:border-[#E84A00]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-stone-500">
                              SKU
                            </label>
                            <input
                              type="text"
                              value={variant.sku}
                              onChange={(e) => {
                                const next = [...productDraft.variants];
                                next[idx] = { ...variant, sku: e.target.value };
                                setProductDraft({ ...productDraft, variants: next });
                              }}
                              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono-tabular text-xs outline-none focus:border-[#E84A00]"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </form>
              )}

              {/* TAB 5: REVIEWS */}
              {activeTab === 'reviews' && (
                <div className="space-y-6 max-w-5xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-semibold text-stone-900">
                        Published & Hidden Reviews
                      </h2>
                      <p className="text-xs text-stone-500">
                        Curate customer feedback displayed on the public storefront.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNewReview((s) => !s)}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#E84A00] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#C83D00]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Customer Review</span>
                    </button>
                  </div>

                  {showNewReview && (
                    <form
                      onSubmit={handleCreateReview}
                      className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4"
                    >
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <input
                          type="text"
                          required
                          value={newRevAuthor}
                          onChange={(e) => setNewRevAuthor(e.target.value)}
                          placeholder="Customer Name"
                          className="rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#E84A00]"
                        />
                        <input
                          type="text"
                          value={newRevLocation}
                          onChange={(e) => setNewRevLocation(e.target.value)}
                          placeholder="City, Country"
                          className="rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#E84A00]"
                        />
                        <input
                          type="text"
                          value={newRevSkinType}
                          onChange={(e) => setNewRevSkinType(e.target.value)}
                          placeholder="Skin Type (e.g. Dry · Dark Spots)"
                          className="rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#E84A00]"
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                        <input
                          type="text"
                          required
                          value={newRevHeadline}
                          onChange={(e) => setNewRevHeadline(e.target.value)}
                          placeholder="Review Headline"
                          className="rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm sm:col-span-3 outline-none focus:border-[#E84A00]"
                        />
                        <select
                          value={newRevRating}
                          onChange={(e) => setNewRevRating(Number(e.target.value))}
                          className="rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#E84A00]"
                        >
                          <option value={5}>5 Stars</option>
                          <option value={4}>4 Stars</option>
                          <option value={3}>3 Stars</option>
                        </select>
                      </div>
                      <textarea
                        required
                        rows={3}
                        value={newRevBody}
                        onChange={(e) => setNewRevBody(e.target.value)}
                        placeholder="Customer experience and visible results..."
                        className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#E84A00]"
                      />
                      <div className="flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => setShowNewReview(false)}
                          className="cursor-pointer rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="cursor-pointer rounded-xl bg-[#E84A00] px-5 py-2 text-xs font-semibold text-white"
                        >
                          Publish Review
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-3">
                    {dashboard.reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 sm:flex-row sm:items-start"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-0.5 text-orange-600">
                              {Array.from({ length: rev.rating }).map((_, i) => (
                                <Star key={i} className="h-3.5 w-3.5 fill-current" />
                              ))}
                            </div>
                            <span className="text-xs font-semibold text-stone-900">
                              {rev.author}
                            </span>
                            <span className="text-xs text-stone-400">
                              · {rev.location} · {rev.skinType}
                            </span>
                          </div>
                          <h3 className="text-sm font-semibold text-stone-900">
                            {rev.headline}
                          </h3>
                          <p className="text-xs leading-relaxed text-stone-600">{rev.body}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleReviewVisibility(rev.id, !rev.visible)
                            }
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                              rev.visible
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : 'border-stone-200 bg-stone-100 text-stone-600'
                            }`}
                          >
                            {rev.visible ? (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                <span>Visible</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3.5 w-3.5" />
                                <span>Hidden</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev.id)}
                            aria-label="Delete review"
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 6: DOWNLOAD FULL CODE ZIP */}
              {activeTab === 'export' && (
                <div className="max-w-3xl space-y-6">
                  <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5">
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[#E84A00]">
                        <FileArchive className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-semibold text-stone-900">
                          Export Complete Source Code (.zip)
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-stone-600">
                          Download the entire project codebase ready for your own server or hosting. Public app routes contain zero download buttons and zero admin links; your admin panel stays isolated at /admin.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
                      <div className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-[#FAF7F3] p-5">
                        <div className="space-y-2">
                          <h3 className="text-sm font-semibold text-stone-900">
                            Fresh Clean System (.zip)
                          </h3>
                          <p className="text-xs leading-relaxed text-stone-600">
                            Zero social links, zero sample orders, unclaimed admin passcode, and clean default storefront code.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadCodeZip('fresh')}
                          disabled={exportingMode !== null}
                          className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E84A00] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#C83D00] disabled:opacity-60"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>
                            {exportingMode === 'fresh'
                              ? 'Generating Zip...'
                              : 'Download Fresh Code (.zip)'}
                          </span>
                        </button>
                      </div>

                      <div className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5">
                        <div className="space-y-2">
                          <h3 className="text-sm font-semibold text-stone-900">
                            Customized Storefront (.zip)
                          </h3>
                          <p className="text-xs leading-relaxed text-stone-600">
                            Includes your uploaded products, photos, custom copy, and social links (with customer orders and admin credentials stripped).
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadCodeZip('with-data')}
                          disabled={exportingMode !== null}
                          className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-stone-800 transition-colors hover:bg-stone-50 disabled:opacity-60"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>
                            {exportingMode === 'with-data'
                              ? 'Generating Zip...'
                              : 'Download With My Products (.zip)'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
