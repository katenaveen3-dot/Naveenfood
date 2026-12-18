import React, { useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { useFoodLoop } from '../context/FoodLoopContext';
import { ADMIN_EMAIL } from '../lib/firebase';
import { ROLE_LABELS, type UserRole } from '../types/foodloop';

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    firebaseUser,
    profile,
    privateProfile,
    signInWithGoogle,
    saveProfileSetup,
    setPreviewRole,
    addToast,
  } = useFoodLoop();

  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<UserRole>('donor_restaurant');
  const [organizationName, setOrganizationName] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setRole(profile.role);
      setOrganizationName(profile.organizationName || '');
      setCity(profile.city || 'Bengaluru');
    } else if (firebaseUser) {
      setDisplayName(firebaseUser.displayName || 'FoodLoop Member');
      if (firebaseUser.email === ADMIN_EMAIL) {
        setRole('admin');
      }
    }
    if (privateProfile) {
      setPhone(privateProfile.phone || '');
      setAddress(privateProfile.address || '');
    }
  }, [profile, privateProfile, firebaseUser]);

  if (!authModalOpen) return null;

  const isEligibleAdmin = firebaseUser?.email === ADMIN_EMAIL && firebaseUser?.emailVerified;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      addToast('error', 'Please enter your display name.');
      return;
    }
    setSaving(true);
    try {
      await saveProfileSetup({
        displayName,
        role,
        organizationName,
        city,
        phone,
        address,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9000] bg-[#202A25]/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-[#202A25]/12 rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-[#202A25]">
              {firebaseUser ? 'Complete Your FoodLoop Profile' : 'Join or Sign In to FoodLoop'}
            </h2>
            <p className="text-sm text-[#202A25]/70 mt-1">
              {firebaseUser
                ? 'Choose your role to unlock personalized dashboards, verified rescue points, and live coordination.'
                : 'Sign in securely with Google to publish surplus food, request meals, or volunteer.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            aria-label="Close authentication modal"
            className="p-1.5 rounded-lg text-[#202A25]/50 hover:text-[#202A25] hover:bg-[#E8F5EC]/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!firebaseUser ? (
          <div className="space-y-5">
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full py-3 px-4 rounded-xl bg-[#176B45] text-white font-semibold text-sm hover:bg-[#125536] transition-colors flex items-center justify-center gap-2.5"
            >
              <ShieldCheck className="w-4 h-4" />
              Continue with Google Account
            </button>

            <div className="border-t border-[#202A25]/10 pt-5">
              <p className="text-xs font-semibold text-[#202A25]/70 mb-2">
                Or switch Preview Role before signing in:
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(ROLE_LABELS) as UserRole[])
                  .filter((r) => r !== 'admin')
                  .map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setPreviewRole(r);
                        setAuthModalOpen(false);
                        addToast('info', `Previewing ${ROLE_LABELS[r]} experience.`);
                      }}
                      className="text-left px-3 py-2 rounded-lg border border-[#202A25]/12 text-xs font-medium text-[#202A25] hover:bg-[#E8F5EC] transition-colors truncate"
                    >
                      {ROLE_LABELS[r]}
                    </button>
                  ))}
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm focus:outline-none focus:border-[#176B45]"
                placeholder="e.g. Aarav Sharma"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
                Account Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm bg-white focus:outline-none focus:border-[#176B45]"
              >
                {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => {
                  if (r === 'admin' && !isEligibleAdmin) return null;
                  return (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  );
                })}
              </select>
              {(role === 'ngo_receiver' || role === 'donor_restaurant') && (
                <p className="text-xs text-[#176B45] mt-1">
                  Business donors and NGOs undergo admin verification before receiving a verified badge.
                </p>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
                  Organization / Kitchen (Optional)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm focus:outline-none focus:border-[#176B45]"
                  placeholder="e.g. Hope Care NGO"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm focus:outline-none focus:border-[#176B45]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-1 border-t border-[#202A25]/10">
              <div>
                <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
                  Private Phone (Protected PII)
                </label>
                <input
                  type="tel"
                  maxLength={40}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm focus:outline-none focus:border-[#176B45]"
                  placeholder="+91 98XXX XXXXX"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
                  Private Address (Protected PII)
                </label>
                <input
                  type="text"
                  maxLength={240}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm focus:outline-none focus:border-[#176B45]"
                  placeholder="Never exposed publicly"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#202A25]/70 hover:bg-[#E8F5EC]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#176B45] text-white text-sm font-semibold hover:bg-[#125536] transition-colors disabled:opacity-60"
              >
                {saving ? 'Saving Profile...' : 'Save & Continue'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
