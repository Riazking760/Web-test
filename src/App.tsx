import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { StorefrontPage } from './components/StorefrontPage';
import { DEFAULT_PUBLIC_STOREFRONT } from './data/defaultStorefront';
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
