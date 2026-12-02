import React, { useState } from 'react';
import { PackageSearch, X } from 'lucide-react';
import type { Order } from '../types/store';

interface OrderTrackerModalProps {
  open: boolean;
  currency: string;
  onClose: () => void;
}

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({
  open,
  currency,
  onClose,
}) => {
  const [orderId, setOrderId] = useState('');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<Order | null>(null);

  if (!open) return null;

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setOrder(null);
    setLoading(true);
    try {
      const params = new URLSearchParams({ id: orderId.trim(), contact: contact.trim() });
      const res = await fetch(`/api/orders/track?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Order not found.');
        return;
      }
      setOrder(data.order);
    } catch {
      setError('Unable to check order status right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Track Order"
    >
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-[#FAF7F3] p-6 text-stone-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 pb-4">
          <div className="flex items-center gap-2.5">
            <PackageSearch className="h-4 w-4 text-orange-700" />
            <h2 className="text-base font-semibold">Track Your Shipment</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order tracker"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-stone-500 hover:bg-stone-200/70 hover:text-stone-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleLookup} className="mt-5 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700">
              Order Number
            </label>
            <input
              type="text"
              required
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="AMB-1042"
              className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 font-mono-tabular text-sm outline-none focus:border-orange-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700">
              Email or Last 4 Phone Digits
            </label>
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="tariq.r@example.com or 0412"
              className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-600"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer rounded-xl bg-[#E84A00] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#CC3D00] disabled:opacity-60"
          >
            {loading ? 'Checking Status...' : 'Look Up Order'}
          </button>
        </form>

        {error && (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
            {error}
          </p>
        )}

        {order && (
          <div className="mt-5 space-y-3 rounded-xl border border-stone-200 bg-white p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-mono-tabular font-semibold text-stone-900">{order.id}</span>
              <span className="text-xs font-semibold text-orange-700">{order.status}</span>
            </div>
            <p className="text-xs text-stone-500">
              Recipient: <span className="font-medium text-stone-800">{order.customerName}</span> ·{' '}
              {order.city}
            </p>
            <div className="divide-y divide-stone-100 border-t border-stone-100 pt-2">
              {order.items.map((item) => (
                <div key={item.variantId} className="flex justify-between py-1.5 text-xs">
                  <span>
                    {item.quantity} × {item.variantLabel} ({item.volume})
                  </span>
                  <span className="font-mono-tabular">
                    {currency}
                    {(item.unitPrice * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-between border-t border-stone-100 pt-2 text-xs font-semibold">
              <span>Order Total</span>
              <span className="font-mono-tabular">
                {currency}
                {order.total.toFixed(2)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
