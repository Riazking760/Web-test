import React, { useState } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CatalogProduct, Order, PaymentMethod, ProductConfig } from '../types/store';

export interface CartItem {
  variantId: string;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  product: ProductConfig;
  catalogProducts: CatalogProduct[];
  cart: CartItem[];
  onUpdateQty: (variantId: string, delta: number) => void;
  onRemoveItem: (variantId: string) => void;
  onOrderCreated: (order: Order) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  product,
  catalogProducts,
  cart,
  onUpdateQty,
  onRemoveItem,
  onOrderCreated,
}) => {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Card');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (!open) return null;

  const resolvedItems = cart
    .map((item) => {
      const variant = product.variants.find((v) => v.id === item.variantId);
      if (variant) {
        return {
          ...item,
          displayTitle: product.productName,
          displaySubtitle: `${variant.label} · ${variant.volume}`,
          price: variant.price,
          stock: variant.stock,
        };
      }
      const cat = catalogProducts.find((p) => p.id === item.variantId);
      if (cat) {
        return {
          ...item,
          displayTitle: cat.name,
          displaySubtitle: cat.volume,
          price: cat.price,
          stock: cat.stock,
        };
      }
      return null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = resolvedItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const shipping =
    resolvedItems.length === 0
      ? 0
      : subtotal >= product.freeShippingThreshold
      ? 0
      : product.shippingFee;
  const total = subtotal + shipping;
  const amountToFreeShipping = Math.max(0, product.freeShippingThreshold - subtotal);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          city,
          postalCode,
          paymentMethod,
          notes,
          items: resolvedItems.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not complete order. Please check your details.');
        return;
      }
      setConfirmedOrder(data.order);
      setStep('confirmed');
      onOrderCreated(data.order);
    } catch {
      setErrorMsg('Network error while placing your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('bag');
      setConfirmedOrder(null);
    }
    setErrorMsg('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-stone-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#FAF7F3] text-stone-900 shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-orange-700" />
            <h2 className="text-base font-semibold tracking-tight">
              {step === 'bag' && 'Your Bag'}
              {step === 'checkout' && 'Shipping & Checkout'}
              {step === 'confirmed' && 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bag"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-200/70 hover:text-stone-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {step === 'bag' && (
            <>
              {resolvedItems.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center text-center">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 text-orange-700">
                    <ShoppingBag className="h-5 w-5" />
                  </div>
                  <p className="text-base font-medium text-stone-900">Your bag is empty</p>
                  <p className="mt-1 max-w-xs text-sm text-stone-500">
                    Select your preferred {product.productName} bottle size to begin your ritual.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-5 cursor-pointer rounded-lg bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-stone-800"
                  >
                    Return to Serum
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Free shipping progress note */}
                  <div className="rounded-xl border border-orange-200/70 bg-orange-50/70 px-4 py-3 text-xs text-stone-700">
                    {amountToFreeShipping === 0 ? (
                      <span className="font-medium text-orange-800">
                        Complimentary express shipping unlocked on this order.
                      </span>
                    ) : (
                      <span>
                        Add{' '}
                        <strong className="font-mono-tabular text-orange-800">
                          {product.currency}
                          {amountToFreeShipping.toFixed(2)}
                        </strong>{' '}
                        more for complimentary express shipping.
                      </span>
                    )}
                  </div>

                  {/* Line items */}
                  <div className="divide-y divide-stone-200">
                    {resolvedItems.map((item) => (
                      <div key={item.variantId} className="flex items-start justify-between gap-4 py-4">
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-stone-900">
                            {item.displayTitle}
                          </p>
                          <p className="text-xs text-stone-500">{item.displaySubtitle}</p>
                          <p className="font-mono-tabular text-xs font-medium text-stone-700">
                            {product.currency}
                            {item.price.toFixed(2)} each
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-2">
                          <div className="flex items-center rounded-lg border border-stone-200 bg-white">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.variantId, -1)}
                              aria-label="Decrease quantity"
                              className="flex h-8 w-8 cursor-pointer items-center justify-center text-stone-600 hover:text-stone-900"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center font-mono-tabular text-xs font-semibold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.variantId, 1)}
                              disabled={item.quantity >= item.stock}
                              aria-label="Increase quantity"
                              className="flex h-8 w-8 cursor-pointer items-center justify-center text-stone-600 hover:text-stone-900 disabled:opacity-35"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.variantId)}
                            className="inline-flex cursor-pointer items-center gap-1 text-xs text-stone-500 hover:text-red-700"
                          >
                            <Trash2 className="h-3 w-3" />
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              {errorMsg && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Elena Castellanos"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-600"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-stone-700">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-600"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-stone-700">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+1 555 014 8200"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-600"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  Street Address
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="214 Crosby St, Apt 3B"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-stone-700">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="New York"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-600"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-stone-700">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="10012"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-600"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Card', 'Cash on Delivery'] as PaymentMethod[]).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`cursor-pointer rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        paymentMethod === method
                          ? 'border-orange-600 bg-orange-50 text-orange-800'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  Delivery Note (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Leave with building concierge"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-600"
                />
              </div>
            </form>
          )}

          {step === 'confirmed' && confirmedOrder && (
            <div className="space-y-6 py-4">
              <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                <div>
                  <p className="text-sm font-semibold text-stone-900">
                    Order {confirmedOrder.id} Confirmed
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">
                    Preparing your cold-pressed shipment for {confirmedOrder.customerName}. Save your
                    order ID to track fulfillment anytime.
                  </p>
                </div>
              </div>

              <div className="space-y-3 border-t border-stone-200 pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-stone-500">Order Reference</span>
                  <span className="font-mono-tabular font-semibold">{confirmedOrder.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Payment</span>
                  <span className="font-medium">{confirmedOrder.paymentMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Destination</span>
                  <span className="text-right font-medium">
                    {confirmedOrder.shippingAddress}, {confirmedOrder.city}
                  </span>
                </div>
                <div className="border-t border-stone-200 pt-3">
                  {confirmedOrder.items.map((item) => (
                    <div key={item.variantId} className="flex justify-between py-1 text-xs">
                      <span className="text-stone-700">
                        {item.quantity} × {product.productName} ({item.volume})
                      </span>
                      <span className="font-mono-tabular font-medium">
                        {product.currency}
                        {(item.unitPrice * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-semibold">
                  <span>Total Paid</span>
                  <span className="font-mono-tabular text-orange-700">
                    {product.currency}
                    {confirmedOrder.total.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {step !== 'confirmed' && resolvedItems.length > 0 && (
          <div className="border-t border-stone-200 bg-white px-6 py-5">
            <div className="mb-4 space-y-1.5 text-sm">
              <div className="flex justify-between text-stone-500">
                <span>Subtotal</span>
                <span className="font-mono-tabular">
                  {product.currency}
                  {subtotal.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-stone-500">
                <span>Express Shipping</span>
                <span className="font-mono-tabular">
                  {shipping === 0 ? 'Complimentary' : `${product.currency}${shipping.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between border-t border-stone-100 pt-2 text-base font-semibold text-stone-900">
                <span>Total</span>
                <span className="font-mono-tabular">
                  {product.currency}
                  {total.toFixed(2)}
                </span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full cursor-pointer rounded-xl bg-[#E84A00] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#CC3D00]"
              >
                Proceed to Checkout
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="cursor-pointer rounded-xl border border-stone-300 px-4 py-3 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 cursor-pointer rounded-xl bg-[#E84A00] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#CC3D00] disabled:opacity-60"
                >
                  {submitting
                    ? 'Confirming Order...'
                    : `Place Order · ${product.currency}${total.toFixed(2)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
