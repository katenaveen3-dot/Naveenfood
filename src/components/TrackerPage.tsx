import { useState } from 'react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, Clock, Search, ShieldCheck, Truck } from 'lucide-react';
import { useFoodLoop } from '../context/FoodLoopContext';
import type { TrackingStage } from '../types/foodloop';

const STAGES: TrackingStage[] = [
  'Food Listed',
  'Request Accepted',
  'Volunteer Assigned',
  'Food Collected',
  'Food Delivered',
  'Delivery Verified',
];

export function TrackerPage() {
  const {
    donations,
    trackingByCode,
    selectedTrackingId,
    setSelectedTrackingId,
    updateDonationStatus,
    addToast,
  } = useFoodLoop();

  const [lookupInput, setLookupInput] = useState(selectedTrackingId);
  const [proofNote, setProofNote] = useState('');

  const activeDonation =
    donations.find((d) => d.trackingId.toLowerCase() === selectedTrackingId.toLowerCase()) ||
    donations[0];

  const events = activeDonation ? trackingByCode[activeDonation.trackingId] || [] : [];
  const completedStages = new Set(events.map((e) => e.stage));
  // Ensure earlier stages highlight appropriately based on current status
  const statusStageIndex: Record<string, number> = {
    Available: 0,
    Requested: 0,
    Accepted: 1,
    'Volunteer Assigned': 2,
    Collected: 3,
    Delivered: 4,
    'Delivery Verified': 5,
  };
  const currentIdx = activeDonation ? statusStageIndex[activeDonation.status] ?? 0 : 0;

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const match = donations.find(
      (d) => d.trackingId.toLowerCase() === lookupInput.trim().toLowerCase()
    );
    if (!match) {
      addToast('error', `No donation found with tracking ID "${lookupInput}".`);
      return;
    }
    setSelectedTrackingId(match.trackingId);
  };

  if (!activeDonation) return null;

  const qrPayload = JSON.stringify({
    trackingId: activeDonation.trackingId,
    foodName: activeDonation.foodName,
    servings: activeDonation.servings,
    status: activeDonation.status,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#202A25] tracking-tight">
            Food Rescue Live Tracker
          </h1>
          <p className="text-sm text-[#202A25]/70 mt-1">
            Verify chain-of-custody stages from surplus listing to confirmed receiver delivery with QR verification.
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#202A25]/45 absolute left-3 top-2.5" />
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="e.g. FL-2026-841"
              className="pl-9 pr-3 py-2 rounded-xl border border-[#202A25]/15 text-xs font-mono-data bg-white w-48"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold"
          >
            Track ID
          </button>
        </form>
      </div>

      {/* Quick Select Tracking Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {donations.slice(0, 6).map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => {
              setSelectedTrackingId(d.trackingId);
              setLookupInput(d.trackingId);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono-data font-medium transition-colors ${
              activeDonation.trackingId === d.trackingId
                ? 'bg-[#176B45] text-white'
                : 'bg-white border border-[#202A25]/12 text-[#202A25]/75 hover:bg-[#E8F5EC]'
            }`}
          >
            {d.trackingId} · {d.status}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Animated 6-Stage Timeline */}
        <div className="lg:col-span-8 bg-white border border-[#202A25]/10 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-[#202A25]/10">
            <div>
              <p className="font-mono-data text-xs font-semibold text-[#176B45]">
                {activeDonation.trackingId}
              </p>
              <h2 className="font-display text-xl font-bold text-[#202A25] mt-0.5">
                {activeDonation.foodName}
              </h2>
              <p className="text-xs text-[#202A25]/65 mt-0.5">
                {activeDonation.donorName} → {activeDonation.acceptedReceiverName || 'Pending Match'} ·{' '}
                {activeDonation.servings} servings
              </p>
            </div>
            <span className="text-xs font-semibold text-[#176B45] bg-[#E8F5EC] px-3 py-1.5 rounded-lg self-start sm:self-auto">
              Stage: {activeDonation.status}
            </span>
          </div>

          <div className="space-y-4">
            {STAGES.map((stage, idx) => {
              const reached = idx <= currentIdx || completedStages.has(stage);
              const matchingEvent = events.find((e) => e.stage === stage);

              return (
                <motion.div
                  key={stage}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.04 }}
                  className="flex items-start gap-4"
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      reached
                        ? 'bg-[#176B45] text-white'
                        : 'bg-[#FFF9EF] border border-[#202A25]/15 text-[#202A25]/40'
                    }`}
                  >
                    {reached ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-3.5 h-3.5" />}
                  </div>
                  <div className="flex-1 pb-4 border-b border-[#202A25]/8 last:border-none">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-sm font-bold ${
                          reached ? 'text-[#202A25]' : 'text-[#202A25]/45'
                        }`}
                      >
                        {stage}
                      </p>
                      {matchingEvent?.timestampLabel && (
                        <span className="text-[11px] font-mono-data text-[#202A25]/55">
                          {matchingEvent.timestampLabel}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#202A25]/65 mt-0.5">
                      {matchingEvent?.note ||
                        (reached ? 'Stage completed.' : 'Waiting for preceding stage verification.')}
                    </p>
                    {matchingEvent?.proofNote && (
                      <p className="text-xs text-[#176B45] mt-1 font-medium">
                        Delivery proof: {matchingEvent.proofNote}
                      </p>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Interactive Handoff Controls */}
          <div className="bg-[#FFF9EF] border border-[#202A25]/10 rounded-xl p-4 space-y-3">
            <p className="text-xs font-bold text-[#202A25]">
              Stage Transition & Delivery Verification Controls
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {['Available', 'Requested', 'Accepted'].includes(activeDonation.status) && (
                <button
                  type="button"
                  onClick={() => updateDonationStatus(activeDonation.id, 'Volunteer Assigned')}
                  className="px-4 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Truck className="w-3.5 h-3.5" /> Assign Volunteer
                </button>
              )}
              {activeDonation.status === 'Volunteer Assigned' && (
                <button
                  type="button"
                  onClick={() => updateDonationStatus(activeDonation.id, 'Collected')}
                  className="px-4 py-2 rounded-xl bg-[#F4A340] text-[#202A25] text-xs font-bold"
                >
                  Scan QR & Mark Collected
                </button>
              )}
              {activeDonation.status === 'Collected' && (
                <div className="flex flex-wrap items-center gap-2 w-full">
                  <input
                    type="text"
                    placeholder="Enter volunteer delivery proof (photo/receiver sign-off note)"
                    value={proofNote}
                    onChange={(e) => setProofNote(e.target.value)}
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-[#202A25]/15 text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!proofNote.trim()) {
                        addToast('error', 'Delivery proof note is required before marking delivered.');
                        return;
                      }
                      updateDonationStatus(activeDonation.id, 'Delivered', { proofNote });
                      setProofNote('');
                    }}
                    className="px-4 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold"
                  >
                    Mark Food Delivered
                  </button>
                </div>
              )}
              {activeDonation.status === 'Delivered' && (
                <button
                  type="button"
                  onClick={() => updateDonationStatus(activeDonation.id, 'Delivery Verified')}
                  className="px-4 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" /> Receiver: Verify Delivery Complete
                </button>
              )}
              {activeDonation.status === 'Delivery Verified' && (
                <p className="text-xs font-semibold text-[#176B45]">
                  Delivery verified by authorized recipient. Rescue points awarded.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* QR Code Verification Card */}
        <div className="lg:col-span-4 bg-white border border-[#202A25]/10 rounded-2xl p-6 flex flex-col items-center text-center justify-between space-y-5">
          <div>
            <h3 className="font-display text-lg font-bold text-[#202A25]">
              QR Pickup & Delivery Pass
            </h3>
            <p className="text-xs text-[#202A25]/65 mt-1">
              Scan at donor pickup and receiver dropoff to authenticate chain-of-custody.
            </p>
          </div>

          <div className="p-5 bg-[#FFF9EF] border border-[#202A25]/10 rounded-2xl">
            <QRCodeSVG value={qrPayload} size={184} fgColor="#176B45" bgColor="#FFF9EF" />
          </div>

          <div className="w-full text-left bg-[#E8F5EC]/60 rounded-xl p-4 text-xs space-y-1">
            <p>
              <strong>Tracking ID:</strong>{' '}
              <span className="font-mono-data">{activeDonation.trackingId}</span>
            </p>
            <p>
              <strong>Pickup Area:</strong> {activeDonation.areaLabel}
            </p>
            <p>
              <strong>Volunteer:</strong> {activeDonation.assignedVolunteerName || 'Unassigned'}
            </p>
            <p>
              <strong>Safety:</strong> {activeDonation.storageCondition}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
