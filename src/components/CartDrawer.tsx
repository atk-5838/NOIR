import React from 'react';
import { ArrowRight, Minus, Plus, Trash2, X } from 'lucide-react';
import { CartItem } from '../types/noir';
import { ResilientDishImage } from './EditorialPlates';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (cartKey: string, nextQty: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}) => {
  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label="Delivery Bag"
        className="relative z-10 w-full max-w-md h-full sm:rounded-l-2xl bg-[#141210] border-l border-white/[0.1] flex flex-col shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#D4AF7A]">Delivery Bag</p>
            <h2 className="font-serif text-2xl text-[#F5F0E8]">Your Order</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="p-2 rounded-lg text-[#A8A095] hover:text-[#F5F0E8] hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="font-serif text-2xl text-[#F5F0E8]">Bag is Empty</p>
              <p className="text-xs text-[#A8A095]">
                Add biryanis, curries, dosas, or kebabs from the Menu Book.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.07]">
              {items.map((item) => (
                <li key={item.cartKey} className="py-4 flex gap-3.5">
                  <div className="w-16 h-20 shrink-0 rounded-xl overflow-hidden border border-white/[0.1] bg-[#0A0908]">
                    <ResilientDishImage
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-lg text-[#F5F0E8] leading-snug truncate">
                        {item.title}
                      </h3>
                      <span className="font-mono text-xs text-[#F5F0E8] tabular-nums shrink-0">
                        ₹{item.unitPrice * item.quantity}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A8A095] mt-0.5 truncate">
                      {item.restaurantName}
                      {item.selectedOption ? ` · ${item.selectedOption.label}` : ''}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg overflow-hidden border border-white/[0.12] bg-[#0A0908]">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => onUpdateQty(item.cartKey, item.quantity - 1)}
                          className="w-7 h-7 flex items-center justify-center text-[#F5F0E8] hover:bg-white/[0.08] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs tabular-nums text-[#F5F0E8]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => onUpdateQty(item.cartKey, item.quantity + 1)}
                          className="w-7 h-7 flex items-center justify-center text-[#F5F0E8] hover:bg-white/[0.08] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.cartKey)}
                        aria-label={`Remove ${item.title}`}
                        className="text-[#7A7268] hover:text-[#E07A5F] p-1.5 rounded-lg cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="p-6 border-t border-white/[0.08] bg-[#100E0C] space-y-4">
          <div className="flex items-baseline justify-between">
            <span className="text-xs uppercase tracking-wider text-[#A8A095]">Item Total</span>
            <span className="font-mono text-xl font-medium text-[#F5F0E8] tabular-nums">
              ₹{subtotal}
            </span>
          </div>
          {subtotal > 0 && subtotal < 799 && (
            <p className="text-[11px] text-[#D4AF7A]">
              Add ₹{799 - subtotal} more for free doorstep delivery.
            </p>
          )}
          <button
            type="button"
            disabled={items.length === 0}
            onClick={onCheckout}
            className="w-full py-3.5 px-6 rounded-xl text-xs font-semibold bg-[#D4AF7A] text-[#0A0908] hover:bg-[#F5F0E8] disabled:opacity-35 disabled:pointer-events-none transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </div>
  );
};
