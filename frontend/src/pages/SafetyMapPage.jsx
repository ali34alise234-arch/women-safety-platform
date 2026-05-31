import { useEffect, useState } from "react";
import Card from "../components/Card";

export default function SafetyMapPage() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 700);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Safety Map</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">Live location intelligence</h2>
          <p className="mt-3 text-slate-600 dark:text-slate-300">A secure map view for live GPS updates and nearby alert zones.</p>
        </div>
      </Card>
      <Card className="h-[560px] overflow-hidden p-0">
        {loading ? (
          <div className="flex h-full items-center justify-center bg-slate-100 text-slate-500 dark:bg-slate-900 dark:text-slate-400">Loading map preview...</div>
        ) : (
          <div className="relative h-full w-full bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.24),_transparent_35%),_linear-gradient(180deg,_rgba(15,23,42,0.85),_rgba(15,23,42,0.95))]">
            <div className="absolute inset-0 opacity-70 bg-[url('https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1600&q=80')] bg-cover bg-center" />
            <div className="relative z-10 flex h-full flex-col justify-between p-8 text-white">
              <div className="space-y-3">
                <div className="inline-flex rounded-full bg-brand-500/20 px-4 py-2 text-xs uppercase tracking-[0.3em] text-brand-100">Geo overview</div>
                <p className="text-3xl font-semibold">Current route monitoring enabled</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-3xl bg-slate-950/70 p-4">
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Live status</p>
                  <p className="mt-3 text-xl font-semibold">Safe zone</p>
                </div>
                <div className="rounded-3xl bg-slate-950/70 p-4">
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Nearby alerts</p>
                  <p className="mt-3 text-xl font-semibold">2 active</p>
                </div>
                <div className="rounded-3xl bg-slate-950/70 p-4">
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Response ETA</p>
                  <p className="mt-3 text-xl font-semibold">3 min</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
