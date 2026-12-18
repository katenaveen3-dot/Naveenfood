import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarClock, Download, Sparkles } from 'lucide-react';
import { RESTAURANT_WASTE_HISTORY } from '../data/sampleData';
import { useFoodLoop } from '../context/FoodLoopContext';

interface WastePredictionResult {
  engine: string;
  aiPowered: boolean;
  estimatedNextWeekKg: number;
  estimatedWeekendSurplusKg: number;
  topWastedCategory: string;
  recommendations: string[];
}

export function RestaurantAnalyticsPanel({ restaurantName }: { restaurantName: string }) {
  const { addToast } = useFoodLoop();
  const [forecast, setForecast] = useState<WastePredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [recurringEnabled, setRecurringEnabled] = useState(true);

  const runForecast = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/waste-prediction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurantName,
          history: RESTAURANT_WASTE_HISTORY,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast('error', data.error || 'Could not compute forecast.');
        return;
      }
      setForecast(data);
    } catch {
      addToast('error', 'Failed to reach waste prediction endpoint.');
    } finally {
      setLoading(false);
    }
  };

  const downloadCsv = () => {
    const header = 'Day,SurplusKg,MealsDonated,TopCategory\n';
    const rows = RESTAURANT_WASTE_HISTORY.map(
      (r) => `${r.day},${r.surplusKg},${r.mealsDonated},${r.topCategory}`
    ).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${restaurantName.toLowerCase().replace(/\s+/g, '-')}-waste-report.csv`;
    link.click();
    URL.revokeObjectURL(url);
    addToast('success', 'Downloaded restaurant surplus CSV report.');
  };

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#202A25]/10 rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#202A25]">
                Weekly Surplus & Donation Trend (Recorded Data)
              </h3>
              <p className="text-xs text-[#202A25]/60">
                Sample 7-day baseline for {restaurantName} · Kilograms & meals redistributed
              </p>
            </div>
            <button
              type="button"
              onClick={downloadCsv}
              className="px-3.5 py-2 rounded-xl border border-[#202A25]/15 text-xs font-semibold text-[#202A25] hover:bg-[#FFF9EF] inline-flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={RESTAURANT_WASTE_HISTORY}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="surplusKg" name="Surplus (kg)" fill="#176B45" radius={[6, 6, 0, 0]} />
                <Bar dataKey="mealsDonated" name="Meals Donated" fill="#F4A340" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#202A25]/10 rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div>
            <h3 className="font-display text-base font-bold text-[#202A25]">
              AI Surplus Forecast (Estimates)
            </h3>
            <p className="text-xs text-[#202A25]/65 mt-1">
              Evaluates historical surplus spikes to recommend kitchen prep adjustments and pickup timing.
            </p>

            {forecast ? (
              <div className="mt-4 space-y-3">
                <p className="text-[11px] font-semibold text-[#176B45]">{forecast.engine}</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-3 rounded-xl bg-[#E8F5EC]">
                    <p className="font-mono-data text-lg font-bold text-[#176B45] tabular-nums">
                      ~{forecast.estimatedNextWeekKg} kg
                    </p>
                    <p className="text-[#202A25]/65">Est. Next Week</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FFF9EF] border border-[#202A25]/10">
                    <p className="font-mono-data text-lg font-bold text-[#202A25] tabular-nums">
                      ~{forecast.estimatedWeekendSurplusKg} kg
                    </p>
                    <p className="text-[#202A25]/65">Est. Fri–Sun</p>
                  </div>
                </div>
                <ul className="space-y-2 text-xs text-[#202A25]/80">
                  {forecast.recommendations.map((rec, idx) => (
                    <li key={idx} className="p-2.5 rounded-lg bg-[#FFF9EF] border border-[#202A25]/8">
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="mt-4 p-4 rounded-xl bg-[#FFF9EF] border border-[#202A25]/10 text-xs text-[#202A25]/70">
                Click below to analyze your recorded weekly surplus and generate weekend preparation recommendations.
              </div>
            )}
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={runForecast}
              className="w-full py-2.5 px-4 rounded-xl bg-[#176B45] text-white text-xs font-semibold hover:bg-[#125536] inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              {loading ? 'Analyzing Surplus...' : 'Generate Surplus Estimate'}
            </button>

            <label className="flex items-center justify-between gap-2 p-3 rounded-xl border border-[#202A25]/10 text-xs cursor-pointer">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#202A25]">
                <CalendarClock className="w-4 h-4 text-[#176B45]" />
                Recurring Sat/Sun 21:00 Pickup
              </span>
              <input
                type="checkbox"
                checked={recurringEnabled}
                onChange={(e) => {
                  setRecurringEnabled(e.target.checked);
                  addToast(
                    'info',
                    e.target.checked
                      ? 'Recurring weekend NGO pickup schedule enabled.'
                      : 'Recurring pickup schedule paused.'
                  );
                }}
                className="accent-[#176B45]"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
