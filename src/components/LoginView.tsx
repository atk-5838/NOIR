import React from 'react';
import { ArrowRight, Check, LogOut, MapPin, ShieldCheck } from 'lucide-react';
import { User } from 'firebase/auth';
import { DELIVERY_ZONES, RESTAURANT_INTERIOR_IMAGE } from '../data/culinaryData';
import { UserProfileData } from '../types/noir';
import { ResilientDishImage } from './EditorialPlates';

interface LoginViewProps {
  user: User | null;
  profile: UserProfileData | null;
  authLoading: boolean;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (
    patch: Pick<UserProfileData, 'displayName' | 'phone' | 'streetAddress' | 'apartment' | 'city'>
  ) => Promise<void>;
  onContinueToMenu: () => void;
  onContinueToCheckout: () => void;
  cartCount: number;
}

export const LoginView: React.FC<LoginViewProps> = ({
  user,
  profile,
  authLoading,
  onGoogleSignIn,
  onSignOut,
  onSaveProfile,
  onContinueToMenu,
  onContinueToCheckout,
  cartCount,
}) => {
  const [signingIn, setSigningIn] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [savedNotice, setSavedNotice] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState('');

  const [form, setForm] = React.useState({
    displayName: profile?.displayName ?? '',
    phone: profile?.phone ?? '',
    streetAddress: profile?.streetAddress ?? '',
    apartment: profile?.apartment ?? '',
    city: profile?.city ?? DELIVERY_ZONES[0],
  });

  React.useEffect(() => {
    if (profile) {
      setForm({
        displayName: profile.displayName || '',
        phone: profile.phone || '',
        streetAddress: profile.streetAddress || '',
        apartment: profile.apartment || '',
        city: profile.city || DELIVERY_ZONES[0],
      });
    }
  }, [profile]);

  const handleSignIn = async () => {
    setErrorMsg('');
    setSigningIn(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in right now.';
      if (!msg.includes('popup-closed-by-user')) {
        setErrorMsg(msg);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      await onSaveProfile(form);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2200);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save delivery address.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        {/* Left Atmospheric Visual Card */}
        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-white/[0.08] bg-[#141210] min-h-[340px] flex flex-col justify-between p-8">
          <ResilientDishImage
            src={RESTAURANT_INTERIOR_IMAGE}
            alt="NOIR Indian dining courtyard"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0908] via-[#0A0908]/55 to-[#0A0908]/40" />

          <div className="relative z-10 flex items-center justify-between text-xs tracking-[0.2em] uppercase text-[#D4AF7A]">
            <span>NOIR Delivery Account</span>
            <ShieldCheck className="w-4 h-4" />
          </div>

          <div className="relative z-10 space-y-3 mt-16">
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#F5F0E8] leading-tight">
              Your Table, Saved Across Devices.
            </h1>
            <p className="text-sm text-[#D6CEC2] leading-relaxed">
              Sign in with Google to save your doorstep delivery address, track live kitchen
              dispatches, and access past order receipts anytime.
            </p>
          </div>
        </div>

        {/* Right Sign-In or Profile Management Card */}
        <div className="lg:col-span-7 rounded-2xl bg-[#141210] border border-white/[0.08] p-7 sm:p-10 flex flex-col justify-center">
          {authLoading ? (
            <div className="py-12 text-center text-sm text-[#A8A095]">
              Checking your session...
            </div>
          ) : !user ? (
            <div className="space-y-7 max-w-md mx-auto w-full">
              <div>
                <p className="text-xs tracking-[0.22em] uppercase text-[#D4AF7A]">
                  Member & Guest Sign In
                </p>
                <h2 className="font-serif text-3xl font-medium text-[#F5F0E8] mt-1">
                  Sign in to NOIR Delivery
                </h2>
                <p className="text-sm text-[#A8A095] mt-2">
                  One-tap Google authentication stores your delivery details and order history
                  securely.
                </p>
              </div>

              {errorMsg && (
                <div className="rounded-xl p-3.5 border border-[#C86450]/50 bg-[#C86450]/10 text-xs text-[#F4CFC7]">
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                disabled={signingIn}
                onClick={handleSignIn}
                className="w-full py-3.5 px-5 rounded-xl bg-[#F5F0E8] text-[#0A0908] hover:bg-[#D4AF7A] transition-colors text-sm font-semibold flex items-center justify-center gap-3 cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81"
                  />
                </svg>
                <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
              </button>

              <div className="pt-5 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs text-[#A8A095]">
                <span>Want to browse first?</span>
                <button
                  type="button"
                  onClick={onContinueToMenu}
                  className="text-[#D4AF7A] hover:text-[#F5F0E8] underline underline-offset-4 cursor-pointer"
                >
                  Open Menu Book as Guest →
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
                <div>
                  <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF7A]">
                    Signed In Account
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl text-[#F5F0E8] mt-0.5">
                    {user.displayName || profile?.displayName}
                  </h2>
                  <p className="text-xs text-[#A8A095] mt-0.5">{user.email}</p>
                </div>

                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs border border-white/[0.12] text-[#D6CEC2] hover:border-[#D4AF7A] hover:text-[#D4AF7A] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>

              {errorMsg && (
                <div className="rounded-xl p-3 border border-[#C86450]/50 bg-[#C86450]/10 text-xs text-[#F4CFC7]">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSave} className="space-y-4">
                <div className="flex items-center gap-2 text-xs text-[#D4AF7A]">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Saved Delivery Address (auto-fills Checkout)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="prof-name" className="block text-xs text-[#A8A095] mb-1">
                      Recipient Name
                    </label>
                    <input
                      id="prof-name"
                      type="text"
                      required
                      value={form.displayName}
                      onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0A0908] border border-white/[0.08] text-[#F5F0E8] focus:outline-none focus:border-[#D4AF7A]"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-phone" className="block text-xs text-[#A8A095] mb-1">
                      Mobile Phone
                    </label>
                    <input
                      id="prof-phone"
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+91 98200 11223"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0A0908] border border-white/[0.08] text-[#F5F0E8] focus:outline-none focus:border-[#D4AF7A]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="prof-street" className="block text-xs text-[#A8A095] mb-1">
                      Street / Building Address
                    </label>
                    <input
                      id="prof-street"
                      type="text"
                      value={form.streetAddress}
                      onChange={(e) => setForm({ ...form, streetAddress: e.target.value })}
                      placeholder="12th Main Road, HAL 2nd Stage"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0A0908] border border-white/[0.08] text-[#F5F0E8] focus:outline-none focus:border-[#D4AF7A]"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-apt" className="block text-xs text-[#A8A095] mb-1">
                      Flat / Landmark
                    </label>
                    <input
                      id="prof-apt"
                      type="text"
                      value={form.apartment}
                      onChange={(e) => setForm({ ...form, apartment: e.target.value })}
                      placeholder="Apt 4B, Near 100ft Rd"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0A0908] border border-white/[0.08] text-[#F5F0E8] focus:outline-none focus:border-[#D4AF7A]"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-city" className="block text-xs text-[#A8A095] mb-1">
                      Delivery Area
                    </label>
                    <select
                      id="prof-city"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0A0908] border border-white/[0.08] text-[#F5F0E8] focus:outline-none focus:border-[#D4AF7A]"
                    >
                      {DELIVERY_ZONES.map((z) => (
                        <option key={z} value={z}>
                          {z}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-3 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#D4AF7A] text-[#0A0908] hover:bg-[#F5F0E8] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {savedNotice ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Address Saved</span>
                      </>
                    ) : (
                      <span>{saving ? 'Saving...' : 'Save Delivery Details'}</span>
                    )}
                  </button>

                  <div className="flex items-center gap-3">
                    {cartCount > 0 ? (
                      <button
                        type="button"
                        onClick={onContinueToCheckout}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF7A] hover:text-[#F5F0E8] cursor-pointer"
                      >
                        <span>Go to Checkout ({cartCount})</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onContinueToMenu}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF7A] hover:text-[#F5F0E8] cursor-pointer"
                      >
                        <span>Browse Menu Book</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
