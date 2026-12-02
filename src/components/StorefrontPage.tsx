import React, { useMemo, useState } from 'react';
import { Check, Minus, Plus, ShoppingBag, Star, X } from 'lucide-react';
import type { CatalogProduct, Order, ProductConfig, Review } from '../types/store';
import { AmberBottleVisual } from './AmberBottleVisual';
import { CartDrawer, type CartItem } from './CartDrawer';
import { OrderTrackerModal } from './OrderTrackerModal';
import { ScrollCinemaStage } from './ScrollCinemaStage';
import { SkinTransformationStage } from './SkinTransformationStage';

interface StorefrontPageProps {
  product: ProductConfig;
  catalogProducts: CatalogProduct[];
  reviews: Review[];
  onRefreshStorefront: () => void;
}

const ACCENT_BUTTONS = {
  'blood-orange': {
    ctaBg: 'bg-[#E84A00] hover:bg-[#CC3E00]',
    accentText: 'text-[#E84A00]',
  },
  'tangerine-gold': {
    ctaBg: 'bg-[#EA5B00] hover:bg-[#C94B00]',
    accentText: 'text-[#EA5B00]',
  },
  'crimson-amber': {
    ctaBg: 'bg-[#C82800] hover:bg-[#A61E00]',
    accentText: 'text-[#C82800]',
  },
};

export const StorefrontPage: React.FC<StorefrontPageProps> = ({
  product,
  catalogProducts,
  reviews,
  onRefreshStorefront,
}) => {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    product.variants[0]?.id ?? ''
  );
  const [purchaseQty, setPurchaseQty] = useState(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [cinemaProgress, setCinemaProgress] = useState(0);

  const activeVariant = useMemo(() => {
    return (
      product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0]
    );
  }, [product.variants, selectedVariantId]);

  const palette = ACCENT_BUTTONS[product.themeAccent] ?? ACCENT_BUTTONS['blood-orange'];
  const totalBagCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const isLightHeader = cinemaProgress >= 0.56;

  const handleAddToBag = (itemId?: string, qty = 1) => {
    const targetId = itemId ?? activeVariant?.id;
    if (!targetId) return;

    const variant = product.variants.find((v) => v.id === targetId);
    const catItem = catalogProducts.find((p) => p.id === targetId);
    const maxStock = variant ? variant.stock : catItem ? catItem.stock : 0;
    if (maxStock <= 0) return;

    setCart((prev) => {
      const existing = prev.find((i) => i.variantId === targetId);
      if (existing) {
        const nextQty = Math.min(maxStock, existing.quantity + qty);
        return prev.map((i) =>
          i.variantId === targetId ? { ...i, quantity: nextQty } : i
        );
      }
      return [...prev, { variantId: targetId, quantity: Math.min(maxStock, qty) }];
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
    setBagOpen(true);
  };

  const handleUpdateQty = (variantId: string, delta: number) => {
    const variant = product.variants.find((v) => v.id === variantId);
    const catItem = catalogProducts.find((p) => p.id === variantId);
    const maxStock = variant?.stock ?? catItem?.stock ?? 10;
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.variantId !== variantId) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          return { ...item, quantity: Math.min(maxStock, next) };
        })
        .filter((x): x is CartItem => x !== null)
    );
  };

  const handleRemoveItem = (variantId: string) => {
    setCart((prev) => prev.filter((item) => item.variantId !== variantId));
  };

  const handleOrderCreated = (_order: Order) => {
    setCart([]);
    onRefreshStorefront();
  };

  return (
    <div className="min-h-screen bg-[#F6F4F0] text-stone-900">
      {/* Floating Transparent 3-Zone Top Bar */}
      <header className="fixed inset-x-0 top-0 z-40">
        {product.announcementVisible && !bannerDismissed && product.announcementText && (
          <div className="relative flex h-8 items-center justify-center bg-black/25 px-10 text-center text-[11px] font-medium text-white backdrop-blur-md">
            <span className="truncate">{product.announcementText}</span>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement"
              className="absolute right-3 flex h-5 w-5 cursor-pointer items-center justify-center rounded text-white/75 hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6 lg:px-10">
          {/* Zone 1: Brand wordmark */}
          <a
            href="#hero"
            className={`font-display text-2xl font-semibold tracking-tight transition-colors whitespace-nowrap shrink-0 ${
              isLightHeader ? 'text-stone-900' : 'text-white'
            }`}
          >
            {product.brandName}
          </a>

          {/* Zone 2: Floating frosted glass navigation dock */}
          <nav
            aria-label="Primary navigation"
            className={`hidden items-center gap-6 rounded-full border px-6 py-2 text-xs font-medium backdrop-blur-xl transition-colors md:flex ${
              isLightHeader
                ? 'border-stone-200/90 bg-white/80 text-stone-700 shadow-sm'
                : 'border-white/25 bg-white/15 text-white/95'
            }`}
          >
            <a
              href="#hero"
              className="transition-opacity hover:opacity-75 whitespace-nowrap shrink-0"
            >
              Serum
            </a>
            <a
              href="#shop"
              className="transition-opacity hover:opacity-75 whitespace-nowrap shrink-0"
            >
              Shop
            </a>
            {catalogProducts.length > 0 && (
              <a
                href="#collection"
                className="transition-opacity hover:opacity-75 whitespace-nowrap shrink-0"
              >
                Collection
              </a>
            )}
            <a
              href="#results"
              className="transition-opacity hover:opacity-75 whitespace-nowrap shrink-0"
            >
              Clinical Lab
            </a>
            <a
              href="#reviews"
              className="transition-opacity hover:opacity-75 whitespace-nowrap shrink-0"
            >
              Reviews
            </a>
          </nav>

          {/* Zone 3: Primary action */}
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 ${
              isLightHeader
                ? 'bg-[#E84A00] text-white hover:bg-[#CC3E00]'
                : 'bg-white text-[#C83800] hover:bg-orange-50'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Bag ({totalBagCount})</span>
          </button>
        </div>
      </header>

      {/* STICKY 100VH SCROLL-SCRUBBED CINEMA STAGE */}
      <ScrollCinemaStage
        product={product}
        activePrice={activeVariant?.price ?? 68}
        activeVolume={activeVariant?.volume ?? '30 ml'}
        onOrderClick={() => handleAddToBag(activeVariant?.id, 1)}
        onChapterProgress={setCinemaProgress}
      />

      {/* STUDIO PRODUCT CARD & PURCHASE MODULE */}
      <section id="shop" className="bg-[#F6F4F0] pb-24 pt-12 lg:pb-28 lg:pt-16">
        <div className="mx-auto max-w-6xl px-6 lg:px-10">
          <div className="grid grid-cols-1 items-stretch overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-[0_24px_70px_rgba(32,20,12,0.06)] lg:grid-cols-12">
            {/* Left: Studio Product Presentation */}
            <div className="flex flex-col justify-between bg-[#F9F8F6] p-8 lg:col-span-6 lg:p-12">
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span className="font-mono-tabular">SKU: {activeVariant?.sku}</span>
                <span className="font-medium text-stone-700">
                  {activeVariant && activeVariant.stock > 0
                    ? `In stock · ${activeVariant.stock} units`
                    : 'Sold out'}
                </span>
              </div>

              <div className="my-6 flex flex-1 items-center justify-center">
                <div className="w-[200px] sm:w-[235px]">
                  {product.heroImageUrl ? (
                    <img
                      src={product.heroImageUrl}
                      alt={product.productName}
                      referrerPolicy="no-referrer"
                      className="mx-auto max-h-[340px] w-auto object-contain drop-shadow-[0_22px_32px_rgba(58,22,4,0.16)]"
                    />
                  ) : (
                    <AmberBottleVisual
                      mode="studio"
                      brandName={product.brandName}
                      volumeLabel={activeVariant?.volume ?? '30 ml'}
                    />
                  )}
                </div>
              </div>

              <div className="mx-auto h-2.5 w-3/4 rounded-full bg-gradient-to-b from-stone-200/75 to-transparent" />
            </div>

            {/* Right: Spec Table & Purchase Module */}
            <div className="flex flex-col justify-between space-y-7 p-8 lg:col-span-6 lg:p-12">
              <div className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-orange-700">
                  {product.brandName} Botanical
                </p>
                <div className="flex flex-wrap items-baseline justify-between gap-4">
                  <h2 className="font-display text-4xl font-semibold tracking-tight text-stone-900 sm:text-5xl">
                    {product.productName}
                  </h2>
                  <span className="font-mono-tabular text-3xl font-semibold text-stone-900">
                    {product.currency}
                    {activeVariant?.price.toFixed(0)}
                  </span>
                </div>
                <p className="text-xs text-stone-500">
                  {activeVariant?.label} · {activeVariant?.volume}
                  {activeVariant?.note ? ` · ${activeVariant.note}` : ''}
                </p>
              </div>

              <dl className="divide-y divide-stone-200 border-y border-stone-200">
                {product.specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-12 sm:gap-4"
                  >
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 sm:col-span-4">
                      {spec.label}
                    </dt>
                    <dd className="text-xs font-medium leading-relaxed text-stone-800 sm:col-span-8">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="space-y-2.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  Bottle Size
                </span>
                <div className="grid grid-cols-3 gap-2.5">
                  {product.variants.map((variant) => {
                    const selected = variant.id === activeVariant?.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(variant.id);
                          setPurchaseQty(1);
                        }}
                        className={`cursor-pointer rounded-xl border p-3 text-left transition-all ${
                          selected
                            ? 'border-[#E84A00] bg-orange-50/70 ring-1 ring-[#E84A00]'
                            : 'border-stone-200 bg-white hover:border-stone-300'
                        }`}
                      >
                        <div className="text-xs font-semibold text-stone-900">
                          {variant.volume}
                        </div>
                        <div className="mt-0.5 font-mono-tabular text-xs text-stone-600">
                          {product.currency}
                          {variant.price}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center rounded-full border border-stone-300 bg-white">
                  <button
                    type="button"
                    onClick={() => setPurchaseQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-11 w-10 cursor-pointer items-center justify-center text-stone-600 hover:text-stone-900"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center font-mono-tabular text-sm font-semibold">
                    {purchaseQty}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPurchaseQty((q) =>
                        Math.min(activeVariant?.stock ?? 10, q + 1)
                      )
                    }
                    aria-label="Increase quantity"
                    className="flex h-11 w-10 cursor-pointer items-center justify-center text-stone-600 hover:text-stone-900"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!activeVariant || activeVariant.stock <= 0}
                  onClick={() => handleAddToBag(activeVariant?.id, purchaseQty)}
                  className={`flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-xs font-semibold text-white shadow-md transition-colors disabled:cursor-not-allowed disabled:bg-stone-300 ${palette.ctaBg}`}
                >
                  {addedFeedback ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Added to Bag</span>
                    </>
                  ) : activeVariant && activeVariant.stock > 0 ? (
                    <span>
                      Order Now · {product.currency}
                      {(activeVariant.price * purchaseQty).toFixed(0)}
                    </span>
                  ) : (
                    <span>Out of Stock</span>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* 3-Column Clinical Pillars Strip */}
          <div className="mt-14 grid grid-cols-1 gap-8 border-t border-stone-200/80 pt-10 md:grid-cols-3">
            {product.clinicalPillars.map((pillar) => (
              <div key={pillar.title} className="space-y-1.5">
                <h3 className="text-base font-semibold text-stone-900">{pillar.title}</h3>
                <p className={`text-xs font-semibold ${palette.accentText}`}>
                  {pillar.metric}
                </p>
                <p className="text-xs leading-relaxed text-stone-600">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* UPLOADED COLLECTION GRID (shown only when admin adds additional products) */}
      {catalogProducts.length > 0 && (
        <section
          id="collection"
          className="border-t border-stone-200 bg-white py-20 lg:py-24"
        >
          <div className="mx-auto max-w-6xl px-6 lg:px-10">
            <div className="mb-10 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-orange-700">
                Botanical Lineup
              </p>
              <h2 className="font-display text-3xl font-semibold text-stone-900 sm:text-4xl">
                Complete Ritual Collection
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
              {catalogProducts.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200 bg-[#FAF8F5] transition-transform hover:-translate-y-0.5"
                >
                  <div className="flex aspect-[4/3] items-center justify-center bg-[#F3EFE9] p-6">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <AmberBottleVisual
                        mode="studio"
                        brandName={product.brandName}
                        volumeLabel={item.volume}
                        className="h-44 w-28"
                      />
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between space-y-4 p-6">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-stone-500">
                        <span>{item.volume}</span>
                        <span>
                          {item.stock > 0 ? `${item.stock} in stock` : 'Sold out'}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-stone-900">
                        {item.name}
                      </h3>
                      {item.subtitle && (
                        <p className="text-xs font-medium text-orange-700">
                          {item.subtitle}
                        </p>
                      )}
                      {item.description && (
                        <p className="text-xs leading-relaxed text-stone-600">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-stone-200/80 pt-4">
                      <span className="font-mono-tabular text-base font-semibold text-stone-900">
                        {product.currency}
                        {item.price.toFixed(0)}
                      </span>
                      <button
                        type="button"
                        disabled={item.stock <= 0}
                        onClick={() => handleAddToBag(item.id, 1)}
                        className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold text-white transition-colors disabled:bg-stone-300 ${palette.ctaBg}`}
                      >
                        {item.stock > 0 ? 'Add to Bag' : 'Sold Out'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* INTERACTIVE BEFORE/AFTER COMPARISON LAB */}
      <section id="results" className="border-t border-stone-200 bg-[#FBF7F2] py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-6 lg:px-10">
          <SkinTransformationStage
            applyHeadline={product.storyApplyHeadline}
            resultHeadline={product.storyResultHeadline}
            resultCopy={product.storyResultCopy}
          />
        </div>
      </section>

      {/* VERIFIED CUSTOMER REVIEWS */}
      <section id="reviews" className="border-t border-stone-200 bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-6 lg:px-10">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-orange-700">
                Verified Rituals
              </p>
              <h2 className="font-display text-3xl font-semibold text-stone-900 sm:text-4xl">
                Real results across skin tones
              </h2>
            </div>
            <p className="text-xs text-stone-500">
              {reviews.length} published dermatologist & customer evaluations
            </p>
          </div>

          {reviews.length === 0 ? (
            <p className="rounded-2xl border border-stone-200 bg-stone-50 p-8 text-center text-sm text-stone-500">
              Customer reviews are currently being curated.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
              {reviews.slice(0, 6).map((rev) => (
                <article
                  key={rev.id}
                  className="flex flex-col justify-between space-y-5 border-t border-stone-200 pt-6"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-1 text-orange-600">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </div>
                    <h3 className="text-base font-semibold leading-snug text-stone-900">
                      {rev.headline}
                    </h3>
                    <p className="text-sm leading-relaxed text-stone-600">{rev.body}</p>
                  </div>
                  <div className="text-xs text-stone-500">
                    <span className="font-semibold text-stone-800">{rev.author}</span>
                    <span> · {rev.location}</span>
                    <div>{rev.skinType}</div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Clean Public Storefront Footer (NO admin link, NO download button; only admin-added social links) */}
      <footer className="border-t border-stone-200 bg-[#F6F4F0] py-10 text-sm text-stone-600">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-6 sm:flex-row sm:items-center lg:px-10">
          <div className="flex items-center gap-3">
            <span className="font-display text-xl font-semibold text-stone-900">
              {product.brandName}
            </span>
            <span className="text-xs text-stone-500">
              · Botanical Vitamin C Formulation · © {new Date().getFullYear()}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium">
            {product.socialLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-stone-700 underline-offset-4 hover:text-orange-700 hover:underline"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => setTrackerOpen(true)}
              className="cursor-pointer text-stone-700 underline-offset-4 hover:text-orange-700 hover:underline"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="cursor-pointer text-stone-700 underline-offset-4 hover:text-orange-700 hover:underline"
            >
              Shopping Bag ({totalBagCount})
            </button>
          </div>
        </div>
      </footer>

      {/* Shopping Bag & Checkout Drawer */}
      <CartDrawer
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        product={product}
        catalogProducts={catalogProducts}
        cart={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onOrderCreated={handleOrderCreated}
      />

      {/* Order Lookup Modal */}
      <OrderTrackerModal
        open={trackerOpen}
        currency={product.currency}
        onClose={() => setTrackerOpen(false)}
      />
    </div>
  );
};
