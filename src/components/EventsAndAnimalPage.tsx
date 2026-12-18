import { useState } from 'react';
import { Calendar, HeartHandshake, ShieldAlert, Users } from 'lucide-react';
import { useFoodLoop } from '../context/FoodLoopContext';
import type { EventRescue } from '../types/foodloop';

export function EventsPage() {
  const { events, createEventRescue, assignEventTeam } = useFoodLoop();

  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<EventRescue['eventType']>('Wedding');
  const [eventDate, setEventDate] = useState(
    new Date(Date.now() + 48 * 3600 * 1000).toISOString().slice(0, 16)
  );
  const [expectedAttendance, setExpectedAttendance] = useState(250);
  const [estimatedSurplusMeals, setEstimatedSurplusMeals] = useState(60);
  const [locationLabel, setLocationLabel] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !locationLabel.trim()) return;
    await createEventRescue({
      title,
      eventType,
      eventDate,
      expectedAttendance,
      estimatedSurplusMeals,
      locationLabel,
      assignedNgoName: 'Pending NGO Confirmation',
      assignedVolunteerName: 'Pending Fleet Assignment',
    });
    setTitle('');
    setLocationLabel('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#202A25] tracking-tight">
          Event Food Rescue
        </h1>
        <p className="text-sm text-[#202A25]/70 mt-1.5">
          Pre-schedule food rescue teams for weddings, birthday parties, college festivals, and corporate events before surplus goes to waste.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#202A25]/10 rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-[#202A25] mb-4">
            Schedule Pre-Event Food Rescue
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#202A25]/80 mb-1">
                Event Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Annual Tech Summit Gala"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#202A25]/80 mb-1">
                  Event Type
                </label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value as EventRescue['eventType'])}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#202A25]/15 text-sm bg-white"
                >
                  <option value="Wedding">Wedding</option>
                  <option value="Birthday Party">Birthday Party</option>
                  <option value="College Festival">College Festival</option>
                  <option value="Corporate Event">Corporate Event</option>
                  <option value="Community Gathering">Community Gathering</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202A25]/80 mb-1">
                  Collection Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#202A25]/15 text-xs font-mono-data"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#202A25]/80 mb-1">
                  Expected Attendance
                </label>
                <input
                  type="number"
                  min={10}
                  required
                  value={expectedAttendance}
                  onChange={(e) => setExpectedAttendance(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm font-mono-data"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202A25]/80 mb-1">
                  Est. Surplus Meals
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={estimatedSurplusMeals}
                  onChange={(e) => setEstimatedSurplusMeals(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm font-mono-data"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202A25]/80 mb-1">
                Venue Address *
              </label>
              <input
                type="text"
                required
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                placeholder="e.g. Whitefield Convention Hall"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#176B45] text-white text-sm font-semibold hover:bg-[#125536]"
            >
              Register Event Rescue
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="bg-white border border-[#202A25]/10 rounded-2xl p-6 space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#176B45]">
                  {ev.eventType} · {ev.status}
                </span>
                <span className="font-mono-data text-[#202A25]/60">
                  <Calendar className="w-3.5 h-3.5 inline mr-1" />
                  {new Date(ev.eventDate).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>

              <h3 className="font-display text-lg font-bold text-[#202A25]">{ev.title}</h3>
              <p className="text-xs text-[#202A25]/65">
                {ev.organizerName} · {ev.locationLabel}
              </p>

              <div className="grid sm:grid-cols-3 gap-3 pt-2 text-xs">
                <div className="p-3 rounded-xl bg-[#FFF9EF]">
                  <p className="font-mono-data font-bold text-[#202A25] tabular-nums">
                    <Users className="w-3.5 h-3.5 inline mr-1 text-[#176B45]" />
                    {ev.expectedAttendance} guests
                  </p>
                  <p className="text-[#202A25]/60">Est. {ev.estimatedSurplusMeals} surplus meals</p>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF9EF]">
                  <p className="font-semibold text-[#202A25]">Assigned NGO</p>
                  <p className="text-[#202A25]/70">{ev.assignedNgoName || 'Pending'}</p>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF9EF]">
                  <p className="font-semibold text-[#202A25]">Volunteer Team</p>
                  <p className="text-[#202A25]/70">{ev.assignedVolunteerName || 'Pending'}</p>
                </div>
              </div>

              {ev.status !== 'Volunteer Assigned' && ev.status !== 'Completed' && (
                <button
                  type="button"
                  onClick={() =>
                    assignEventTeam(ev.id, 'Hope Care NGO & Shelter', 'Meera Nair & Cargo Fleet')
                  }
                  className="px-4 py-2 rounded-xl bg-[#E8F5EC] text-[#176B45] text-xs font-semibold hover:bg-[#d5ecdc]"
                >
                  Confirm NGO & Dispatch Volunteer Team
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AnimalSheltersPage() {
  const { animalShelters, donations, updateDonationStatus, addToast } = useFoodLoop();
  const [selectedShelter, setSelectedShelter] = useState(animalShelters[0]?.name || '');

  const animalSafeListings = donations.filter(
    (d) => d.isAnimalSuitable || d.category === 'Animal-Safe Surplus'
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#202A25] tracking-tight">
            Animal Shelter Food Sharing
          </h1>
          <p className="text-sm text-[#202A25]/70 mt-1.5">
            Redirect clean, unseasoned, non-spoiled ingredients verified safe for sanctuary dogs, cattle, and rescued animals.
          </p>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <strong>Strict Animal Safety Policy:</strong> Spoiled, moldy, expired, heavily spiced, or toxic food (onion, garlic, chocolate, grapes, xylitol) is strictly prohibited from being listed as animal feed.
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {animalShelters.map((shelter) => (
          <div
            key={shelter.id}
            className="bg-white border border-[#202A25]/10 rounded-2xl p-6 space-y-3"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#176B45]">
                {shelter.verified ? 'Verified Sanctuary' : 'Pending Verification'}
              </span>
              <span className="font-mono-data tabular-nums text-[#202A25]/65">
                Needs {shelter.requiredKg} kg/day
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-[#202A25] flex items-center gap-2">
              <HeartHandshake className="w-5 h-5 text-[#176B45]" />
              {shelter.name}
            </h2>
            <p className="text-xs font-medium text-[#202A25]/80">
              Animals: {shelter.animalTypes} · {shelter.locationLabel}
            </p>
            <p className="text-xs text-[#202A25]/70">
              <strong>Accepted Ingredients:</strong> {shelter.requiredFood}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedShelter(shelter.name);
                addToast('info', `Selected ${shelter.name} for animal-safe ingredient routing.`);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                selectedShelter === shelter.name
                  ? 'bg-[#176B45] text-white'
                  : 'bg-[#E8F5EC] text-[#176B45]'
              }`}
            >
              {selectedShelter === shelter.name ? 'Selected Destination' : 'Route Safe Surplus Here'}
            </button>
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#202A25]/10 rounded-2xl p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#202A25]">
          Verified Animal-Safe Surplus Batches
        </h3>
        <div className="divide-y divide-[#202A25]/10">
          {animalSafeListings.map((d) => (
            <div
              key={d.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs font-semibold text-[#176B45]">
                  {d.trackingId} · {d.status} · {d.quantityKg} kg
                </p>
                <p className="font-bold text-[#202A25]">{d.foodName}</p>
                <p className="text-xs text-[#202A25]/65">
                  {d.donorName} · {d.specialInstructions || d.description}
                </p>
              </div>
              <button
                type="button"
                disabled={d.status !== 'Available'}
                onClick={() =>
                  updateDonationStatus(d.id, 'Accepted', {
                    receiverName: selectedShelter || animalShelters[0]?.name,
                  })
                }
                className="px-4 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold disabled:opacity-45 shrink-0"
              >
                {d.status === 'Available' ? `Route to ${selectedShelter || 'Shelter'}` : d.status}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
