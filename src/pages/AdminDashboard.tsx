import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, TrendingUp, CheckCircle, Clock, ShieldAlert } from 'lucide-react';
import { cn } from '../lib/utils.ts';
import { motion } from 'motion/react';

export function AdminDashboard() {
  const [data, setData] = useState<any>(null);
  const { token } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/analytics/dashboard', {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(r => r.json())
    .then(setData);
  }, [token]);

  if (!data) return <div className="p-8 text-center text-zinc-500 animate-pulse">Loading dashboard...</div>;
  if (data.error) return <div className="p-8 text-center text-red-500 bg-red-950/20 border border-red-500/50 rounded-xl m-8">Error loading dashboard: {data.error}</div>;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-4xl font-display gta-gradient uppercase tracking-wide text-white">Infrastructure Overview</h1>
        <p className="text-sm text-zinc-500">Real-time status of campus facilities and open incidents.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-zinc-950/80 backdrop-blur-md p-5 rounded-2xl border border-pink-500/20 shadow-sm"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-zinc-500">Open Incidents</p>
              <h3 className="text-5xl font-display gta-gradient uppercase tracking-wide text-white mt-1">{data.stats.totalOpen}</h3>
            </div>
            <div className="p-2 bg-pink-500/10 text-pink-400 rounded-lg"><Clock className="w-5 h-5" /></div>
          </div>
        </motion.div>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={cn(
            "backdrop-blur-md p-5 rounded-2xl border shadow-sm transition-all",
            data.stats.critical > 0 
              ? "bg-red-950/30 border-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.2)] animate-pulse" 
              : "bg-zinc-950/80 border-pink-500/20"
          )}
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-zinc-400">Critical Priority</p>
              <h3 className="text-5xl font-display uppercase tracking-wide text-red-500 mt-1">{data.stats.critical}</h3>
            </div>
            <div className="p-2 bg-red-950/50 text-red-500 rounded-lg"><AlertTriangle className="w-5 h-5" /></div>
          </div>
        </motion.div>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-zinc-950/80 backdrop-blur-md p-5 rounded-2xl border border-pink-500/20 shadow-sm"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-zinc-500">Resolved This Week</p>
              <h3 className="text-5xl font-display text-green-500 uppercase tracking-wide mt-1">{data.stats.resolvedThisWeek}</h3>
            </div>
            <div className="p-2 bg-green-950/30 text-green-500 rounded-lg"><CheckCircle className="w-5 h-5" /></div>
          </div>
        </motion.div>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-zinc-950/80 backdrop-blur-md p-5 rounded-2xl border border-pink-500/20 shadow-sm"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-zinc-500">Resolution rate</p>
              <h3 className="text-5xl font-display text-emerald-500 uppercase tracking-wide mt-1">
                {data.stats.healthScore == null ? '—' : `${data.stats.healthScore}%`}
              </h3>
            </div>
            <div className="p-2 bg-emerald-950/30 text-emerald-500 rounded-lg"><TrendingUp className="w-5 h-5" /></div>
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Priority Incidents List */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="lg:col-span-2 bg-zinc-950/80 backdrop-blur-md rounded-2xl border border-pink-500/20 shadow-sm overflow-hidden"
        >
          <div className="p-5 border-b border-cyan-500/20 flex justify-between items-center">
            <h3 className="font-display text-xl uppercase tracking-wider text-white flex items-center gap-2">
              Highest Priority Incidents
              {data.stats.critical > 0 && <span className="flex h-3 w-3 relative"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span></span>}
            </h3>
            <button onClick={() => navigate('/admin/incidents')} className="text-sm text-pink-400 hover:text-pink-300 font-medium transition-colors">View All</button>
          </div>
          <div className="divide-y divide-zinc-800">
            {data.priorityIncidents.map((inc: any, i: number) => (
              <motion.div 
                whileHover={{ backgroundColor: "rgba(0,0,0,1)", paddingLeft: "1.5rem" }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                key={inc.id} 
                onClick={() => navigate(`/incidents/${inc.id}`)} 
                className={cn(
                  "p-5 cursor-pointer group border-l-4",
                  inc.severity === 'CRITICAL' ? 'border-l-red-500 bg-red-950/10' : 'border-l-transparent'
                )}
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-3">
                    <span className={cn("px-2 py-1 text-xs font-bold rounded-md", 
                      inc.severity === 'CRITICAL' ? 'bg-red-950/50 text-red-500 border border-red-500/30' :
                      inc.severity === 'HIGH' ? 'bg-orange-950/50 text-orange-500 border border-orange-500/30' :
                      'bg-yellow-950/50 text-yellow-500 border border-yellow-500/30'
                    )}>
                      {inc.severity}
                    </span>
                    <h4 className={cn("font-medium transition-colors", inc.severity === 'CRITICAL' ? 'text-red-100 group-hover:text-red-400' : 'text-white group-hover:text-pink-400')}>{inc.title}</h4>
                  </div>
                  <div className="text-right">
                    <div className={cn("inline-flex items-center justify-center w-8 h-8 rounded-full font-bold text-xs ring-2",
                      inc.severity === 'CRITICAL' ? 'bg-red-500 text-white ring-red-900/50 shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'bg-zinc-900 text-zinc-300 ring-zinc-700'
                    )}>
                      {inc.priorityScore}
                    </div>
                  </div>
                </div>
                <p className="text-sm text-zinc-400 line-clamp-1">{inc.description}</p>
                <div className="mt-3 flex items-center gap-3 text-xs text-zinc-600">
                  <span className="font-medium text-zinc-500">{inc.id}</span>
                  <span>•</span>
                  <span>{inc.category}</span>
                  <span>•</span>
                  <span>{inc.location}</span>
                </div>
              </motion.div>
            ))}
            {data.priorityIncidents.length === 0 && (
              <div className="p-8 text-center text-zinc-500">No active priority incidents.</div>
            )}
          </div>
        </motion.div>

        {/* Infrastructure Health Drilldown */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-zinc-950/80 backdrop-blur-md rounded-2xl border border-pink-500/20 shadow-sm"
        >
          <div className="p-5 border-b border-cyan-500/20">
            <h3 className="font-display text-xl uppercase tracking-wider text-white">Resolution by category</h3>
          </div>
          <div className="p-5 space-y-5">
            <p className="text-sm text-zinc-400">Incidents opened in the past 30 days plus older unresolved cases.</p>
            {!data.healthCategories.length && <p>No incidents in scope.</p>}
            {data.healthCategories.map((cat: any) => (
              <div key={cat.category}>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-zinc-300">{cat.category}</span>
                  <span className={cn("text-sm font-bold", 
                    cat.score < 70 ? 'text-red-500' : cat.score < 85 ? 'text-yellow-500' : 'text-emerald-500'
                  )}>{cat.score}%</span>
                </div>
                <div className="h-2 w-full bg-zinc-900 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${cat.score}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className={cn("h-full rounded-full",
                      cat.score < 70 ? 'bg-red-500' : cat.score < 85 ? 'bg-yellow-500' : 'bg-emerald-500'
                    )}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Flagged Students */}
      {data.recentFlags && data.recentFlags.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-red-950/20 backdrop-blur-md rounded-2xl border border-red-500/30 shadow-sm"
        >
          <div className="p-5 border-b border-red-500/20 flex justify-between items-center">
            <h3 className="font-display text-xl uppercase tracking-wider text-red-400 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5" />
              Student Conduct Alerts
            </h3>
          </div>
          <div className="divide-y divide-red-950/50">
            {data.recentFlags.map((flag: any) => (
              <div key={flag.id} className="p-5 flex items-start gap-4">
                <div className="bg-red-950/50 p-3 rounded-full text-red-500">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-medium text-red-200">{flag.user.name} <span className="text-red-400/50 text-sm">({flag.user.email})</span></h4>
                  <p className="text-sm text-red-300/80 mt-1">{flag.reason}</p>
                  <p className="text-xs text-red-500/60 mt-2">{new Date(flag.createdAt).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

    </motion.div>
  );
}
