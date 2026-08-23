import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils.ts';
import { Wrench, CheckCircle2, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';

export function StaffDashboard() {
  const [incidents, setIncidents] = useState<any[]>([]);
  const [isAvailable, setIsAvailable] = useState<boolean>(true); // Assume true initially or fetch from user object
  const { token, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/incidents', {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(r => r.json())
    .then(data => {
      if (Array.isArray(data)) {
        const assigned = data.filter(i => i.assignedTo === user?.id && i.status !== 'CLOSED');
        setIncidents(assigned);
      }
    });
  }, [token, user]);

  const toggleAvailability = async () => {
    const newState = !isAvailable;
    setIsAvailable(newState);
    try {
      await fetch('/api/auth/availability', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isAvailable: newState })
      });
    } catch (e) {
      console.error(e);
      setIsAvailable(!newState); // revert on error
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-4xl font-display gta-gradient uppercase tracking-wide text-white">Technician Dashboard</h1>
          <p className="text-sm text-zinc-500">Your assigned maintenance tasks.</p>
        </div>
        <button 
          onClick={toggleAvailability}
          className={cn(
            "px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-sm border",
            isAvailable 
              ? "bg-emerald-950/30 text-emerald-400 border-emerald-500/30 hover:bg-emerald-900/50" 
              : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:bg-zinc-800"
          )}
        >
          {isAvailable ? "Status: Available" : "Status: Busy"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {incidents.map((inc, i) => (
          <motion.div 
            key={inc.id} 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={cn(
              "backdrop-blur-md rounded-2xl border p-6 shadow-sm flex flex-col h-full transition-all hover:shadow-lg",
              inc.severity === 'CRITICAL' ? "bg-red-950/20 border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.2)]" : "bg-zinc-950/80 border-pink-500/20"
            )}
          >
            <div className="flex justify-between items-start mb-4">
              <span className="px-2.5 py-1 bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-md text-xs font-bold font-mono">{inc.id}</span>
              <span className={cn("px-2.5 py-1 rounded-md text-xs font-bold", 
                inc.severity === 'CRITICAL' ? 'bg-red-950/50 text-red-500 border border-red-500/30' :
                inc.severity === 'HIGH' ? 'bg-orange-950/50 text-orange-500 border border-orange-500/30' :
                'bg-yellow-950/50 text-yellow-500 border border-yellow-500/30'
              )}>
                {inc.severity}
              </span>
            </div>
            
            <h3 className="font-bold text-white text-lg mb-1 flex items-start gap-2">
              {inc.severity === 'CRITICAL' && <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />}
              {inc.title}
            </h3>
            <p className="text-sm text-zinc-500 mb-4 flex-1 line-clamp-3">{inc.description}</p>
            
            <div className="pt-4 border-t border-cyan-500/20 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-500">Status</span>
                <span className="font-medium text-white">{inc.status}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-500">Location</span>
                <span className="font-medium text-white">{inc.location}</span>
              </div>
            </div>

            <button 
              onClick={() => navigate(`/incidents/${inc.id}`)}
              className={cn(
                "mt-6 w-full py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2",
                inc.severity === 'CRITICAL' 
                  ? "bg-red-600 text-white hover:bg-red-700 shadow-[0_0_15px_rgba(220,38,38,0.4)]" 
                  : "bg-cyan-950/50 text-cyan-400 border border-cyan-500/30 hover:bg-cyan-900/50"
              )}
            >
              {inc.status === 'ASSIGNED' ? <><Wrench className="w-4 h-4" /> Start Work</> : <><CheckCircle2 className="w-4 h-4" /> View Details</>}
            </button>
          </motion.div>
        ))}

        {incidents.length === 0 && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="col-span-full p-12 text-center bg-zinc-950/80 backdrop-blur-md rounded-2xl border border-pink-500/20"
          >
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-white mb-1">All caught up!</h3>
            <p className="text-zinc-500 text-sm">You have no pending tasks assigned.</p>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
