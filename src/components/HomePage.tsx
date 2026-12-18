import { useEffect, useState } from 'react';
import { ArrowRight, Clock, MapPin, ShieldCheck, Truck, Users } from 'lucide-react';
import { useFoodLoop } from '../context/FoodLoopContext';
import { FOODLOOP_IMAGES, SAMPLE_TESTIMONIALS } from '../data/sampleData';
import { FoodImage } from './FoodImage';

function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let frame = 0;
    const totalFrames = 24;
    const timer = setInterval(() => {
      frame += 1;
      const progress = Math.min(1, frame / totalFrames);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (frame >= totalFrames) clearInterval(timer);
    }, 28);
    return () => clearInterval(timer);
  }, [target]);

  return (
    <span className="font-mono-data tabular-nums">
      {value.toLocaleString()}
      {suffix}
    </span>
  );
}

export function HomePage() {
  const {
    donations,
    leaderboard,
    setRoute,
    setPreviewRole,
    setSelectedTrackingId,
    loadingData,
  } = useFoodLoop();

  const totalServings = donations.reduce((sum, d) => sum + (d.servings || 0), 0);
  const totalKg = Math.round(donations.reduce((sum, d) => sum + (d.quantityKg || 0), 0));
  const featured = donations.slice(0, 3);

  return (
    <div className="space-y-20 pb-10">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-[#202A25]/10 rounded-3xl p-7 sm:p-10">
            <div>
              <p className="text-xs font-semibold text-[#176B45] tracking-wide mb-4">
                One Meal Shared · One Life Touched · Zero Food Wasted
              </p>
              <h1
                className="font-display font-extrabold text-[#202A25] tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', textWrap: 'balance' }}
              >
                Good Food Deserves a Better Destination.
              </h1>
              <p className="text-base sm:text-lg text-[#202A25]/75 mt-5 leading-relaxed max-w-xl">
                Connect surplus food with people who need it. Share meals, rescue food, support
                communities, and help build a zero-waste future.
              </p>
            </div>

            <div className="mt-8 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setRoute('donate')}
                  className="px-6 py-3 rounded-xl bg-[#176B45] text-white text-sm font-semibold hover:bg-[#125536] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Donate Food
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('explore')}
                  className="px-5 py-3 rounded-xl bg-[#E8F5EC] text-[#176B45] text-sm font-semibold hover:bg-[#d5ecdc] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Find Free Food
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewRole('volunteer');
                    setRoute('dashboards');
                  }}
                  className="px-5 py-3 rounded-xl border border-[#202A25]/15 text-[#202A25] text-sm font-semibold hover:bg-[#FFF9EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Become a Volunteer
                </button>
              </div>
              <p className="text-xs text-[#202A25]/60">
                Don't Waste Food. Create Hope. Live matching across NGOs, community fridges, and animal shelters.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-3xl overflow-hidden border border-[#202A25]/10 bg-[#E8F5EC] min-h-[300px]">
            <FoodImage
              src={FOODLOOP_IMAGES.hero}
              alt="FoodLoop volunteers packing fresh bread and organic produce for community rescue"
              className="w-full h-full lg:h-full object-cover"
            />
          </div>
        </div>

        {/* Full-Width 4-Column KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          {[
            { label: 'Meals Shared', val: 14820 + totalServings, suffix: '+' },
            { label: 'Active Food Donors', val: 342, suffix: '' },
            { label: 'Active Volunteers', val: 186, suffix: '' },
            { label: 'Partner NGOs & Shelters', val: 64, suffix: '' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white border border-[#202A25]/10 rounded-2xl px-6 py-5"
            >
              <p className="text-2xl sm:text-3xl font-bold text-[#176B45]">
                <AnimatedCounter target={stat.val} suffix={stat.suffix} />
              </p>
              <p className="text-xs sm:text-sm text-[#202A25]/65 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How FoodLoop Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#202A25] tracking-tight">
              How FoodLoop Works
            </h2>
            <p className="text-sm sm:text-base text-[#202A25]/70 mt-1.5">
              From kitchen surplus to verified community tables in four coordinated steps.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRoute('tracker')}
            className="text-sm font-semibold text-[#176B45] hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Inspect Live Rescue Tracker →
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              num: '01. Share',
              title: 'List Verified Surplus',
              desc: 'Restaurants, households, and event hosts upload meal counts, storage temperature, allergens, and pickup deadlines.',
            },
            {
              num: '02. Match',
              title: 'AI Receiver Routing',
              desc: 'Our smart matching engine evaluates capacity, diet, distance, and urgency on safety-checked listings only.',
            },
            {
              num: '03. Rescue',
              title: 'Volunteer Dispatch',
              desc: 'Nearby verified volunteers claim pickup routes on cargo bikes or vans with QR handoff codes.',
            },
            {
              num: '04. Deliver',
              title: 'Verified Impact',
              desc: 'Receivers confirm arrival and earn verified impact passport points for every meal redistributed.',
            },
          ].map((step) => (
            <div
              key={step.num}
              className="bg-white border border-[#202A25]/10 rounded-2xl p-6 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-mono-data font-semibold text-[#176B45] mb-3">{step.num}</p>
                <h3 className="font-display text-lg font-bold text-[#202A25]">{step.title}</h3>
                <p className="text-sm text-[#202A25]/70 mt-2 leading-relaxed">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Food Donations */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#202A25] tracking-tight">
              Featured Food Donations
            </h2>
            <p className="text-sm sm:text-base text-[#202A25]/70 mt-1.5">
              Safety-verified surplus listings ready for immediate pickup or NGO dispatch.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRoute('explore')}
            className="px-4 py-2 rounded-xl border border-[#202A25]/15 text-sm font-semibold text-[#202A25] hover:bg-white transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Explore All Donations
          </button>
        </div>

        {loadingData ? (
          <div className="grid md:grid-cols-3 gap-6">
            {[1, 2, 3].map((k) => (
              <div
                key={k}
                className="bg-white border border-[#202A25]/10 rounded-2xl h-96 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {featured.map((item) => {
              const deadlineFormatted = new Date(item.deadlineTime).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <article
                  key={item.id}
                  className="bg-white border border-[#202A25]/10 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#176B45]/40 transition-colors"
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
                      <div className="flex items-center justify-between gap-2 text-xs text-[#202A25]/60 mb-2">
                        <span>
                          {item.category} · {item.dietaryType}
                        </span>
                        <span className="font-semibold text-[#176B45]">
                          {item.status}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#202A25] leading-snug">
                        {item.foodName}
                      </h3>
                      <p className="text-xs text-[#202A25]/65 mt-1">
                        {item.donorName}
                        {item.isDemoSample ? ' · Sample Listing' : ''}
                      </p>

                      <div className="mt-4 pt-4 border-t border-[#202A25]/8 grid grid-cols-2 gap-2 text-xs text-[#202A25]/75">
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-[#176B45]" />
                          <span className="tabular-nums font-medium">{item.servings} servings ({item.quantityKg} kg)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#176B45]" />
                          <span className="tabular-nums">{item.distanceKm ?? 1.8} km away</span>
                        </div>
                        <div className="flex items-center gap-1.5 col-span-2">
                          <Clock className="w-3.5 h-3.5 text-[#F4A340]" />
                          <span className="tabular-nums">Collect before {deadlineFormatted}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setRoute('explore')}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-[#176B45] text-white text-xs font-semibold hover:bg-[#125536] transition-colors"
                    >
                      Request Food
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTrackingId(item.trackingId);
                        setRoute('tracker');
                      }}
                      className="py-2.5 px-3.5 rounded-xl border border-[#202A25]/15 text-xs font-semibold text-[#202A25] hover:bg-[#FFF9EF] transition-colors"
                    >
                      Track
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Impact & Community Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-[#E8F5EC] border border-[#176B45]/15 rounded-3xl p-7 sm:p-10">
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#202A25] tracking-tight">
                Measurable Community Impact
              </h2>
              <p className="text-sm sm:text-base text-[#202A25]/75 leading-relaxed">
                Every verified rescue lowers methane landfill emissions while nourishing families,
                student communities, and shelter animals across the city.
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="bg-white rounded-2xl p-4 border border-[#176B45]/10">
                  <p className="text-xl font-bold text-[#176B45] font-mono-data tabular-nums">
                    {(6840 + totalKg).toLocaleString()} kg
                  </p>
                  <p className="text-xs text-[#202A25]/65 mt-0.5">Surplus Food Redistributed</p>
                </div>
                <div className="bg-white rounded-2xl p-4 border border-[#176B45]/10">
                  <p className="text-xl font-bold text-[#176B45] font-mono-data tabular-nums">
                    1,290
                  </p>
                  <p className="text-xs text-[#202A25]/65 mt-0.5">Verified Deliveries</p>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setRoute('fridges')}
                  className="px-4 py-2.5 rounded-xl bg-white text-[#176B45] border border-[#176B45]/20 text-xs font-semibold hover:bg-[#FFF9EF] transition-colors"
                >
                  View Community Fridges
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('passport')}
                  className="px-4 py-2.5 rounded-xl bg-[#176B45] text-white text-xs font-semibold hover:bg-[#125536] transition-colors"
                >
                  Open Impact Passport
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#202A25]/10 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-base font-bold text-[#202A25]">
                  Community Leaders & Top Rescuers
                </h3>
                <button
                  type="button"
                  onClick={() => setRoute('passport')}
                  className="text-xs font-semibold text-[#176B45] hover:underline"
                >
                  Full Leaderboard
                </button>
              </div>
              <div className="divide-y divide-[#202A25]/8">
                {leaderboard.slice(0, 4).map((member, idx) => (
                  <div
                    key={member.uid}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-data text-xs font-semibold text-[#176B45] w-5">
                        0{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#202A25] truncate">
                          {member.displayName}
                        </p>
                        <p className="text-xs text-[#202A25]/60 truncate">
                          {member.role === 'volunteer'
                            ? `${member.deliveriesCompleted} rescues completed`
                            : `${member.mealsShared} meals shared`}
                          {member.isDemoSample ? ' · Sample' : ''}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-data tabular-nums text-xs font-semibold text-[#176B45] shrink-0">
                      {member.points.toLocaleString()} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sample Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-baseline justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#202A25] tracking-tight">
              Stories From Our Network
            </h2>
            <p className="text-xs text-[#202A25]/60 mt-1">
              Illustrative sample stories representing donor, NGO, and volunteer workflows.
            </p>
          </div>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {SAMPLE_TESTIMONIALS.map((t) => (
            <blockquote
              key={t.name}
              className="bg-white border border-[#202A25]/10 rounded-2xl p-6 flex flex-col justify-between"
            >
              <p className="text-sm text-[#202A25]/80 leading-relaxed">"{t.quote}"</p>
              <footer className="mt-5 pt-4 border-t border-[#202A25]/8">
                <p className="text-sm font-bold text-[#202A25]">{t.name}</p>
                <p className="text-xs text-[#202A25]/60">
                  {t.role} · {t.org}
                </p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-[#176B45] text-white rounded-3xl p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2
              className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Your Extra Food Can Become Someone's Hope.
            </h2>
            <p className="text-sm sm:text-base text-white/80 mt-3 flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Safety-first checks
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4" /> Verified volunteer handoff
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setRoute('donate')}
              className="px-6 py-3 rounded-xl bg-[#F4A340] text-[#202A25] text-sm font-bold hover:bg-[#e5932d] transition-colors whitespace-nowrap"
            >
              Share Food Now
            </button>
            <button
              type="button"
              onClick={() => setRoute('explore')}
              className="px-6 py-3 rounded-xl bg-white/15 text-white text-sm font-semibold hover:bg-white/25 transition-colors whitespace-nowrap"
            >
              Join Our Community
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
