import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapPin, Navigation } from 'lucide-react';
import { useFoodLoop } from '../context/FoodLoopContext';
import type { CommunityFridge, FoodDonation } from '../types/foodloop';

type LayerFilter = 'all' | 'food' | 'restaurants' | 'ngos' | 'fridges' | 'shelters';

interface MapPoint {
  id: string;
  kind: Exclude<LayerFilter, 'all'>;
  title: string;
  subtitle: string;
  detail: string;
  lat: number;
  lng: number;
  distanceKm: number;
  color: string;
  donation?: FoodDonation;
  fridge?: CommunityFridge;
}

const STATIC_COMMUNITY_POINTS: Omit<MapPoint, 'distanceKm'>[] = [
  {
    id: 'map-ngo-1',
    kind: 'ngos',
    title: 'Hope Care NGO & Shelter',
    subtitle: 'Verified NGO Receiver · Capacity 60 meals/day',
    detail: 'Open until 22:30 · Indiranagar',
    lat: 12.9762,
    lng: 77.6381,
    color: '#35A66F',
  },
  {
    id: 'map-ngo-2',
    kind: 'ngos',
    title: 'Asha Community Kitchen',
    subtitle: 'Verified Community Kitchen · 24/7 Intake',
    detail: 'Serving 300+ daily meals · Shivajinagar',
    lat: 12.9857,
    lng: 77.6057,
    color: '#35A66F',
  },
];

export function LiveMapPage() {
  const { donations, fridges, animalShelters, setRoute, setSelectedTrackingId, addToast } =
    useFoodLoop();
  const [filter, setFilter] = useState<LayerFilter>('all');
  const [radiusKm, setRadiusKm] = useState(12);
  const [selectedPoint, setSelectedPoint] = useState<MapPoint | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const points = useMemo<MapPoint[]>(() => {
    const foodPoints: MapPoint[] = donations
      .filter((d) => d.status !== 'Cancelled')
      .map((d) => ({
        id: d.id,
        kind: d.donorType === 'restaurant' ? 'restaurants' : 'food',
        title: d.foodName,
        subtitle: `${d.donorName} · ${d.servings} servings (${d.dietaryType})`,
        detail: `${d.status} · ${d.areaLabel}`,
        lat: d.lat,
        lng: d.lng,
        distanceKm: d.distanceKm ?? 2.1,
        color: d.donorType === 'restaurant' ? '#F4A340' : '#176B45',
        donation: d,
      }));

    const fridgePoints: MapPoint[] = fridges.map((f, i) => ({
      id: f.id,
      kind: 'fridges',
      title: f.name,
      subtitle: `${f.locationType} · ${f.temperatureC}C`,
      detail: `${f.operatingHours} · ${f.addressLabel}`,
      lat: f.lat,
      lng: f.lng,
      distanceKm: 1.5 + i * 1.1,
      color: '#0D9488',
      fridge: f,
    }));

    const shelterPoints: MapPoint[] = animalShelters.map((s, i) => ({
      id: s.id,
      kind: 'shelters',
      title: s.name,
      subtitle: `${s.animalTypes} · Needs ${s.requiredKg} kg`,
      detail: s.locationLabel,
      lat: s.lat ?? 12.91 + i * 0.04,
      lng: s.lng ?? 77.58 + i * 0.05,
      distanceKm: 3.4 + i * 2.2,
      color: '#B45309',
    }));

    const ngoPoints: MapPoint[] = STATIC_COMMUNITY_POINTS.map((p, idx) => ({
      ...p,
      distanceKm: 1.2 + idx * 1.0,
    }));

    return [...foodPoints, ...fridgePoints, ...ngoPoints, ...shelterPoints].filter((pt) => {
      if (pt.distanceKm > radiusKm) return false;
      if (filter === 'all') return true;
      if (filter === 'food') return pt.kind === 'food' || pt.kind === 'restaurants';
      return pt.kind === filter;
    });
  }, [donations, fridges, animalShelters, filter, radiusKm]);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [12.955, 77.615],
      zoom: 12,
      scrollWheelZoom: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layer;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    points.forEach((pt) => {
      const marker = L.circleMarker([pt.lat, pt.lng], {
        radius: 9,
        fillColor: pt.color,
        color: '#FFFFFF',
        weight: 2.5,
        opacity: 1,
        fillOpacity: 0.95,
      });
      marker.bindTooltip(`${pt.title} (${pt.distanceKm.toFixed(1)} km)`, { direction: 'top' });
      marker.on('click', () => {
        setSelectedPoint(pt);
        mapRef.current?.panTo([pt.lat, pt.lng]);
      });
      marker.addTo(layer);
    });
  }, [points]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#202A25] tracking-tight">
            Live Food Sharing Map
          </h1>
          <p className="text-sm text-[#202A25]/70 mt-1">
            Interactive OpenStreetMap view of available surplus food, partner restaurants, NGOs, community fridges, and animal shelters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'All Pins' },
              { id: 'food', label: 'Available Food' },
              { id: 'restaurants', label: 'Restaurants' },
              { id: 'ngos', label: 'NGOs' },
              { id: 'fridges', label: 'Community Fridges' },
              { id: 'shelters', label: 'Animal Shelters' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === f.id
                  ? 'bg-[#176B45] text-white'
                  : 'bg-white border border-[#202A25]/12 text-[#202A25]/75 hover:bg-[#E8F5EC]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Distance Bar + Legend */}
      <div className="bg-white border border-[#202A25]/10 rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-[#202A25]/80">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#176B45]" /> Surplus Listings
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#F4A340]" /> Restaurants
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#35A66F]" /> NGOs
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#0D9488]" /> Fridges
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#B45309]" /> Animal Shelters
          </span>
        </div>

        <div className="flex items-center gap-3 min-w-[210px]">
          <span className="text-[#202A25]/70 whitespace-nowrap">Search Radius:</span>
          <input
            type="range"
            min={2}
            max={15}
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            className="w-full accent-[#176B45]"
          />
          <span className="font-mono-data tabular-nums font-semibold text-[#176B45] shrink-0">
            {radiusKm} km
          </span>
        </div>
      </div>

      {/* Map + Detail Sidebar */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-[#202A25]/10 rounded-2xl overflow-hidden min-h-[460px]">
          <div ref={mapContainerRef} className="w-full h-[460px] lg:h-full min-h-[460px]" />
        </div>

        <div className="lg:col-span-4 space-y-4">
          {selectedPoint ? (
            <div className="bg-white border border-[#176B45]/30 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[#176B45]">
                <span>Selected Pin</span>
                <span className="font-mono-data tabular-nums">{selectedPoint.distanceKm.toFixed(1)} km away</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#202A25]">
                {selectedPoint.title}
              </h3>
              <p className="text-xs font-medium text-[#202A25]/80">{selectedPoint.subtitle}</p>
              <p className="text-xs text-[#202A25]/65 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#176B45]" />
                {selectedPoint.detail}
              </p>

              <div className="pt-2 flex flex-wrap gap-2">
                {selectedPoint.donation && (
                  <>
                    <button
                      type="button"
                      onClick={() => setRoute('explore')}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#176B45] text-white text-xs font-semibold hover:bg-[#125536]"
                    >
                      Request Food
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTrackingId(selectedPoint.donation!.trackingId);
                        setRoute('tracker');
                      }}
                      className="py-2 px-3 rounded-xl border border-[#202A25]/15 text-xs font-semibold text-[#202A25]"
                    >
                      Track
                    </button>
                  </>
                )}
                {selectedPoint.fridge && (
                  <button
                    type="button"
                    onClick={() => setRoute('fridges')}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#176B45] text-white text-xs font-semibold"
                  >
                    Open Fridge Inventory
                  </button>
                )}
                {!selectedPoint.donation && !selectedPoint.fridge && (
                  <button
                    type="button"
                    onClick={() =>
                      addToast(
                        'info',
                        `Navigation pin centered on ${selectedPoint.title}.`
                      )
                    }
                    className="flex-1 py-2 px-3 rounded-xl bg-[#E8F5EC] text-[#176B45] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Navigation className="w-3.5 h-3.5" /> Focus Location
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#202A25]/10 rounded-2xl p-5 text-xs text-[#202A25]/70">
              Click any marker on the map or choose a location below to inspect live pickup details.
            </div>
          )}

          <div className="bg-white border border-[#202A25]/10 rounded-2xl p-4 max-h-[320px] overflow-y-auto divide-y divide-[#202A25]/8">
            {points.map((pt) => (
              <button
                key={pt.id}
                type="button"
                onClick={() => {
                  setSelectedPoint(pt);
                  mapRef.current?.setView([pt.lat, pt.lng], 14);
                }}
                className="w-full text-left py-3 px-2 hover:bg-[#FFF9EF] rounded-lg transition-colors flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#202A25] truncate">{pt.title}</p>
                  <p className="text-[11px] text-[#202A25]/60 truncate mt-0.5">{pt.subtitle}</p>
                </div>
                <span className="font-mono-data tabular-nums text-[11px] text-[#176B45] shrink-0">
                  {pt.distanceKm.toFixed(1)} km
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
