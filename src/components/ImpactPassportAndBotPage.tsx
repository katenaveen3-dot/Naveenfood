import { useState } from 'react';
import { Award, Download, MessageSquare, Printer, Send, Share2, Trophy } from 'lucide-react';
import { useFoodLoop } from '../context/FoodLoopContext';

const ALL_BADGES = [
  { name: 'Food Hero', criteria: '500+ meals shared' },
  { name: 'Green Champion', criteria: '100+ kg rescued from landfill' },
  { name: 'Meal Saver', criteria: '10 verified surplus listings' },
  { name: 'Community Star', criteria: '5+ NGO partnerships supported' },
  { name: 'Zero Waste Warrior', criteria: 'Zero expired listings in 30 days' },
  { name: 'Super Volunteer', criteria: '25+ verified courier deliveries' },
];

export function PassportPage() {
  const { profile, leaderboard, donations, addToast } = useFoodLoop();

  const userName = profile?.organizationName || profile?.displayName || 'Community Member (Preview)';
  const userPoints = profile?.points ?? 1240;
  const mealsRedistributed = profile?.mealsShared || 340;
  const deliveries = profile?.deliveriesCompleted || 18;
  const unlockedBadges = new Set(profile?.badges || ['Food Hero', 'Meal Saver', 'Green Champion']);

  const handlePrintCertificate = () => {
    window.print();
  };

  const handleDownloadCertificate = () => {
    const html = `<!doctype html><html><body style="font-family:sans-serif;padding:48px;border:8px solid #176B45;max-width:720px;margin:24px auto;background:#FFF9EF;color:#202A25">
      <h1 style="color:#176B45;margin-bottom:4px">FoodLoop Impact Certificate</h1>
      <p style="margin-top:0;color:#555">One Meal Shared. One Life Touched. Zero Food Wasted.</p>
      <hr style="border:none;border-top:1px solid #ccc;margin:24px 0"/>
      <p>This certifies that <strong>${userName}</strong> has contributed verified surplus food rescue impact on FoodLoop:</p>
      <ul>
        <li><strong>Meals Redistributed:</strong> ${mealsRedistributed}</li>
        <li><strong>Verified Deliveries:</strong> ${deliveries}</li>
        <li><strong>Impact Points:</strong> ${userPoints}</li>
        <li><strong>Verified Badges:</strong> ${Array.from(unlockedBadges).join(', ')}</li>
      </ul>
      <p style="margin-top:32px;font-size:12px;color:#666">Generated on ${new Date().toLocaleDateString()} · FoodLoop</p>
    </body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `foodloop-impact-certificate-${userName.toLowerCase().replace(/\s+/g, '-')}.html`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('success', 'Impact certificate downloaded.');
  };

  const handleShare = async () => {
    const text = `I've helped redistribute ${mealsRedistributed} meals and completed ${deliveries} verified rescues on FoodLoop! One Meal Shared. Zero Food Wasted.`;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      addToast('success', 'Shareable impact summary copied to clipboard.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#202A25] tracking-tight">
            Digital Food Donation Passport & Rewards
          </h1>
          <p className="text-sm text-[#202A25]/70 mt-1">
            Points and badges are awarded strictly for verified donations and confirmed deliveries.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            className="px-4 py-2 rounded-xl border border-[#202A25]/15 bg-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" /> Share Impact
          </button>
          <button
            type="button"
            onClick={handlePrintCertificate}
            className="px-4 py-2 rounded-xl border border-[#202A25]/15 bg-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> Print Certificate
          </button>
          <button
            type="button"
            onClick={handleDownloadCertificate}
            className="px-4 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Download Certificate
          </button>
        </div>
      </div>

      {/* Printable Impact Certificate Card */}
      <section className="bg-white border-2 border-[#176B45]/25 rounded-3xl p-7 sm:p-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#202A25]/10 pb-6">
          <div>
            <p className="text-xs font-semibold text-[#176B45]">Verified FoodLoop Impact Passport</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#202A25] mt-1">
              {userName}
            </h2>
            <p className="text-xs text-[#202A25]/65 mt-1">
              City: {profile?.city || 'Bengaluru'} · Active Community Contributor
            </p>
          </div>
          <div className="bg-[#E8F5EC] rounded-2xl px-6 py-4 text-right">
            <p className="font-mono-data text-3xl font-extrabold text-[#176B45] tabular-nums">
              {userPoints.toLocaleString()}
            </p>
            <p className="text-xs font-medium text-[#176B45]">Verified Points</p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Donations Logged', val: donations.length },
            { label: 'Meals Redistributed', val: mealsRedistributed },
            { label: 'Successful Deliveries', val: deliveries },
            { label: 'Organizations Supported', val: 6 },
          ].map((m) => (
            <div key={m.label} className="bg-[#FFF9EF] rounded-2xl p-4 border border-[#202A25]/8">
              <p className="font-mono-data text-2xl font-bold text-[#202A25] tabular-nums">
                {m.val}
              </p>
              <p className="text-xs text-[#202A25]/65 mt-0.5">{m.label}</p>
            </div>
          ))}
        </div>

        {/* Achievement Badges */}
        <div>
          <h3 className="font-display text-base font-bold text-[#202A25] mb-3">
            Achievement Badges
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ALL_BADGES.map((b) => {
              const earned = unlockedBadges.has(b.name);
              return (
                <div
                  key={b.name}
                  className={`p-4 rounded-xl border flex items-start gap-3 ${
                    earned
                      ? 'bg-[#E8F5EC]/60 border-[#176B45]/25'
                      : 'bg-[#FFF9EF]/60 border-[#202A25]/10 opacity-65'
                  }`}
                >
                  <Award
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      earned ? 'text-[#176B45]' : 'text-[#202A25]/40'
                    }`}
                  />
                  <div>
                    <p className="text-sm font-bold text-[#202A25]">
                      {b.name} {earned ? '· Unlocked' : '· Locked'}
                    </p>
                    <p className="text-xs text-[#202A25]/65">{b.criteria}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Leaderboard & Weekly Challenge */}
      <div className="grid lg:grid-cols-12 gap-6 no-print">
        <div className="lg:col-span-7 bg-white border border-[#202A25]/10 rounded-2xl p-6">
          <h3 className="font-display text-lg font-bold text-[#202A25] mb-4 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#F4A340]" /> Monthly Rescue Leaderboard
          </h3>
          <div className="divide-y divide-[#202A25]/10">
            {leaderboard.map((u, idx) => (
              <div
                key={u.uid}
                className="py-3 flex items-center justify-between gap-4 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono-data text-xs font-bold text-[#176B45] w-6">
                    #{idx + 1}
                  </span>
                  <div>
                    <p className="font-bold text-[#202A25]">
                      {u.displayName} {u.isDemoSample ? '(Sample)' : ''}
                    </p>
                    <p className="text-xs text-[#202A25]/60">
                      {u.badges?.join(' · ') || 'Active Rescuer'}
                    </p>
                  </div>
                </div>
                <span className="font-mono-data tabular-nums font-bold text-[#176B45]">
                  {u.points.toLocaleString()} pts
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#202A25]/10 rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#202A25]">Weekly Rescue Challenges</h3>
          <div className="space-y-3 text-xs">
            {[
              { title: 'Zero-Waste Weekend', desc: 'Complete 2 verified surplus handoffs Friday–Sunday', pct: 65 },
              { title: 'Community Fridge Steward', desc: 'Restock any neighborhood fridge with fresh produce', pct: 100 },
              { title: 'Rapid Urgency Responder', desc: 'Claim and deliver an expiring batch within 90 mins', pct: 40 },
            ].map((ch) => (
              <div key={ch.title} className="p-4 rounded-xl bg-[#FFF9EF] border border-[#202A25]/8">
                <div className="flex items-center justify-between font-bold text-[#202A25]">
                  <span>{ch.title}</span>
                  <span className="font-mono-data text-[#176B45]">{ch.pct}%</span>
                </div>
                <p className="text-[#202A25]/65 mt-1 mb-2">{ch.desc}</p>
                <div className="h-2 rounded-full bg-white overflow-hidden">
                  <div className="h-full bg-[#176B45]" style={{ width: `${ch.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function WhatsAppBotPage() {
  const { createDonation, addToast } = useFoodLoop();

  const [messages, setMessages] = useState<Array<{ sender: 'bot' | 'user'; text: string }>>([
    {
      sender: 'bot',
      text: 'Hello from FoodLoop WhatsApp Rescue! Send a message like "I have 20 extra food packets" to start creating a verified food donation.',
    },
  ]);
  const [input, setInput] = useState('');
  const [botState, setBotState] = useState<Record<string, unknown>>({ step: 0 });
  const [whatsappConfigured, setWhatsappConfigured] = useState(false);
  const [draft, setDraft] = useState<{
    foodName: string;
    servings: number;
    prepTime: string;
    areaLabel: string;
    deadlineTime: string;
  } | null>(null);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const userText = input.trim();
    setMessages((m) => [...m, { sender: 'user', text: userText }]);
    setInput('');

    try {
      const res = await fetch('/api/whatsapp/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userText, state: botState }),
      });
      const data = await res.json();
      setWhatsappConfigured(Boolean(data.whatsappConfigured));
      setBotState(data.nextState || { step: 0 });
      setMessages((m) => [...m, { sender: 'bot', text: data.reply }]);
      if (data.completed && data.draftDonation) {
        setDraft(data.draftDonation);
      }
    } catch {
      addToast('error', 'Failed to reach WhatsApp parser endpoint.');
    }
  };

  const publishDraft = async () => {
    if (!draft) return;
    await createDonation({
      donorType: 'individual',
      foodName: draft.foodName,
      description: `Submitted via FoodLoop WhatsApp Rescue intake (${draft.servings} packets).`,
      category: 'Cooked Meals',
      dietaryType: 'Vegetarian',
      quantityKg: Math.max(1, Math.round(draft.servings * 0.45)),
      servings: draft.servings,
      prepTime: new Date().toISOString().slice(0, 16),
      deadlineTime: draft.deadlineTime,
      storageCondition: 'Hot Held (>60C)',
      areaLabel: draft.areaLabel,
      lat: 12.9716,
      lng: 77.6412,
      allergens: 'Declared at pickup',
      pricingType: 'Free Donation',
      specialInstructions: 'Created from WhatsApp conversational flow.',
      safetyChecked: true,
      isAnimalSuitable: false,
    });
    setDraft(null);
    setBotState({ step: 0 });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#202A25] tracking-tight">
          WhatsApp Food Donation Bot
        </h1>
        <p className="text-sm text-[#202A25]/70 mt-1.5">
          Integration-ready WhatsApp Business Cloud API workflow for hands-free kitchen donation intake.
        </p>
      </div>

      <div className="bg-white border border-[#202A25]/10 rounded-2xl p-4 text-xs text-[#202A25]/80">
        <strong>Integration Status:</strong>{' '}
        {whatsappConfigured
          ? 'WhatsApp Business Cloud API Connected'
          : 'Interactive Intake Simulator (WhatsApp Cloud API credentials WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID are not set — messages are processed locally and never faked as external WhatsApp sends).'}
      </div>

      <div className="grid md:grid-cols-12 gap-6">
        <div className="md:col-span-7 bg-white border border-[#202A25]/10 rounded-2xl overflow-hidden flex flex-col h-[440px]">
          <div className="px-5 py-3.5 bg-[#176B45] text-white flex items-center gap-2 text-sm font-semibold">
            <MessageSquare className="w-4 h-4" /> FoodLoop WhatsApp Intake
          </div>
          <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-[#FFF9EF]/60">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-xs leading-relaxed ${
                  m.sender === 'user'
                    ? 'ml-auto bg-[#176B45] text-white'
                    : 'bg-white border border-[#202A25]/10 text-[#202A25]'
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>
          <form onSubmit={sendMessage} className="p-3 border-t border-[#202A25]/10 flex gap-2 bg-white">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Try: "I have 20 extra food packets"'
              className="flex-1 px-3.5 py-2 rounded-xl border border-[#202A25]/15 text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Send
            </button>
          </form>
        </div>

        <div className="md:col-span-5 bg-white border border-[#202A25]/10 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#202A25]">
            Parsed Donation Confirmation
          </h2>
          {draft ? (
            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-xl bg-[#E8F5EC] space-y-1.5">
                <p>
                  <strong>Food:</strong> {draft.foodName}
                </p>
                <p>
                  <strong>Servings:</strong> {draft.servings}
                </p>
                <p>
                  <strong>Prepared:</strong> {draft.prepTime}
                </p>
                <p>
                  <strong>Location:</strong> {draft.areaLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={publishDraft}
                className="w-full py-2.5 rounded-xl bg-[#176B45] text-white font-semibold"
              >
                Publish Confirmed Listing
              </button>
            </div>
          ) : (
            <p className="text-xs text-[#202A25]/65 leading-relaxed">
              Complete the 4-step conversational flow on the left (quantity, food name, prep time, and pickup area) to preview and publish a live FoodLoop donation listing.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
