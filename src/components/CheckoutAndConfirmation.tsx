import React from 'react';
import { ArrowLeft, ArrowRight, Check, Clock, Minus, Plus, Trash2, UserCheck } from 'lucide-react';
import { CartItem, OrderCustomerDetails, OrderRecord, UserProfileData } from '../types/noir';
import { ResilientDishImage } from './EditorialPlates';

interface CheckoutViewProps {
  items: CartItem[];
  deliveryZone: string;
  userProfile: UserProfileData | null;
  isSignedIn: boolean;
  onOpenLogin: () => void;
  onUpdateQty: (cartKey: string, nextQty: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onBackToMenu: () => void;
  onPlaceOrder: (customer: OrderCustomerDetails) => Promise<void> | void;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  items,
  deliveryZone,
  userProfile,
  isSignedIn,
  onOpenLogin,
  onUpdateQty,
  onRemoveItem,
  onBackToMenu,
  onPlaceOrder,
}) => {
  const [form, setForm] = React.useState<OrderCustomerDetails>({
    fullName: userProfile?.displayName ?? '',
    phone: userProfile?.phone ?? '',
    streetAddress: userProfile?.streetAddress ?? '',
    apartment: userProfile?.apartment ?? '',
    city: userProfile?.city || deliveryZone,
    deliveryWindow: 'Express Delivery (20–30 min)',
    paymentMethod: 'UPI / Card on Delivery',
    courierNote: '',
  });
  const [error, setError] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (userProfile) {
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || userProfile.displayName || '',
        phone: prev.phone || userProfile.phone || '',
        streetAddress: prev.streetAddress || userProfile.streetAddress || '',
        apartment: prev.apartment || userProfile.apartment || '',
        city: userProfile.city || prev.city,
      }));
    }
  }, [userProfile]);

  const subtotal = items.reduce((acc, it) => acc + it.unitPrice * it.quantity, 0);
  const deliveryFee = subtotal >= 799 || subtotal === 0 ? 0 : 49;
  const serviceTax = Math.round(subtotal * 0.05);
  const total = Math.round(subtotal + deliveryFee + serviceTax);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || submitting) return;
    if (!form.fullName.trim() || !form.phone.trim() || !form.streetAddress.trim()) {
      setError('Please enter your name, mobile number, and street address for courier dispatch.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onPlaceOrder(form);
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-[760px] mx-auto px-5 sm:px-6 py-20 text-center space-y-5">
        <p className="text-xs tracking-[0.22em] uppercase text-[#D4AF7A]">Delivery Checkout</p>
        <h1 className="font-serif text-4xl font-medium text-[#F5F0E8]">Your Bag is Empty</h1>
        <p className="text-sm text-[#A8A095] max-w-md mx-auto">
          Add biryanis, curries, tandoor platters, or dosas from the Menu Book before checking out.
        </p>
        <button
          type="button"
          onClick={onBackToMenu}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-semibold bg-[#F5F0E8] text-[#0A0908] hover:bg-[#D4AF7A] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Open Menu Book</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1240px] mx-auto px-5 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/[0.08] mb-8">
        <div>
          <p className="text-xs tracking-[0.22em] uppercase text-[#D4AF7A]">
            Delivery Checkout
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#F5F0E8] mt-1">
            Confirm Address & Place Order
          </h1>
        </div>

        <div className="flex items-center gap-4">
          {!isSignedIn && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border border-[#D4AF7A]/70 text-[#D4AF7A] hover:bg-[#D4AF7A] hover:text-[#0A0908] transition-colors cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Sign In to Save Order</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex items-center gap-2 text-xs text-[#A8A095] hover:text-[#F5F0E8] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Add More Food</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-7 rounded-2xl bg-[#141210] border border-white/[0.08] p-6 sm:p-9">
          <div>
            <h2 className="font-serif text-2xl text-[#F5F0E8]">Delivery Details</h2>
            <p className="text-xs text-[#A8A095] mt-1">
              Free delivery on orders ₹799 and above.
            </p>
          </div>

          {error && (
            <div className="rounded-xl p-3.5 border border-[#C86450]/50 bg-[#C86450]/10 text-xs text-[#F4CFC7]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="full-name" className="block text-xs text-[#A8A095] mb-1.5">
                Full Name *
              </label>
              <input
                id="full-name"
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Aarav Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0A0908] border border-white/[0.08] text-[#F5F0E8] focus:outline-none focus:border-[#D4AF7A]"
              />
            </div>

            <div>
              <label htmlFor="phone" className="block text-xs text-[#A8A095] mb-1.5">
                Mobile Phone *
              </label>
              <input
                id="phone"
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98200 11223"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0A0908] border border-white/[0.08] text-[#F5F0E8] focus:outline-none focus:border-[#D4AF7A]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="street" className="block text-xs text-[#A8A095] mb-1.5">
                House / Street Address *
              </label>
              <input
                id="street"
                type="text"
                required
                value={form.streetAddress}
                onChange={(e) => setForm({ ...form, streetAddress: e.target.value })}
                placeholder="12th Main Road, HAL 2nd Stage"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0A0908] border border-white/[0.08] text-[#F5F0E8] focus:outline-none focus:border-[#D4AF7A]"
              />
            </div>

            <div>
              <label htmlFor="apt" className="block text-xs text-[#A8A095] mb-1.5">
                Flat / Floor / Landmark
              </label>
              <input
                id="apt"
                type="text"
                value={form.apartment}
                onChange={(e) => setForm({ ...form, apartment: e.target.value })}
                placeholder="Flat 4B, Near Park"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0A0908] border border-white/[0.08] text-[#F5F0E8] focus:outline-none focus:border-[#D4AF7A]"
              />
            </div>

            <div>
              <label htmlFor="city" className="block text-xs text-[#A8A095] mb-1.5">
                Neighborhood / City
              </label>
              <input
                id="city"
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0A0908] border border-white/[0.08] text-[#F5F0E8] focus:outline-none focus:border-[#D4AF7A]"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-white/[0.07]">
            <span className="block text-xs text-[#A8A095]">Delivery Slot</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  'Express Delivery (20–30 min)',
                  'Evening Service (19:30)',
                  'Late Supper (21:15)',
                ] as const
              ).map((win) => (
                <button
                  key={win}
                  type="button"
                  onClick={() => setForm({ ...form, deliveryWindow: win })}
                  className={`px-3 py-2.5 rounded-xl text-xs border text-left transition-colors cursor-pointer ${
                    form.deliveryWindow === win
                      ? 'bg-[#F5F0E8] text-[#0A0908] border-[#F5F0E8] font-medium'
                      : 'bg-[#0A0908] text-[#D6CEC2] border-white/[0.08] hover:border-[#D4AF7A]'
                  }`}
                >
                  {win}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-white/[0.07]">
            <span className="block text-xs text-[#A8A095]">Payment Method</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                ['UPI / Card on Delivery', 'Cash on Delivery', 'Online Card'] as const
              ).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setForm({ ...form, paymentMethod: method })}
                  className={`px-3.5 py-2.5 rounded-xl text-xs border text-left transition-colors cursor-pointer ${
                    form.paymentMethod === method
                      ? 'bg-[#F5F0E8] text-[#0A0908] border-[#F5F0E8] font-medium'
                      : 'bg-[#0A0908] text-[#D6CEC2] border-white/[0.08] hover:border-[#D4AF7A]'
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="courier-note" className="block text-xs text-[#A8A095] mb-1.5">
              Delivery Instructions
            </label>
            <input
              id="courier-note"
              type="text"
              value={form.courierNote}
              onChange={(e) => setForm({ ...form, courierNote: e.target.value })}
              placeholder="Ring doorbell once, leave at gate..."
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0A0908] border border-white/[0.08] text-[#F5F0E8] focus:outline-none focus:border-[#D4AF7A]"
            />
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="paper-surface rounded-2xl p-6 sm:p-8 border border-[#D4AF7A]/35 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-[#181512]/12 pb-4">
              <h2 className="font-serif text-2xl font-medium text-[#181512]">Bill Summary</h2>
              <span className="font-mono text-xs text-[#6D6458] tabular-nums">
                {items.reduce((s, i) => s + i.quantity, 0)} Items
              </span>
            </div>

            <ul className="divide-y divide-[#181512]/10 max-h-[340px] overflow-y-auto pr-1">
              {items.map((item) => (
                <li key={item.cartKey} className="py-4 flex gap-3.5">
                  <div className="w-16 h-16 shrink-0 rounded-xl overflow-hidden border border-[#181512]/12 bg-[#181512]">
                    <ResilientDishImage
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between gap-2">
                      <h3 className="font-serif text-base font-medium text-[#181512] truncate">
                        {item.title}
                      </h3>
                      <span className="font-mono text-xs font-medium text-[#181512] tabular-nums shrink-0">
                        ₹{item.unitPrice * item.quantity}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6D6458]">
                      {item.restaurantName}
                      {item.selectedOption ? ` · ${item.selectedOption.label}` : ''}
                    </p>
                    {item.specialNotes && (
                      <p className="text-[11px] italic text-[#9A7138] mt-0.5 truncate">
                        Note: {item.specialNotes}
                      </p>
                    )}

                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg overflow-hidden border border-[#181512]/20 bg-[#FBF9F4]">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => onUpdateQty(item.cartKey, item.quantity - 1)}
                          className="w-6 h-6 flex items-center justify-center text-[#181512] hover:bg-[#181512]/10 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center font-mono text-xs tabular-nums text-[#181512]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => onUpdateQty(item.cartKey, item.quantity + 1)}
                          className="w-6 h-6 flex items-center justify-center text-[#181512] hover:bg-[#181512]/10 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.cartKey)}
                        aria-label={`Remove ${item.title}`}
                        className="text-[#6D6458] hover:text-[#9A3412] cursor-pointer p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <dl className="space-y-2.5 pt-4 border-t border-[#181512]/15 text-xs">
              <div className="flex justify-between text-[#5B5248]">
                <dt>Item Total</dt>
                <dd className="font-mono tabular-nums text-[#181512]">₹{subtotal}</dd>
              </div>
              <div className="flex justify-between text-[#5B5248]">
                <dt>Delivery Partner Fee</dt>
                <dd className="font-mono tabular-nums text-[#181512]">
                  {deliveryFee === 0 ? 'Free' : `₹${deliveryFee}`}
                </dd>
              </div>
              <div className="flex justify-between text-[#5B5248]">
                <dt>Restaurant GST (5%)</dt>
                <dd className="font-mono tabular-nums text-[#181512]">₹{serviceTax}</dd>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#181512]/20 text-base font-medium text-[#181512]">
                <dt className="font-serif text-lg">To Pay</dt>
                <dd className="font-mono tabular-nums">₹{total}</dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-6 rounded-xl text-xs font-semibold bg-[#181512] text-[#F7F3EB] hover:bg-[#9A7138] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>{submitting ? 'Placing Order...' : `Place Order · ₹${total}`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

interface OrderConfirmationViewProps {
  order: OrderRecord | null;
  onBrowseMenu: () => void;
  onViewAllOrders: () => void;
}

export const OrderConfirmationView: React.FC<OrderConfirmationViewProps> = ({
  order,
  onBrowseMenu,
  onViewAllOrders,
}) => {
  if (!order) {
    return (
      <div className="max-w-[760px] mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl text-[#F5F0E8]">No Active Confirmation</h1>
        <button
          type="button"
          onClick={onBrowseMenu}
          className="px-6 py-3 rounded-xl text-xs font-semibold bg-[#F5F0E8] text-[#0A0908] cursor-pointer"
        >
          Open Menu Book
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[880px] mx-auto px-5 sm:px-6 py-10 lg:py-14">
      <div className="paper-surface rounded-2xl p-8 sm:p-12 border border-[#D4AF7A]/45 shadow-[0_30px_80px_rgba(0,0,0,0.75)] space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#181512]/15 pb-6">
          <div>
            <p className="text-xs tracking-[0.22em] uppercase text-[#9A7138] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              <span>{order.status}</span>
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#181512] mt-1">
              Order {order.orderNumber} Confirmed
            </h1>
          </div>
          <div className="text-left sm:text-right font-mono text-xs text-[#5B5248] tabular-nums">
            <span className="block">{order.placedAt}</span>
            <span className="block mt-0.5 text-[#181512]">{order.customer.deliveryWindow}</span>
          </div>
        </div>

        {/* Live 3-Step Delivery Progress */}
        <div className="grid grid-cols-3 gap-3 border-b border-[#181512]/12 pb-6 text-xs">
          <div className="space-y-1">
            <span className="block h-1 rounded-full bg-[#181512]" />
            <span className="font-medium text-[#181512] block pt-1">1. Order Received</span>
          </div>
          <div className="space-y-1">
            <span className="block h-1 rounded-full bg-[#9A7138]" />
            <span className="font-medium text-[#9A7138] flex items-center gap-1 pt-1">
              <Clock className="w-3 h-3" />
              2. Kitchen Preparing
            </span>
          </div>
          <div className="space-y-1">
            <span className="block h-1 rounded-full bg-[#181512]/15" />
            <span className="text-[#6D6458] block pt-1">3. Out for Delivery</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs border-b border-[#181512]/12 pb-6">
          <div>
            <span className="uppercase tracking-wider text-[#6D6458] block mb-1">
              Delivery Address
            </span>
            <p className="font-medium text-[#181512] text-sm">{order.customer.fullName}</p>
            <p className="text-[#433C34] mt-0.5">
              {order.customer.streetAddress}
              {order.customer.apartment ? `, ${order.customer.apartment}` : ''}
            </p>
            <p className="text-[#433C34]">{order.customer.city}</p>
            <p className="text-[#6D6458] mt-1 font-mono">{order.customer.phone}</p>
          </div>
          <div>
            <span className="uppercase tracking-wider text-[#6D6458] block mb-1">
              Payment & Instructions
            </span>
            <p className="font-medium text-[#181512] text-sm">{order.customer.paymentMethod}</p>
            {order.customer.courierNote && (
              <p className="text-[#433C34] mt-1 italic">“{order.customer.courierNote}”</p>
            )}
          </div>
        </div>

        <div>
          <h2 className="font-serif text-xl font-medium text-[#181512] mb-3">
            Ordered Dishes
          </h2>
          <ul className="divide-y divide-[#181512]/10 border-y border-[#181512]/10">
            {order.items.map((item) => (
              <li key={item.cartKey} className="py-3 flex items-baseline justify-between gap-4 text-sm">
                <div>
                  <span className="font-mono text-xs text-[#9A7138] mr-2 tabular-nums">
                    {item.quantity}×
                  </span>
                  <span className="font-medium text-[#181512]">{item.title}</span>
                  <span className="text-xs text-[#6D6458] ml-2">
                    ({item.restaurantName}
                    {item.selectedOption ? ` · ${item.selectedOption.label}` : ''})
                  </span>
                </div>
                <span className="font-mono text-xs text-[#181512] tabular-nums shrink-0">
                  ₹{item.unitPrice * item.quantity}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-1.5 text-xs">
            <div className="flex justify-between text-[#5B5248]">
              <dt>Item Total</dt>
              <dd className="font-mono tabular-nums">₹{order.subtotal}</dd>
            </div>
            <div className="flex justify-between text-[#5B5248]">
              <dt>Delivery Fee</dt>
              <dd className="font-mono tabular-nums">
                {order.deliveryFee === 0 ? 'Free' : `₹${order.deliveryFee}`}
              </dd>
            </div>
            <div className="flex justify-between text-[#5B5248]">
              <dt>GST (5%)</dt>
              <dd className="font-mono tabular-nums">₹{order.serviceTax}</dd>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#181512]/15 text-base font-medium text-[#181512]">
              <dt className="font-serif">Total Paid</dt>
              <dd className="font-mono tabular-nums">₹{order.total}</dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
          <button
            type="button"
            onClick={onViewAllOrders}
            className="px-5 py-2.5 rounded-xl text-xs font-medium border border-[#181512]/25 text-[#181512] hover:border-[#181512] cursor-pointer"
          >
            View All Orders
          </button>
          <button
            type="button"
            onClick={onBrowseMenu}
            className="px-6 py-2.5 rounded-xl text-xs font-semibold bg-[#181512] text-[#F7F3EB] hover:bg-[#9A7138] transition-colors cursor-pointer"
          >
            Order More Food
          </button>
        </div>
      </div>
    </div>
  );
};

interface OrdersArchiveViewProps {
  orders: OrderRecord[];
  isSignedIn: boolean;
  onOpenLogin: () => void;
  onBrowseMenu: () => void;
}

export const OrdersArchiveView: React.FC<OrdersArchiveViewProps> = ({
  orders,
  isSignedIn,
  onOpenLogin,
  onBrowseMenu,
}) => {
  return (
    <div className="max-w-[1040px] mx-auto px-5 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div>
          <p className="text-xs tracking-[0.22em] uppercase text-[#D4AF7A]">
            {isSignedIn ? 'Synced Cloud Order History' : 'Recent Orders'}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#F5F0E8] mt-1">
            Your Delivery Orders
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {!isSignedIn && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-4 py-2.5 rounded-xl text-xs font-medium border border-[#D4AF7A]/70 text-[#D4AF7A] hover:bg-[#D4AF7A] hover:text-[#0A0908] transition-colors cursor-pointer"
            >
              Sign In to Sync Orders
            </button>
          )}
          <button
            type="button"
            onClick={onBrowseMenu}
            className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#F5F0E8] text-[#0A0908] hover:bg-[#D4AF7A] transition-colors cursor-pointer"
          >
            Open Menu Book
          </button>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl py-16 text-center bg-[#141210] border border-white/[0.08] space-y-3">
          <p className="font-serif text-2xl text-[#F5F0E8]">No Orders Placed Yet</p>
          <p className="text-sm text-[#A8A095]">
            Completed food delivery orders and live summaries will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <article
              key={order.orderNumber}
              className="rounded-2xl bg-[#141210] border border-white/[0.08] p-6 sm:p-8 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
                <div>
                  <span className="font-mono text-xs text-[#D4AF7A]">{order.orderNumber}</span>
                  <h2 className="font-serif text-2xl text-[#F5F0E8] mt-0.5">
                    {order.customer.fullName} · {order.customer.streetAddress}
                  </h2>
                </div>
                <div className="text-left sm:text-right">
                  <span className="block text-xs text-[#A8A095] font-mono tabular-nums">
                    {order.placedAt}
                  </span>
                  <span className="block text-xs text-[#D4AF7A] mt-0.5">{order.status}</span>
                </div>
              </div>

              <ul className="divide-y divide-white/[0.06] text-xs">
                {order.items.map((item) => (
                  <li key={item.cartKey} className="py-2 flex justify-between text-[#D6CEC2]">
                    <span>
                      <strong className="font-mono text-[#D4AF7A] mr-2 tabular-nums">
                        {item.quantity}×
                      </strong>
                      {item.title} ({item.restaurantName})
                    </span>
                    <span className="font-mono tabular-nums">
                      ₹{item.unitPrice * item.quantity}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between text-sm">
                <span className="text-xs text-[#A8A095]">{order.customer.deliveryWindow}</span>
                <span className="font-mono font-medium text-[#F5F0E8] tabular-nums">
                  Total ₹{order.total}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
