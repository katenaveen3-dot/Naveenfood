import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Clock, Plus, Thermometer } from 'lucide-react';
import { useFoodLoop } from '../context/FoodLoopContext';
import { FOODLOOP_IMAGES } from '../data/sampleData';
import type { DietaryType } from '../types/foodloop';
import { FoodImage } from './FoodImage';

export function CommunityFridgesPage() {
  const { fridges, fridgeItemsByFridge, addFridgeItem, claimFridgeItem, addToast } = useFoodLoop();
  const [selectedFridgeId, setSelectedFridgeId] = useState(fridges[0]?.id || '');

  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('Cooked Meals');
  const [quantityText, setQuantityText] = useState('6 boxes');
  const [dietaryType, setDietaryType] = useState<DietaryType>('Vegetarian');
  const [expiresAt, setExpiresAt] = useState(
    new Date(Date.now() + 12 * 3600 * 1000).toISOString().slice(0, 16)
  );

  const activeFridge = fridges.find((f) => f.id === selectedFridgeId) || fridges[0];
  const rawItems = activeFridge ? fridgeItemsByFridge[activeFridge.id] || [] : [];
  // Automatically filter out expired items
  const validItems = rawItems.filter((it) => {
    const exp = Date.parse(it.expiresAt);
    return Number.isNaN(exp) || exp > Date.now();
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFridge || !itemName.trim()) return;
    if (Date.parse(expiresAt) <= Date.now()) {
      addToast('error', 'Expired items cannot be stocked in a community fridge.');
      return;
    }
    await addFridgeItem(activeFridge.id, {
      itemName,
      category,
      quantityText,
      dietaryType,
      expiresAt,
    });
    setItemName('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#202A25]/10 rounded-3xl p-7 flex flex-col justify-center">
          <p className="text-xs font-semibold text-[#176B45] mb-2">
            24/7 Neighborhood Access · Temperature Monitored
          </p>
          <h1 className="font-display text-3xl font-extrabold text-[#202A25] tracking-tight">
            Community Food Fridge Network
          </h1>
          <p className="text-sm text-[#202A25]/75 mt-3 leading-relaxed">
            Share or take fresh meals at verified fridges across colleges, hostels, apartment complexes, and neighborhood centers. Expired items are automatically removed from active inventory.
          </p>
        </div>
        <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-[#202A25]/10 bg-[#E8F5EC] min-h-[220px]">
          <FoodImage
            src={FOODLOOP_IMAGES.fridge}
            alt="Clean community refrigerator stocked with labeled meal boxes and fresh fruit"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Fridge Selector Cards */}
      <div className="grid md:grid-cols-3 gap-4">
        {fridges.map((fr) => {
          const isSelected = activeFridge?.id === fr.id;
          const count = (fridgeItemsByFridge[fr.id] || []).filter(
            (it) => it.status === 'Available'
          ).length;
          return (
            <button
              key={fr.id}
              type="button"
              onClick={() => setSelectedFridgeId(fr.id)}
              className={`text-left p-5 rounded-2xl border transition-colors ${
                isSelected
                  ? 'bg-[#E8F5EC] border-[#176B45]'
                  : 'bg-white border-[#202A25]/10 hover:border-[#176B45]/40'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-[#176B45] font-semibold">
                <span>{fr.locationType}</span>
                <span className="font-mono-data tabular-nums inline-flex items-center gap-1">
                  <Thermometer className="w-3.5 h-3.5" /> {fr.temperatureC}°C
                </span>
              </div>
              <h2 className="font-display text-base font-bold text-[#202A25] mt-1">{fr.name}</h2>
              <p className="text-xs text-[#202A25]/65 mt-1">{fr.addressLabel}</p>
              <p className="text-xs text-[#202A25]/70 mt-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#F4A340]" /> {fr.operatingHours}
                </span>
                <strong className="text-[#176B45] tabular-nums">{count} items</strong>
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Fridge Inventory + Stock Form + QR */}
      {activeFridge && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-[#202A25]/10 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#202A25]/10">
              <div>
                <h3 className="font-display text-lg font-bold text-[#202A25]">
                  {activeFridge.name} — Live Inventory
                </h3>
                <p className="text-xs text-[#202A25]/65">
                  Contact: {activeFridge.contactLabel || 'Fridge Steward'} · Safe Temp:{' '}
                  {activeFridge.temperatureC}°C
                </p>
              </div>
            </div>

            {validItems.length === 0 ? (
              <p className="text-sm text-[#202A25]/60 py-6 text-center">
                No active items logged right now. Stock fresh food using the form.
              </p>
            ) : (
              <div className="divide-y divide-[#202A25]/10">
                {validItems.map((it) => (
                  <div
                    key={it.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs text-[#202A25]/60">
                        {it.category} · {it.dietaryType} · {it.status}
                      </p>
                      <p className="font-bold text-sm text-[#202A25]">{it.itemName}</p>
                      <p className="text-xs text-[#202A25]/65">
                        Qty: {it.quantityText} · Use by{' '}
                        {new Date(it.expiresAt).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    {it.status === 'Available' && (
                      <button
                        type="button"
                        onClick={() => claimFridgeItem(activeFridge.id, it.id)}
                        className="px-4 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold hover:bg-[#125536] self-start sm:self-auto"
                      >
                        Take / Claim Item
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Add to Fridge Form */}
            <form
              onSubmit={handleAdd}
              className="pt-4 border-t border-[#202A25]/10 space-y-3 bg-[#FFF9EF] p-4 rounded-xl"
            >
              <p className="text-xs font-bold text-[#202A25] flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-[#176B45]" /> Stock Verified Food Into This Fridge
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Item name (e.g. Veg Pasta)"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#202A25]/15 text-xs bg-white"
                />
                <input
                  type="text"
                  required
                  placeholder="Qty (e.g. 6 packs)"
                  value={quantityText}
                  onChange={(e) => setQuantityText(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#202A25]/15 text-xs bg-white"
                />
                <select
                  value={dietaryType}
                  onChange={(e) => setDietaryType(e.target.value as DietaryType)}
                  className="px-3 py-2 rounded-lg border border-[#202A25]/15 text-xs bg-white"
                >
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Vegan">Vegan</option>
                  <option value="Non-Vegetarian">Non-Vegetarian</option>
                </select>
                <input
                  type="datetime-local"
                  required
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#202A25]/15 text-xs bg-white font-mono-data"
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#202A25]/15 text-xs bg-white"
                >
                  <option value="Cooked Meals">Cooked Meals</option>
                  <option value="Bakery & Bread">Bakery & Bread</option>
                  <option value="Fresh Produce">Fresh Produce</option>
                  <option value="Dairy & Beverages">Dairy & Beverages</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#176B45] text-white text-xs font-semibold"
                >
                  Add to Fridge
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-4 bg-white border border-[#202A25]/10 rounded-2xl p-6 flex flex-col items-center text-center justify-center space-y-4">
            <h4 className="font-display text-base font-bold text-[#202A25]">Fridge Check-In QR</h4>
            <div className="p-4 bg-[#FFF9EF] rounded-2xl border border-[#202A25]/10">
              <QRCodeSVG
                value={`foodloop-fridge:${activeFridge.id}:${activeFridge.name}`}
                size={168}
                fgColor="#176B45"
                bgColor="#FFF9EF"
              />
            </div>
            <p className="text-xs text-[#202A25]/65">
              Scan at the fridge door to log deposits, check temperature history, or remove expired trays.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
