import React from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus, Star } from 'lucide-react';
import { Dish, DishOption, Restaurant } from '../types/noir';
import { ResilientDishImage } from './EditorialPlates';

interface FoodDetailsViewProps {
  dish: Dish;
  restaurant?: Restaurant;
  onBackToMenu: () => void;
  onAddToCart: (dish: Dish, quantity: number, option?: DishOption, specialNotes?: string) => void;
  onProceedToCheckout: () => void;
  cartCount: number;
}

export const FoodDetailsView: React.FC<FoodDetailsViewProps> = ({
  dish,
  restaurant,
  onBackToMenu,
  onAddToCart,
  onProceedToCheckout,
  cartCount,
}) => {
  const [selectedOptionId, setSelectedOptionId] = React.useState<string>(
    dish.options[0]?.id ?? ''
  );
  const [quantity, setQuantity] = React.useState(1);
  const [specialNotes, setSpecialNotes] = React.useState('');
  const [added, setAdded] = React.useState(false);

  React.useEffect(() => {
    setSelectedOptionId(dish.options[0]?.id ?? '');
    setQuantity(1);
    setSpecialNotes('');
    setAdded(false);
  }, [dish]);

  const activeOption =
    dish.options.find((o) => o.id === selectedOptionId) ?? dish.options[0];
  const unitPrice = dish.price + (activeOption?.priceDelta ?? 0);
  const lineTotal = unitPrice * quantity;

  const handleAdd = () => {
    onAddToCart(dish, quantity, activeOption, specialNotes.trim() || undefined);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="max-w-[1240px] mx-auto px-5 sm:px-6 lg:px-8 py-10 lg:py-14">
      <button
        type="button"
        onClick={onBackToMenu}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#A8A095] hover:text-[#D4AF7A] transition-colors cursor-pointer mb-8"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Menu Book</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
          <div className="aspect-[3/4] w-full rounded-2xl overflow-hidden border border-white/[0.08] bg-[#141210] shadow-2xl">
            <ResilientDishImage
              src={dish.image}
              alt={dish.title}
              engravingKind={dish.engravingKind}
              splashAura={true}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex items-center justify-between text-xs text-[#A8A095] pt-1 px-1">
            <span>{dish.origin}</span>
            <span className="font-mono tabular-nums">
              {restaurant?.deliveryEta ?? `${dish.prepMinutes} min`} delivery
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-8 rounded-2xl bg-[#141210] border border-white/[0.08] p-7 sm:p-10">
          <div className="border-b border-white/[0.08] pb-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs tracking-[0.22em] uppercase text-[#D4AF7A]">
                {restaurant?.name} · {dish.category} · {dish.isVeg ? 'Veg' : 'Non-Veg'}
              </p>
              <span className="inline-flex items-center gap-1 font-mono text-xs text-[#D4AF7A] tabular-nums">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>{dish.rating.toFixed(1)}</span>
                <span className="text-[#7A7268]">({dish.ratingCount})</span>
              </span>
            </div>
            <h1
              className="font-serif text-3xl sm:text-5xl font-medium text-[#F5F0E8] mt-2 leading-[1.06]"
              style={{ textWrap: 'balance' }}
            >
              {dish.title}
            </h1>
            <p className="mt-2 font-serif italic text-lg text-[#A8A095]">{dish.subtitle}</p>
            <p className="mt-5 font-mono text-2xl font-medium text-[#F5F0E8] tabular-nums">
              ₹{unitPrice}
            </p>
          </div>

          <div className="space-y-4 text-sm leading-relaxed text-[#D6CEC2]">
            <p>{dish.description}</p>
            <p className="text-xs text-[#A8A095] border-t border-white/[0.07] pt-4">
              <strong className="text-[#F5F0E8] font-medium">Packaging & Dispatch: </strong>
              {dish.chefNote}
            </p>
          </div>

          <dl className="divide-y divide-white/[0.07] border-y border-white/[0.07] text-xs">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#7A7268] uppercase tracking-wider">Spice Profile</dt>
              <dd className="text-[#F5F0E8] text-right">{dish.spiceLevel}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#7A7268] uppercase tracking-wider">Recommended Pairing</dt>
              <dd className="text-[#F5F0E8] text-right">{dish.pairing}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#7A7268] uppercase tracking-wider">Allergens</dt>
              <dd className="text-[#F5F0E8] text-right">{dish.allergens.join(', ')}</dd>
            </div>
          </dl>

          <div className="space-y-3">
            <label className="block text-xs tracking-[0.18em] uppercase text-[#A8A095]">
              Select Portion & Accompaniments
            </label>
            <div className="grid grid-cols-1 gap-2">
              {dish.options.map((opt) => {
                const active = opt.id === activeOption?.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedOptionId(opt.id)}
                    className={`w-full px-4 py-3 rounded-xl text-left text-xs border flex items-center justify-between transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F5F0E8] text-[#0A0908] border-[#F5F0E8] font-medium'
                        : 'bg-[#0A0908] text-[#E6DFD3] border-white/[0.08] hover:border-[#D4AF7A]'
                    }`}
                  >
                    <span className="font-medium">{opt.label}</span>
                    <span className="font-mono tabular-nums">
                      {opt.priceDelta === 0
                        ? 'Included'
                        : opt.priceDelta > 0
                          ? `+₹${opt.priceDelta}`
                          : `-₹${Math.abs(opt.priceDelta)}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="kitchen-notes"
              className="block text-xs tracking-[0.18em] uppercase text-[#A8A095]"
            >
              Cooking Instructions (Optional)
            </label>
            <input
              id="kitchen-notes"
              type="text"
              value={specialNotes}
              onChange={(e) => setSpecialNotes(e.target.value)}
              placeholder="e.g., Less spicy, extra raita, no cutlery..."
              className="w-full px-4 py-2.5 rounded-xl text-sm bg-[#0A0908] border border-white/[0.08] text-[#F5F0E8] placeholder:text-[#7A7268] focus:outline-none focus:border-[#D4AF7A]"
            />
          </div>

          <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="inline-flex items-center rounded-xl overflow-hidden border border-white/[0.12] bg-[#0A0908] self-start">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-10 flex items-center justify-center text-[#F5F0E8] hover:bg-white/[0.08] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-mono text-sm tabular-nums text-[#F5F0E8]">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(12, q + 1))}
                className="w-10 h-10 flex items-center justify-center text-[#F5F0E8] hover:bg-white/[0.08] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 flex-1 sm:justify-end">
              <button
                type="button"
                onClick={handleAdd}
                className="px-6 py-3 rounded-xl text-xs font-semibold bg-[#F5F0E8] text-[#0A0908] hover:bg-[#D4AF7A] transition-colors cursor-pointer whitespace-nowrap"
              >
                {added ? 'Added to Bag' : `Add to Bag — ₹${lineTotal}`}
              </button>

              {(cartCount > 0 || added) && (
                <button
                  type="button"
                  onClick={onProceedToCheckout}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-medium border border-[#D4AF7A] text-[#D4AF7A] hover:bg-[#D4AF7A] hover:text-[#0A0908] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Checkout</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
