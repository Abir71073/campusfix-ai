import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils.ts';
import { Search, Filter } from 'lucide-react';

export function AdminIncidents() {
  const [incidents, setIncidents] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const { token } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/incidents', {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(r => r.json())
    .then(data => {
      if(Array.isArray(data)) setIncidents(data);
    });
  }, [token]);

  const filtered = incidents.filter(i => 
    i.title.toLowerCase().includes(search.toLowerCase()) || 
    i.id.toLowerCase().includes(search.toLowerCase()) ||
    i.location.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-4xl font-display gta-gradient uppercase tracking-wide text-white">Incident Management</h1>
          <p className="text-sm text-zinc-500">Manage, prioritize, and assign campus infrastructure incidents.</p>
        </div>
      </div>

      <div className="bg-zinc-950/80 backdrop-blur-md rounded-2xl border border-pink-500/20 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-cyan-500/20 flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600 w-5 h-5" />
            <input 
              type="text"
              placeholder="Search by ID, title, or location..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-black border border-pink-500/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent text-sm"
            />
          </div>
          <button className="px-4 py-2 bg-zinc-950/80 backdrop-blur-md border border-pink-500/20 text-zinc-300 rounded-lg text-sm font-medium hover:bg-black flex items-center gap-2">
            <Filter className="w-4 h-4" /> Filter
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-zinc-400">
            <thead className="bg-black text-zinc-500 font-medium border-b border-pink-500/20 uppercase tracking-wider text-xs">
              <tr>
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Title & Location</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Severity</th>
                <th className="px-6 py-4">Priority</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {filtered.map(inc => (
                <tr 
                  key={inc.id} 
                  onClick={() => navigate(`/incidents/${inc.id}`)}
                  className="hover:bg-black cursor-pointer transition-colors group"
                >
                  <td className="px-6 py-4 font-medium text-white">{inc.id}</td>
                  <td className="px-6 py-4">
                    <div className="font-medium text-white group-hover:text-pink-400 transition-colors mb-0.5">{inc.title}</div>
                    <div className="text-xs text-zinc-600">{inc.location}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 bg-zinc-800 text-zinc-200 rounded-md text-xs font-medium border border-zinc-700">{inc.status}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn("px-2.5 py-1 rounded-md text-xs font-bold border",
                      inc.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-400 border-red-500/30' :
                      inc.severity === 'HIGH' ? 'bg-orange-500/20 text-orange-400 border-orange-500/30' :
                      inc.severity === 'MEDIUM' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' :
                      'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    )}>
                      {inc.severity}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs">
                      {inc.priorityScore}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="p-12 text-center text-zinc-500">No incidents found.</div>
          )}
        </div>
      </div>
    </div>
  );
}
