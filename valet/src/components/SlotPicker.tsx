"use client";
import { useEffect, useMemo, useState } from "react";

const TZ = "Europe/London";
const ukDate = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
export const ukTime = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));
export const ukLong = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));

type Props = {
  query: string; // e.g. "services=a,b" or "token=xyz"
  value: string | null;
  onChange: (iso: string | null) => void;
  refreshKey?: number;
};

/** Month calendar + time slots, all in UK time. */
export default function SlotPicker({ query, value, onChange, refreshKey = 0 }: Props) {
  const today = ukDate(new Date());
  const [month, setMonth] = useState(today.slice(0, 7));
  const [days, setDays] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDay, setSelectedDay] = useState<string | null>(value ? ukDate(new Date(value)) : null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetch(`/api/availability?month=${month}&${query}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Could not load availability");
        return j;
      })
      .then((j) => { if (!cancelled) setDays(j.days); })
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [month, query, refreshKey]);

  const [y, m] = month.split("-").map(Number);
  const grid = useMemo(() => {
    const first = new Date(Date.UTC(y, m - 1, 1));
    const lead = (first.getUTCDay() + 6) % 7; // Monday first
    const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cells: (string | null)[] = Array(lead).fill(null);
    for (let d = 1; d <= count; d++) cells.push(`${month}-${String(d).padStart(2, "0")}`);
    return cells;
  }, [y, m, month]);

  const shift = (n: number) => {
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    setMonth(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  };
  const monthLabel = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const slots = selectedDay ? days[selectedDay] || [] : [];
  const anyFree = Object.values(days).some((s) => s.length);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" className="btn-secondary btn-sm" onClick={() => shift(-1)} disabled={month <= today.slice(0, 7)} aria-label="Previous month">‹</button>
        <div className="font-bold">{monthLabel}</div>
        <button type="button" className="btn-secondary btn-sm" onClick={() => shift(1)} aria-label="Next month">›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="py-1">{d}</div>)}
      </div>
      <div className={`grid grid-cols-7 gap-1 ${loading ? "opacity-50" : ""}`}>
        {grid.map((d, i) => {
          if (!d) return <div key={i} />;
          const n = days[d]?.length || 0;
          const sel = d === selectedDay;
          return (
            <button
              type="button"
              key={d}
              disabled={!n}
              onClick={() => { setSelectedDay(d); onChange(null); }}
              className={`aspect-square rounded-lg text-sm font-semibold transition sm:aspect-auto sm:py-3 ${
                sel ? "bg-brand text-white" : n ? "bg-blue-50 text-brand hover:bg-blue-100" : "text-slate-300"
              }`}
            >
              {Number(d.slice(8))}
              {n > 0 && !sel && <span className="mx-auto mt-0.5 block h-1 w-1 rounded-full bg-brand" />}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      {!loading && !error && !anyFree && <p className="mt-3 text-sm text-slate-600">No free slots this month — try the next month.</p>}
      <p className="mt-3 text-xs text-slate-500">All times are UK time.</p>

      {selectedDay && (
        <div className="mt-4">
          <h4 className="mb-2 font-semibold">
            {new Date(selectedDay + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}
          </h4>
          {slots.length === 0 ? (
            <p className="text-sm text-slate-600">No times left on this day.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => onChange(s)}
                  className={`rounded-lg border py-2.5 text-sm font-semibold ${value === s ? "border-brand bg-brand text-white" : "border-slate-300 bg-white hover:border-brand"}`}
                >
                  {ukTime(s)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
