import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { AlertTriangle, TrendingUp, Cpu, CalendarClock } from 'lucide-react';

export function PredictiveMaintenance() {
  const [data, setData] = useState<any>(null);
  const { token } = useAuth();

  useEffect(() => {
    fetch('/api/analytics/predictions', {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(r => r.json())
    .then(setData)
    .catch(() => setData({ error: true }));
  }, [token]);

  if (data?.error) return <p role="alert">Could not load incident history.</p>;
  if (!data) return <div className="p-8 text-center text-zinc-500 animate-pulse">Loading incident history…</div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-4xl font-display gta-gradient uppercase tracking-wide text-white flex items-center gap-3">
          <Cpu className="w-6 h-6 text-indigo-600" /> Maintenance trends
        </h1>
        <p className="text-sm text-zinc-500 mt-1">Rooms with at least three incidents in one category over 28 days. Five or more trigger a high risk flag.</p>
      </div>

      {data.anomalies?.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-display text-xl uppercase tracking-wider text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-red-500" /> Active Anomalies
          </h2>
          {data.anomalies.map((anom: any) => (
             <div key={anom.id} className="bg-red-950/20 border border-red-500/30 rounded-2xl p-6">
                <div className="flex items-start gap-4">
                  <div className="bg-red-500/20 p-3 rounded-xl"><AlertTriangle className="w-6 h-6 text-red-500" /></div>
                  <div>
                    <h3 className="text-2xl font-display text-white uppercase tracking-wide text-red-400">{anom.title}: {anom.category}</h3>
                    <p className="text-red-200 mt-1 font-medium">{anom.description}</p>
                    <p className="text-red-300/80 text-sm mt-2">{anom.explanation}</p>
                  </div>
                </div>
             </div>
          ))}
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-lg font-display text-xl uppercase tracking-wider text-white flex items-center gap-2">
          <CalendarClock className="w-5 h-5 text-indigo-400" /> Maintenance Alerts
        </h2>
        {!data.alerts.length && <p className="text-zinc-400">No rooms reached the alert threshold in the past 28 days.</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {data.alerts?.map((alert: any) => (
            <div key={alert.id} className="bg-zinc-950/80 backdrop-blur-md rounded-2xl border border-pink-500/20 p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <span className="px-3 py-1 bg-zinc-800 text-zinc-200 border border-zinc-700 rounded-md text-xs font-bold uppercase tracking-wider">{alert.category}</span>
                <span className={`px-3 py-1 rounded-md text-xs font-bold border ${alert.riskLevel === 'HIGH' ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-orange-500/20 text-orange-400 border-orange-500/30'}`}>
                  {alert.riskLevel} RISK
                </span>
              </div>
              <h3 className="text-2xl font-display text-white uppercase tracking-wide text-white mb-2">{alert.location}</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-1">Incident history</p>
                  <p className="text-sm text-zinc-300">{alert.reason}</p>
                </div>
                <div className="pt-3 border-t border-cyan-500/20">
                  <p className="text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-1">Action Required</p>
                  <p className="text-sm font-medium text-indigo-300">{alert.recommendation}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
