import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  Bell,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useFoodLoop } from '../context/FoodLoopContext';
import { AI_MATCH_CANDIDATES, MONTHLY_IMPACT_SERIES } from '../data/sampleData';
import { ROLE_LABELS, type AIMatchRecommendation, type FoodDonation, type UserRole } from '../types/foodloop';
import { DonateFoodForm } from './DonateFoodForm';
import { RestaurantAnalyticsPanel } from './RestaurantAnalyticsPanel';

export function DashboardsPage() {
  const {
    firebaseUser,
    profile,
    isAdmin,
    activeRole,
    previewRole,
    setPreviewRole,
    setAuthModalOpen,
    donations,
    requests,
    leaderboard,
    reports,
    notifications,
    respondToRequest,
    cancelDonation,
    updateDonationStatus,
    markNotificationRead,
    adminVerifyUser,
    adminSuspendUser,
    adminResolveReport,
    setSelectedTrackingId,
    setRoute,
    addToast,
  } = useFoodLoop();

  const [donorTab, setDonorTab] = useState<'overview' | 'create' | 'analytics'>('overview');
  const [proofDraftById, setProofDraftById] = useState<Record<string, string>>({});
  const [aiMatchesByDonation, setAiMatchesByDonation] = useState<
    Record<string, { engine: string; list: AIMatchRecommendation[] }>
  >({});
  const [matchingId, setMatchingId] = useState<string | null>(null);

  const isDonorRole =
    activeRole === 'donor_individual' ||
    activeRole === 'donor_restaurant' ||
    activeRole === 'event_organizer';
  const isReceiverRole = activeRole === 'ngo_receiver' || activeRole === 'individual_receiver';
  const isVolunteerRole = activeRole === 'volunteer';
  const isAdminView = activeRole === 'admin' && isAdmin;

  const myDonations = firebaseUser
    ? donations.filter((d) => d.donorUid === firebaseUser.uid || d.isDemoSample)
    : donations;

  const urgentDonations = donations.filter((d) => {
    const ms = Date.parse(d.deadlineTime) - Date.now();
    return ms > 0 && ms < 3 * 3600 * 1000 && d.status === 'Available';
  });

  const runSmartMatch = async (don: FoodDonation) => {
    setMatchingId(don.id);
    try {
      const res = await fetch('/api/ai/match-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ donation: don, candidates: AI_MATCH_CANDIDATES }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast('error', data.error || 'Safety eligibility check prevented matching.');
        return;
      }
      setAiMatchesByDonation((prev) => ({
        ...prev,
        [don.id]: { engine: data.engine, list: data.recommendations || [] },
      }));
    } catch {
      addToast('error', 'Smart matching endpoint unreachable.');
    } finally {
      setMatchingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Workspace Header + Role Switcher */}
      <div className="bg-white border border-[#202A25]/10 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#176B45] font-semibold mb-1">
            <span>{ROLE_LABELS[activeRole]}</span>
            <span>·</span>
            <span>
              {firebaseUser
                ? profile?.verified
                  ? 'Verified Account'
                  : 'Standard / Pending Verification'
                : 'Interactive Role Preview'}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#202A25] tracking-tight">
            {profile?.organizationName || profile?.displayName || 'FoodLoop Operations Workspace'}
          </h1>
          {!firebaseUser && (
            <p className="text-xs text-[#202A25]/65 mt-1">
              Preview any FoodLoop role below, or sign in with Google to save live records to Firestore.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Switch active role view"
            value={activeRole}
            onChange={(e) => {
              const chosen = e.target.value as UserRole;
              if (chosen === 'admin' && !isAdmin) {
                addToast('error', 'Administrator view requires signing in with an authorized admin account.');
                return;
              }
              setPreviewRole(chosen);
              if (profile && firebaseUser) {
                setAuthModalOpen(true);
              }
            }}
            className="px-3.5 py-2 rounded-xl border border-[#202A25]/15 text-xs font-semibold bg-white"
          >
            {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => {
              if (r === 'admin' && !isAdmin) return null;
              return (
                <option key={r} value={r}>
                  Role: {ROLE_LABELS[r]}
                </option>
              );
            })}
          </select>

          {!firebaseUser && (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold hover:bg-[#125536]"
            >
              Sign In / Register Role
            </button>
          )}
        </div>
      </div>

      {/* Urgency & In-App Notifications Banner */}
      {(urgentDonations.length > 0 || notifications.length > 0) && (
        <div className="grid md:grid-cols-2 gap-4">
          {urgentDonations.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-amber-900">
                  Urgent Expiry Alert · {urgentDonations.length} batch expiring under 3 hours
                </p>
                <p className="text-xs text-amber-800 mt-1">
                  "{urgentDonations[0].foodName}" ({urgentDonations[0].servings} servings) needs priority rescue before deadline.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoute('explore')}
                className="px-3 py-1.5 rounded-lg bg-amber-900 text-white text-xs font-semibold shrink-0"
              >
                View
              </button>
            </div>
          )}

          {notifications.length > 0 && (
            <div className="bg-white border border-[#202A25]/10 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#202A25] inline-flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-[#176B45]" /> Notifications
                </span>
              </div>
              <div className="space-y-1.5 max-h-24 overflow-y-auto">
                {notifications.slice(0, 4).map((n) => (
                  <div
                    key={n.id}
                    className="flex items-center justify-between gap-2 text-xs text-[#202A25]/80"
                  >
                    <span className={n.read ? 'opacity-60' : 'font-semibold'}>{n.message}</span>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-[11px] text-[#176B45] shrink-0 hover:underline"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* DONOR & RESTAURANT DASHBOARD */}
      {isDonorRole && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'overview', label: 'Listings & AI Matching' },
                { id: 'create', label: 'Add Food Donation' },
                { id: 'analytics', label: 'Restaurant Waste Analytics' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDonorTab(t.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  donorTab === t.id
                    ? 'bg-[#176B45] text-white'
                    : 'bg-white border border-[#202A25]/12 text-[#202A25]/75 hover:bg-[#E8F5EC]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {donorTab === 'create' && (
            <div className="bg-white border border-[#202A25]/10 rounded-2xl p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold text-[#202A25] mb-5">
                Upload Surplus Food Donation
              </h2>
              <DonateFoodForm onCreated={() => setDonorTab('overview')} />
            </div>
          )}

          {donorTab === 'analytics' && (
            <RestaurantAnalyticsPanel
              restaurantName={profile?.organizationName || 'Verdant Spice Kitchen'}
            />
          )}

          {donorTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  { label: 'Total Donations', val: myDonations.length },
                  {
                    label: 'Food Rescued (kg)',
                    val: Math.round(myDonations.reduce((s, d) => s + d.quantityKg, 0)),
                  },
                  {
                    label: 'Active Listings',
                    val: myDonations.filter((d) => d.status === 'Available').length,
                  },
                  {
                    label: 'Pending Requests',
                    val: requests.filter((r) => r.status === 'Pending').length,
                  },
                  { label: 'Reward Points', val: profile?.points ?? 2480 },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white border border-[#202A25]/10 rounded-2xl p-4"
                  >
                    <p className="font-mono-data tabular-nums text-2xl font-bold text-[#176B45]">
                      {kpi.val}
                    </p>
                    <p className="text-xs text-[#202A25]/65 mt-1">{kpi.label}</p>
                  </div>
                ))}
              </div>

              {/* Monthly Impact Chart */}
              <div className="bg-white border border-[#202A25]/10 rounded-2xl p-6">
                <h3 className="font-display text-base font-bold text-[#202A25] mb-4">
                  Monthly Redistribution Impact
                </h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={MONTHLY_IMPACT_SERIES}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="meals"
                        name="Meals Rescued"
                        stroke="#176B45"
                        fill="#E8F5EC"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Active Listings & AI Match */}
              <div className="bg-white border border-[#202A25]/10 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-[#202A25]">
                    Your Surplus Listings & Smart Receiver Matches
                  </h3>
                  <button
                    type="button"
                    onClick={() => setDonorTab('create')}
                    className="px-4 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold"
                  >
                    + New Donation
                  </button>
                </div>

                <div className="divide-y divide-[#202A25]/10">
                  {myDonations.map((don) => {
                    const matched = aiMatchesByDonation[don.id];
                    return (
                      <div key={don.id} className="py-4 space-y-3">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 text-xs text-[#202A25]/60">
                              <span className="font-mono-data text-[#176B45] font-semibold">
                                {don.trackingId}
                              </span>
                              <span>·</span>
                              <span>{don.status}</span>
                              <span>·</span>
                              <span>{don.servings} servings</span>
                              {don.isDemoSample && <span>· Sample</span>}
                            </div>
                            <h4 className="font-display text-base font-bold text-[#202A25] mt-0.5">
                              {don.foodName}
                            </h4>
                            <p className="text-xs text-[#202A25]/65">
                              {don.areaLabel} · {don.storageCondition}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={matchingId === don.id}
                              onClick={() => runSmartMatch(don)}
                              className="px-3.5 py-2 rounded-xl bg-[#E8F5EC] text-[#176B45] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#d5ecdc]"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              {matchingId === don.id ? 'Matching...' : 'Run AI Match'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTrackingId(don.trackingId);
                                setRoute('tracker');
                              }}
                              className="px-3.5 py-2 rounded-xl border border-[#202A25]/15 text-xs font-semibold"
                            >
                              Track
                            </button>
                            {don.status === 'Available' && (
                              <button
                                type="button"
                                onClick={() => cancelDonation(don.id)}
                                className="px-3 py-2 rounded-xl text-xs font-semibold text-red-700 hover:bg-red-50"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </div>

                        {matched && (
                          <div className="bg-[#FFF9EF] border border-[#176B45]/15 rounded-xl p-4 space-y-2">
                            <p className="text-xs font-semibold text-[#176B45]">
                              {matched.engine} — Recommended Receiver Split
                            </p>
                            <div className="grid sm:grid-cols-2 gap-3">
                              {matched.list.map((rec) => (
                                <div
                                  key={rec.receiverId}
                                  className="bg-white border border-[#202A25]/10 rounded-lg p-3 flex items-center justify-between gap-2 text-xs"
                                >
                                  <div>
                                    <p className="font-bold text-[#202A25]">{rec.receiverName}</p>
                                    <p className="text-[#202A25]/65">
                                      {rec.matchPercentage}% match · {rec.distanceKm} km · Allocate{' '}
                                      {rec.allocatedMeals} meals
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateDonationStatus(don.id, 'Accepted', {
                                        receiverName: rec.receiverName,
                                      })
                                    }
                                    className="px-3 py-1.5 rounded-lg bg-[#176B45] text-white font-semibold shrink-0"
                                  >
                                    Assign
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Incoming Requests */}
              {requests.length > 0 && (
                <div className="bg-white border border-[#202A25]/10 rounded-2xl p-6">
                  <h3 className="font-display text-base font-bold text-[#202A25] mb-3">
                    Incoming Food Requests
                  </h3>
                  <div className="divide-y divide-[#202A25]/10">
                    {requests.map((r) => (
                      <div
                        key={r.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-[#202A25]">
                            {r.requesterDisplay} · {r.requestedServings} servings
                          </p>
                          <p className="text-xs text-[#202A25]/65">
                            Status: {r.status} {r.notes ? `· "${r.notes}"` : ''}
                          </p>
                        </div>
                        {r.status === 'Pending' && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => respondToRequest(r.id, 'Accepted')}
                              className="px-3.5 py-1.5 rounded-lg bg-[#176B45] text-white text-xs font-semibold"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => respondToRequest(r.id, 'Rejected')}
                              className="px-3.5 py-1.5 rounded-lg border border-[#202A25]/15 text-xs font-semibold"
                            >
                              Decline
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* RECEIVER DASHBOARD (NGO & INDIVIDUAL) */}
      {isReceiverRole && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-white border border-[#202A25]/10 rounded-2xl p-5">
              <p className="font-mono-data text-2xl font-bold text-[#176B45] tabular-nums">
                {donations.filter((d) => d.status === 'Available').length}
              </p>
              <p className="text-xs text-[#202A25]/65 mt-1">Available Donations Nearby</p>
            </div>
            <div className="bg-white border border-[#202A25]/10 rounded-2xl p-5">
              <p className="font-mono-data text-2xl font-bold text-[#176B45] tabular-nums">
                {requests.length}
              </p>
              <p className="text-xs text-[#202A25]/65 mt-1">Your Submitted Requests</p>
            </div>
            <div className="bg-white border border-[#202A25]/10 rounded-2xl p-5">
              <p className="font-mono-data text-2xl font-bold text-[#176B45] tabular-nums">
                {donations.filter((d) => d.status === 'Delivered').length}
              </p>
              <p className="text-xs text-[#202A25]/65 mt-1">Deliveries Awaiting Verification</p>
            </div>
          </div>

          <div className="bg-white border border-[#202A25]/10 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#202A25]">
                  Active Deliveries & Pickup Instructions
                </h2>
                <p className="text-xs text-[#202A25]/65">
                  Confirm receipt only after physically inspecting delivered meals.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoute('explore')}
                className="px-4 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold"
              >
                Find Food & Request Anonymously
              </button>
            </div>

            <div className="divide-y divide-[#202A25]/10">
              {donations
                .filter((d) => ['Requested', 'Accepted', 'Volunteer Assigned', 'Collected', 'Delivered'].includes(d.status))
                .map((d) => (
                  <div
                    key={d.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs text-[#176B45] font-semibold">
                        {d.trackingId} · {d.status}
                      </p>
                      <p className="font-bold text-[#202A25]">{d.foodName}</p>
                      <p className="text-xs text-[#202A25]/65">
                        Pickup: {d.areaLabel} · {d.specialInstructions || 'Standard intake'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTrackingId(d.trackingId);
                          setRoute('tracker');
                        }}
                        className="px-3.5 py-2 rounded-xl border border-[#202A25]/15 text-xs font-semibold"
                      >
                        View Tracker
                      </button>
                      {d.status === 'Delivered' && (
                        <button
                          type="button"
                          onClick={() => updateDonationStatus(d.id, 'Delivery Verified')}
                          className="px-3.5 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold"
                        >
                          Verify Receipt
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* VOLUNTEER DASHBOARD */}
      {isVolunteerRole && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-white border border-[#202A25]/10 rounded-2xl p-5">
              <p className="font-mono-data text-2xl font-bold text-[#176B45] tabular-nums">
                {donations.filter((d) => ['Available', 'Accepted', 'Requested'].includes(d.status)).length}
              </p>
              <p className="text-xs text-[#202A25]/65 mt-1">Open Rescue Dispatches</p>
            </div>
            <div className="bg-white border border-[#202A25]/10 rounded-2xl p-5">
              <p className="font-mono-data text-2xl font-bold text-[#176B45] tabular-nums">
                {profile?.deliveriesCompleted ?? 12}
              </p>
              <p className="text-xs text-[#202A25]/65 mt-1">Completed Volunteer Rescues</p>
            </div>
            <div className="bg-white border border-[#202A25]/10 rounded-2xl p-5 flex items-center justify-between">
              <div>
                <p className="font-mono-data text-2xl font-bold text-[#176B45] tabular-nums">
                  {profile?.points ?? 1960}
                </p>
                <p className="text-xs text-[#202A25]/65 mt-1">Earned Rescue Points</p>
              </div>
              <Award className="w-7 h-7 text-[#F4A340]" />
            </div>
          </div>

          <div className="bg-white border border-[#202A25]/10 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#202A25]">
                Volunteer Rescue Queue & Route Handoff
              </h2>
              <button
                type="button"
                onClick={() => setRoute('map')}
                className="px-4 py-2 rounded-xl bg-[#E8F5EC] text-[#176B45] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Truck className="w-4 h-4" /> Open Route Map
              </button>
            </div>

            <div className="divide-y divide-[#202A25]/10">
              {donations
                .filter((d) => !['Cancelled', 'Expired', 'Delivery Verified'].includes(d.status))
                .map((d) => (
                  <div key={d.id} className="py-4 space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-[#176B45]">
                          {d.trackingId} · {d.status} · {d.distanceKm ?? 2.0} km
                        </p>
                        <h3 className="font-bold text-[#202A25]">{d.foodName}</h3>
                        <p className="text-xs text-[#202A25]/65">
                          Pickup: {d.areaLabel} → Dropoff: {d.acceptedReceiverName || 'Nearest Matched NGO'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {['Available', 'Requested', 'Accepted'].includes(d.status) && (
                          <button
                            type="button"
                            onClick={() => updateDonationStatus(d.id, 'Volunteer Assigned')}
                            className="px-4 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold"
                          >
                            Accept Rescue Task
                          </button>
                        )}
                        {d.status === 'Volunteer Assigned' && (
                          <button
                            type="button"
                            onClick={() => updateDonationStatus(d.id, 'Collected')}
                            className="px-4 py-2 rounded-xl bg-[#F4A340] text-[#202A25] text-xs font-bold"
                          >
                            Confirm Food Collected
                          </button>
                        )}
                        {d.status === 'Collected' && (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              placeholder="Delivery proof note (e.g. handed to NGO lead)"
                              value={proofDraftById[d.id] || ''}
                              onChange={(e) =>
                                setProofDraftById((p) => ({ ...p, [d.id]: e.target.value }))
                              }
                              className="px-3 py-2 rounded-xl border border-[#202A25]/15 text-xs w-56"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const note = (proofDraftById[d.id] || '').trim();
                                if (!note) {
                                  addToast('error', 'Enter a short delivery proof note first.');
                                  return;
                                }
                                updateDonationStatus(d.id, 'Delivered', { proofNote: note });
                              }}
                              className="px-4 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold"
                            >
                              Submit Delivery Proof
                            </button>
                          </div>
                        )}
                        {d.status === 'Delivered' && (
                          <span className="text-xs font-semibold text-[#176B45]">
                            Awaiting Receiver Verification
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ADMINISTRATOR DASHBOARD */}
      {isAdminView && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#202A25]/10 rounded-2xl p-5">
              <p className="font-mono-data text-2xl font-bold text-[#176B45] tabular-nums">
                {leaderboard.length}
              </p>
              <p className="text-xs text-[#202A25]/65 mt-1">Active Registered Accounts</p>
            </div>
            <div className="bg-white border border-[#202A25]/10 rounded-2xl p-5">
              <p className="font-mono-data text-2xl font-bold text-[#176B45] tabular-nums">
                {donations.length}
              </p>
              <p className="text-xs text-[#202A25]/65 mt-1">Total Surplus Listings</p>
            </div>
            <div className="bg-white border border-[#202A25]/10 rounded-2xl p-5">
              <p className="font-mono-data text-2xl font-bold text-[#176B45] tabular-nums">
                {leaderboard.filter((u) => !u.verified).length}
              </p>
              <p className="text-xs text-[#202A25]/65 mt-1">Pending Org Verifications</p>
            </div>
            <div className="bg-white border border-[#202A25]/10 rounded-2xl p-5">
              <p className="font-mono-data text-2xl font-bold text-red-700 tabular-nums">
                {reports.filter((r) => r.status === 'Open').length}
              </p>
              <p className="text-xs text-[#202A25]/65 mt-1">Open Safety / Fraud Reports</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#202A25]/10 rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#202A25] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#176B45]" />
                User & Organization Verification
              </h2>
              <div className="divide-y divide-[#202A25]/10 max-h-80 overflow-y-auto">
                {leaderboard.map((u) => (
                  <div
                    key={u.uid}
                    className="py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#202A25]">
                        {u.displayName} {u.isDemoSample ? '(Sample)' : ''}
                      </p>
                      <p className="text-[#202A25]/60">
                        {ROLE_LABELS[u.role]} · {u.verified ? 'Verified' : 'Unverified'} ·{' '}
                        {u.suspended ? 'Suspended' : 'Active'}
                      </p>
                    </div>
                    {!u.isDemoSample && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => adminVerifyUser(u.uid, !u.verified)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#E8F5EC] text-[#176B45] font-semibold"
                        >
                          {u.verified ? 'Revoke' : 'Verify'}
                        </button>
                        <button
                          type="button"
                          onClick={() => adminSuspendUser(u.uid, !u.suspended)}
                          className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 font-semibold"
                        >
                          {u.suspended ? 'Restore' : 'Suspend'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#202A25]/10 rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#202A25] flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-[#F4A340]" />
                Safety & Compliance Reports
              </h2>
              <div className="divide-y divide-[#202A25]/10">
                {reports.map((rep) => (
                  <div key={rep.id} className="py-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#202A25]">{rep.reason}</span>
                      <span className="font-semibold text-[#176B45]">{rep.status}</span>
                    </div>
                    <p className="text-[#202A25]/70">{rep.details}</p>
                    {rep.status === 'Open' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => adminResolveReport(rep.id, 'Resolved')}
                          className="px-3 py-1.5 rounded-lg bg-[#176B45] text-white font-semibold inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                        </button>
                        <button
                          type="button"
                          onClick={() => adminResolveReport(rep.id, 'Dismissed')}
                          className="px-3 py-1.5 rounded-lg border border-[#202A25]/15 font-semibold"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
