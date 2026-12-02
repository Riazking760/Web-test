import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { StorefrontPage } from './components/StorefrontPage';
import type { StorefrontPublicData } from './types/store';

const AdminPage = lazy(() =>
  import('./components/AdminPage').then((mod) => ({ default: mod.AdminPage }))
);

function normalizePath(pathname: string): '/' | '/admin' {
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return '/admin';
  }
  return '/';
}

export default function App() {
  const [route, setRoute] = useState<'/' | '/admin'>(() =>
    normalizePath(window.location.pathname)
  );
  const [storefront, setStorefront] = useState<StorefrontPublicData | null>(null);
  const [loadError, setLoadError] = useState('');

  const fetchStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (!res.ok) throw new Error('Storefront unavailable');
      const data = (await res.json()) as StorefrontPublicData;
      setStorefront(data);
      setLoadError('');
    } catch {
      setLoadError('Unable to load storefront catalog. Please refresh.');
    }
  }, []);

  useEffect(() => {
    fetchStorefront();
  }, [fetchStorefront]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    const target = normalizePath(path);
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target);
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (route === '/admin') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#F8F5F1] text-stone-700">
            <span className="text-xs font-medium tracking-widest uppercase">
              Loading Control Panel
            </span>
          </div>
        }
      >
        <AdminPage
          onNavigate={navigate}
          onStorefrontUpdated={() => {
            fetchStorefront();
          }}
        />
      </Suspense>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E84A00] p-6 text-white">
        <div className="max-w-md rounded-2xl border border-white/25 bg-black/20 p-8 text-center backdrop-blur-md">
          <p className="font-display text-2xl font-semibold">Ámbar Botanical</p>
          <p className="mt-2 text-sm text-orange-50">{loadError}</p>
          <button
            type="button"
            onClick={fetchStorefront}
            className="mt-5 cursor-pointer rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-[#C83D00]"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!storefront) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-[#FF6A00] via-[#E84A00] to-[#9E2200] text-white">
        <div className="text-center">
          <div className="font-display text-4xl font-semibold tracking-tight">Ámbar</div>
          <p className="mt-2 text-xs uppercase tracking-[0.25em] text-orange-100/80">
            Loading Botanical Atelier
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <StorefrontPage
        product={storefront.product}
        catalogProducts={storefront.catalogProducts}
        reviews={storefront.reviews}
        onRefreshStorefront={fetchStorefront}
      />
    </>
  );
}
