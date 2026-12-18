import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  EyeOff,
  MapPin,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useFoodLoop } from '../context/FoodLoopContext';
import { AI_MATCH_CANDIDATES } from '../data/sampleData';
import type { AIMatchRecommendation, FoodCategory, FoodDonation } from '../types/foodloop';
import { FoodImage } from './FoodImage';

const CATEGORIES: Array<'All' | FoodCategory> = [
  'All',
  'Cooked Meals',
  'Bakery & Bread',
  'Fresh Produce',
  'Packaged Pantry',
  'Dairy & Beverages',
  'Animal-Safe Surplus',
];

export function ExploreFoodPage() {
  const {
    donations,
    requestDonation,
    submitReport,
    setSelectedTrackingId,
    setRoute,
    addToast,
  } = useFoodLoop();

  const [searchQuery, setSearchQuery] = useState('');
  const [dietFilter, setDietFilter] = useState<'All' | 'Vegetarian' | 'Vegan' | 'Non-Vegetarian'>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | FoodCategory>('All');
  const [minServings, setMinServings] = useState(0);
  const [maxDistance, setMaxDistance] = useState(15);

  const [requestTarget, setRequestTarget] = useState<FoodDonation | null>(null);
  const [reqServings, setReqServings] = useState(10);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [reqNotes, setReqNotes] = useState('');

  const [matchTarget, setMatchTarget] = useState<FoodDonation | null>(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchEngineLabel, setMatchEngineLabel] = useState('');
  const [matchResults, setMatchResults] = useState<AIMatchRecommendation[]>([]);

  const filtered = useMemo(() => {
    return donations.filter((d) => {
      if (d.status === 'Cancelled') return false;
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const hay = `${d.foodName} ${d.donorName} ${d.areaLabel} ${d.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (dietFilter !== 'All' && d.dietaryType !== dietFilter) return false;
      if (categoryFilter !== 'All' && d.category !== categoryFilter) return false;
      if (d.servings < minServings) return false;
      if ((d.distanceKm ?? 2) > maxDistance) return false;
      return true;
    });
  }, [donations, searchQuery, dietFilter, categoryFilter, minServings, maxDistance]);

  const handleOpenMatch = async (don: FoodDonation) => {
    setMatchTarget(don);
    setMatchLoading(true);
    setMatchResults([]);
    try {
      const res = await fetch('/api/ai/match-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          donation: don,
          candidates: AI_MATCH_CANDIDATES,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast('error', data.error || 'Matching blocked by food safety check.');
        setMatchTarget(null);
        return;
      }
      setMatchEngineLabel(data.engine);
      setMatchResults(data.recommendations || []);
    } catch {
      addToast('error', 'Unable to reach smart matching server.');
    } finally {
      setMatchLoading(false);
    }
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTarget) return;
    await requestDonation({
      donation: requestTarget,
      requestedServings: reqServings,
      isAnonymousRequest: isAnonymous,
      notes: reqNotes,
    });
    setRequestTarget(null);
    setReqNotes('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#202A25] tracking-tight">
            Explore Surplus Food Nearby
          </h1>
          <p className="text-sm text-[#202A25]/70 mt-1.5">
            Filter verified surplus meals, check allergens and urgency alerts, or place a dignified anonymous request.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRoute('map')}
          className="px-4 py-2.5 rounded-xl bg-[#E8F5EC] text-[#176B45] text-xs font-semibold hover:bg-[#d5ecdc] transition-colors inline-flex items-center gap-2 self-start md:self-auto"
        >
          <MapPin className="w-4 h-4" />
          Open Interactive Map
        </button>
      </div>

      {/* Filters Panel */}
      <div className="bg-white border border-[#202A25]/10 rounded-2xl p-5 space-y-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#202A25]/45 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search food, donor, or area..."
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm focus:outline-none focus:border-[#176B45]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | FoodCategory)}
            className="px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm bg-white focus:outline-none focus:border-[#176B45]"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Food Categories' : c}
              </option>
            ))}
          </select>

          <select
            value={minServings}
            onChange={(e) => setMinServings(Number(e.target.value))}
            className="px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm bg-white focus:outline-none focus:border-[#176B45]"
          >
            <option value={0}>Any Quantity</option>
            <option value={10}>10+ servings</option>
            <option value={25}>25+ servings</option>
            <option value={50}>50+ servings</option>
          </select>

          <div className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl border border-[#202A25]/15 text-xs">
            <span className="text-[#202A25]/70 whitespace-nowrap">Max Distance:</span>
            <input
              type="range"
              min={1}
              max={20}
              value={maxDistance}
              onChange={(e) => setMaxDistance(Number(e.target.value))}
              className="w-full accent-[#176B45]"
            />
            <span className="font-mono-data tabular-nums font-semibold text-[#176B45] shrink-0">
              {maxDistance} km
            </span>
          </div>
        </div>

        {/* Dietary Segmented Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-[#FFF9EF] rounded-xl border border-[#202A25]/10">
            {(['All', 'Vegetarian', 'Vegan', 'Non-Vegetarian'] as const).map((diet) => (
              <button
                key={diet}
                type="button"
                onClick={() => setDietFilter(diet)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  dietFilter === diet
                    ? 'bg-[#176B45] text-white'
                    : 'text-[#202A25]/70 hover:text-[#202A25]'
                }`}
              >
                {diet}
              </button>
            ))}
          </div>
          <p className="text-xs text-[#202A25]/60 tabular-nums">
            Showing {filtered.length} listing{filtered.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#202A25]/10 rounded-2xl p-12 text-center">
          <h3 className="font-display text-lg font-bold text-[#202A25]">No surplus listings match these filters</h3>
          <p className="text-sm text-[#202A25]/65 mt-1 mb-5">
            Try widening your distance radius or switching dietary filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setDietFilter('All');
              setCategoryFilter('All');
              setMinServings(0);
              setMaxDistance(15);
            }}
            className="px-5 py-2.5 rounded-xl bg-[#176B45] text-white text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => {
            const msRemaining = Date.parse(item.deadlineTime) - Date.now();
            const isUrgent = msRemaining > 0 && msRemaining < 2 * 3600 * 1000;
            const deadlineLabel = new Date(item.deadlineTime).toLocaleString([], {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <article
                key={item.id}
                className="bg-white border border-[#202A25]/10 rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] bg-[#E8F5EC] overflow-hidden">
                    <FoodImage
                      src={item.imageUrl}
                      alt={item.foodName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#202A25]/65 mb-2">
                      <span>
                        {item.category} · {item.dietaryType}
                      </span>
                      <span
                        className={`font-semibold ${
                          isUrgent ? 'text-[#c97212]' : 'text-[#176B45]'
                        }`}
                      >
                        {isUrgent ? 'Urgent Pickup · ' : ''}
                        {item.status}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#202A25]">
                      {item.foodName}
                    </h3>
                    <p className="text-xs text-[#202A25]/65 mt-1">
                      {item.donorName} · {item.areaLabel}
                      {item.isDemoSample ? ' · Sample Data' : ' · Live Listing'}
                    </p>
                    <p className="text-sm text-[#202A25]/75 mt-3 line-clamp-2">{item.description}</p>

                    <div className="mt-4 pt-3 border-t border-[#202A25]/8 space-y-1.5 text-xs text-[#202A25]/75">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-[#176B45]" />
                          <strong className="tabular-nums">{item.servings} servings</strong> ({item.quantityKg} kg)
                        </span>
                        <span className="tabular-nums font-medium">{item.distanceKm ?? 1.8} km</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#F4A340]" />
                        <span>Use before {deadlineLabel} · {item.storageCondition}</span>
                      </div>
                      {item.allergens && (
                        <p className="text-[11px] text-[#202A25]/60">Allergens: {item.allergens}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={item.status !== 'Available'}
                      onClick={() => {
                        setRequestTarget(item);
                        setReqServings(Math.min(item.servings, 20));
                      }}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-[#176B45] text-white text-xs font-semibold hover:bg-[#125536] disabled:opacity-45 transition-colors"
                    >
                      {item.status === 'Available' ? 'Request Food' : item.status}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenMatch(item)}
                      className="py-2.5 px-3 rounded-xl bg-[#E8F5EC] text-[#176B45] text-xs font-semibold hover:bg-[#d5ecdc] inline-flex items-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      AI Match
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#202A25]/60 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTrackingId(item.trackingId);
                        setRoute('tracker');
                      }}
                      className="hover:text-[#176B45] font-mono-data"
                    >
                      Track {item.trackingId} →
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        submitReport({
                          targetType: 'donation',
                          targetId: item.id,
                          reason: 'Safety or accuracy review',
                          details: `User flagged listing "${item.foodName}" for moderator review.`,
                        })
                      }
                      className="inline-flex items-center gap-1 hover:text-red-600"
                    >
                      <AlertTriangle className="w-3 h-3" /> Report
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Dignified Request Modal */}
      {requestTarget && (
        <div className="fixed inset-0 z-[9000] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#202A25]">
                  Request "{requestTarget.foodName}"
                </h3>
                <p className="text-xs text-[#202A25]/65 mt-0.5">
                  Pickup at {requestTarget.areaLabel} · Max {requestTarget.servings} servings
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRequestTarget(null)}
                className="p-1 text-[#202A25]/50 hover:text-[#202A25]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
                  Servings Needed
                </label>
                <input
                  type="number"
                  min={1}
                  max={requestTarget.servings}
                  required
                  value={reqServings}
                  onChange={(e) => setReqServings(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm font-mono-data"
                />
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#E8F5EC]/70 border border-[#176B45]/15 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="mt-0.5 accent-[#176B45]"
                />
                <div className="text-xs">
                  <span className="font-semibold text-[#176B45] flex items-center gap-1.5">
                    <EyeOff className="w-3.5 h-3.5" /> Dignified Anonymous Request
                  </span>
                  <span className="text-[#202A25]/70 block mt-0.5">
                    Masks your personal name publicly as "Anonymous Neighbor" while sharing pickup confirmation securely.
                  </span>
                </div>
              </label>

              <div>
                <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
                  Pickup Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={reqNotes}
                  onChange={(e) => setReqNotes(e.target.value)}
                  placeholder="e.g. Sending insulated crates at 7:30 PM..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#202A25]/15 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRequestTarget(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#202A25]/70 hover:bg-[#FFF9EF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#176B45] text-white text-xs font-semibold hover:bg-[#125536]"
                >
                  Confirm Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Smart Food Matching Modal */}
      {matchTarget && (
        <div className="fixed inset-0 z-[9000] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl max-h-[88vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#202A25]">
                  AI Smart Food Matching — {matchTarget.foodName}
                </h3>
                <p className="text-xs text-[#202A25]/65 mt-0.5">
                  {matchTarget.servings} {matchTarget.dietaryType} servings · Safety verified ·{' '}
                  {matchEngineLabel || 'Evaluating eligible NGOs...'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMatchTarget(null)}
                className="p-1 text-[#202A25]/50 hover:text-[#202A25]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {matchLoading ? (
              <div className="space-y-3 py-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 rounded-xl bg-[#E8F5EC]/60 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {matchResults.map((rec) => (
                  <div
                    key={rec.receiverId}
                    className="border border-[#202A25]/12 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-[#176B45] font-semibold">
                        <span>{rec.receiverType}</span>
                        <span>·</span>
                        <span className="font-mono-data tabular-nums">{rec.matchPercentage}% match</span>
                        <span>·</span>
                        <span className="font-mono-data tabular-nums">{rec.distanceKm} km</span>
                      </div>
                      <h4 className="font-display text-base font-bold text-[#202A25]">
                        {rec.receiverName}
                      </h4>
                      <p className="text-xs text-[#202A25]/70">{rec.reason}</p>
                      <p className="text-[11px] text-[#202A25]/60">
                        Needs {rec.requiredQuantityMeals} meals · Recommended allocation:{' '}
                        <strong className="text-[#176B45]">{rec.allocatedMeals} servings</strong> ·{' '}
                        {rec.availability}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        addToast(
                          'success',
                          `Match accepted: ${rec.allocatedMeals} servings allocated to ${rec.receiverName}.`
                        );
                        setMatchTarget(null);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold hover:bg-[#125536] shrink-0"
                    >
                      Accept Match
                    </button>
                  </div>
                ))}
                <p className="text-[11px] text-[#202A25]/55 pt-2">
                  Safety rule: Recommendations run only on donor-verified listings within their consumption deadline.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
