import { useState } from 'react';
import { LocateFixed, ShieldCheck } from 'lucide-react';
import { useFoodLoop } from '../context/FoodLoopContext';
import { FOODLOOP_IMAGES } from '../data/sampleData';
import type { DietaryType, FoodCategory, StorageCondition } from '../types/foodloop';

const PRESET_IMAGES = [
  { label: 'Cooked Grain Bowls', url: FOODLOOP_IMAGES.vegThali },
  { label: 'Artisan Bakery', url: FOODLOOP_IMAGES.bakery },
  { label: 'Fresh Market Produce', url: FOODLOOP_IMAGES.produce },
  { label: 'Community Event Surplus', url: FOODLOOP_IMAGES.hero },
];

export function DonateFoodForm({
  onCreated,
  standalone = false,
}: {
  onCreated?: () => void;
  standalone?: boolean;
}) {
  const { createDonation, activeRole, addToast, setRoute } = useFoodLoop();

  const defaultPrep = new Date(Date.now() - 30 * 60000).toISOString().slice(0, 16);
  const defaultDeadline = new Date(Date.now() + 4 * 3600 * 1000).toISOString().slice(0, 16);

  const [foodName, setFoodName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(FOODLOOP_IMAGES.vegThali);
  const [category, setCategory] = useState<FoodCategory>('Cooked Meals');
  const [dietaryType, setDietaryType] = useState<DietaryType>('Vegetarian');
  const [quantityKg, setQuantityKg] = useState(12);
  const [servings, setServings] = useState(30);
  const [prepTime, setPrepTime] = useState(defaultPrep);
  const [deadlineTime, setDeadlineTime] = useState(defaultDeadline);
  const [storageCondition, setStorageCondition] = useState<StorageCondition>('Hot Held (>60C)');
  const [areaLabel, setAreaLabel] = useState('Indiranagar 100ft Road, Bengaluru');
  const [lat, setLat] = useState(12.9716);
  const [lng, setLng] = useState(77.6412);
  const [allergens, setAllergens] = useState('None');
  const [pricingType, setPricingType] = useState<'Free Donation' | 'Discounted Surplus'>('Free Donation');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [isAnimalSuitable, setIsAnimalSuitable] = useState(false);
  const [safetyChecked, setSafetyChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      addToast('info', 'Geolocation unavailable in browser; using city center coordinates.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(4)));
        setLng(Number(pos.coords.longitude.toFixed(4)));
        addToast('success', 'GPS coordinates updated from your device.');
      },
      () => {
        addToast('info', 'Location permission declined; keeping preset pickup coordinates.');
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName.trim() || !description.trim() || !areaLabel.trim()) {
      addToast('error', 'Please complete all required food and pickup fields.');
      return;
    }
    if (Date.parse(deadlineTime) <= Date.now()) {
      addToast('error', 'Consumption deadline must be in the future.');
      return;
    }
    if (!safetyChecked) {
      addToast('error', 'Confirm the food safety hygiene check before publishing.');
      return;
    }

    setSubmitting(true);
    try {
      const donorType =
        activeRole === 'donor_restaurant'
          ? 'restaurant'
          : activeRole === 'event_organizer'
          ? 'event'
          : 'individual';

      const created = await createDonation({
        donorType,
        foodName,
        description,
        imageUrl,
        category,
        dietaryType,
        quantityKg,
        servings,
        prepTime,
        deadlineTime,
        storageCondition,
        areaLabel,
        lat,
        lng,
        allergens,
        pricingType,
        specialInstructions,
        safetyChecked,
        isAnimalSuitable,
      });

      if (created) {
        setFoodName('');
        setDescription('');
        setSpecialInstructions('');
        setSafetyChecked(false);
        if (onCreated) onCreated();
        if (standalone) setRoute('explore');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
            Food Name *
          </label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={120}
            value={foodName}
            onChange={(e) => setFoodName(e.target.value)}
            placeholder="e.g. Vegetarian Millet Biryani & Raita"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm focus:outline-none focus:border-[#176B45]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
            Food Photo Preset
          </label>
          <select
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm bg-white focus:outline-none focus:border-[#176B45]"
          >
            {PRESET_IMAGES.map((img) => (
              <option key={img.url} value={img.url}>
                {img.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
          Description & Packaging Details *
        </label>
        <textarea
          rows={2}
          required
          minLength={4}
          maxLength={600}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe dishes, sealed packaging, and utensil requirements..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm focus:outline-none focus:border-[#176B45]"
        />
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as FoodCategory)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm bg-white"
          >
            {[
              'Cooked Meals',
              'Bakery & Bread',
              'Fresh Produce',
              'Packaged Pantry',
              'Dairy & Beverages',
              'Animal-Safe Surplus',
            ].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
            Dietary Type
          </label>
          <select
            value={dietaryType}
            onChange={(e) => setDietaryType(e.target.value as DietaryType)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm bg-white"
          >
            <option value="Vegetarian">Vegetarian</option>
            <option value="Vegan">Vegan</option>
            <option value="Non-Vegetarian">Non-Vegetarian</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
            Listing Type
          </label>
          <select
            value={pricingType}
            onChange={(e) =>
              setPricingType(e.target.value as 'Free Donation' | 'Discounted Surplus')
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm bg-white"
          >
            <option value="Free Donation">Free Donation</option>
            <option value="Discounted Surplus">Discounted Surplus</option>
          </select>
        </div>
      </div>

      <div className="grid sm:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
            Quantity (kg) *
          </label>
          <input
            type="number"
            min={0.5}
            max={5000}
            step={0.5}
            required
            value={quantityKg}
            onChange={(e) => setQuantityKg(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm font-mono-data"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
            Estimated Servings *
          </label>
          <input
            type="number"
            min={1}
            max={10000}
            required
            value={servings}
            onChange={(e) => setServings(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm font-mono-data"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
            Preparation Time *
          </label>
          <input
            type="datetime-local"
            required
            value={prepTime}
            onChange={(e) => setPrepTime(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#202A25]/15 text-xs font-mono-data"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
            Consume By Deadline *
          </label>
          <input
            type="datetime-local"
            required
            value={deadlineTime}
            onChange={(e) => setDeadlineTime(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#202A25]/15 text-xs font-mono-data"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
            Storage Condition
          </label>
          <select
            value={storageCondition}
            onChange={(e) => setStorageCondition(e.target.value as StorageCondition)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm bg-white"
          >
            <option value="Hot Held (>60C)">Hot Held (&gt;60°C)</option>
            <option value="Refrigerated (0-4C)">Refrigerated (0–4°C)</option>
            <option value="Ambient Dry">Ambient Dry</option>
            <option value="Frozen (<-18C)">Frozen (&lt;-18°C)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
            Allergens Declared
          </label>
          <input
            type="text"
            maxLength={200}
            value={allergens}
            onChange={(e) => setAllergens(e.target.value)}
            placeholder="e.g. Nuts, Dairy, Gluten, or None"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 items-end">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
            Pickup Area / Street Intersection *
          </label>
          <input
            type="text"
            required
            maxLength={160}
            value={areaLabel}
            onChange={(e) => setAreaLabel(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={detectLocation}
          className="px-4 py-2.5 rounded-xl border border-[#176B45]/30 text-[#176B45] text-xs font-semibold hover:bg-[#E8F5EC] inline-flex items-center justify-center gap-1.5"
        >
          <LocateFixed className="w-4 h-4" />
          GPS ({lat.toFixed(2)}, {lng.toFixed(2)})
        </button>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#202A25]/80 mb-1.5">
          Special Pickup Instructions
        </label>
        <input
          type="text"
          maxLength={300}
          value={specialInstructions}
          onChange={(e) => setSpecialInstructions(e.target.value)}
          placeholder="e.g. Ask for shift lead at service gate; bring insulated totes."
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#202A25]/15 text-sm"
        />
      </div>

      <div className="space-y-2.5 pt-1">
        <label className="flex items-start gap-3 text-xs text-[#202A25]/80 cursor-pointer">
          <input
            type="checkbox"
            checked={isAnimalSuitable}
            onChange={(e) => setIsAnimalSuitable(e.target.checked)}
            className="mt-0.5 accent-[#176B45]"
          />
          <span>
            Also eligible for verified Animal Shelters (strictly plain, unspiced, non-spoiled ingredients free from onion, garlic, or chocolate).
          </span>
        </label>

        <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#E8F5EC] border border-[#176B45]/20 text-xs cursor-pointer">
          <input
            type="checkbox"
            required
            checked={safetyChecked}
            onChange={(e) => setSafetyChecked(e.target.checked)}
            className="mt-0.5 accent-[#176B45]"
          />
          <div>
            <span className="font-bold text-[#176B45] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Mandatory Food Safety Verification *
            </span>
            <span className="text-[#202A25]/75 block mt-0.5">
              I confirm this food is unspoiled, hygienically stored at the declared temperature, and safe for consumption until the specified deadline.
            </span>
          </div>
        </label>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="px-6 py-3 rounded-xl bg-[#176B45] text-white text-sm font-semibold hover:bg-[#125536] transition-colors disabled:opacity-60"
      >
        {submitting ? 'Publishing Donation...' : 'Publish Food Donation'}
      </button>
    </form>
  );

  if (!standalone) return formContent;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#202A25] tracking-tight">
          Donate Surplus Food
        </h1>
        <p className="text-sm text-[#202A25]/70 mt-1.5">
          Publish verified surplus meals for instant AI matching with nearby NGOs, community fridges, and volunteer couriers.
        </p>
      </div>
      <div className="bg-white border border-[#202A25]/10 rounded-3xl p-6 sm:p-8">{formContent}</div>
    </div>
  );
}
