import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useNavigate } from 'react-router-dom';
import { FileText, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export function StudentDashboard() {
  const [complaints, setComplaints] = useState<any[]>([]);
  const { token } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/complaints', {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(r => r.json())
    .then(data => {
      if (Array.isArray(data)) setComplaints(data);
    });
  }, [token]);

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'MERGED': return <span className="px-2.5 py-1 bg-purple-500/20 border border-purple-500/40 text-purple-300 rounded-md text-xs font-medium">Merged into Incident</span>;
      case 'PENDING_ANALYSIS': return <span className="px-2.5 py-1 bg-yellow-500/20 border border-yellow-500/40 text-yellow-300 rounded-md text-xs font-medium">Analyzing...</span>;
      default: return <span className="px-2.5 py-1 bg-pink-500/20 border border-pink-500/40 text-pink-400 rounded-md text-xs font-medium">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-col sm:flex-row gap-4">
        <div>
          <h1 className="text-4xl font-display gta-gradient uppercase tracking-wide text-white">My Reports</h1>
          <p className="text-sm text-zinc-500">Track the status of your infrastructure reports.</p>
        </div>
        <button 
          onClick={() => navigate('/student/report')}
          className="bg-gradient-to-r from-pink-500 via-purple-500 to-orange-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:from-pink-600 hover:to-orange-600 shadow-[0_0_15px_rgba(236,72,153,0.3)] transition-all"
        >
          New Report
        </button>
      </div>

      {complaints.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-zinc-950/80 backdrop-blur-md rounded-xl border border-pink-500/20 p-12 text-center"
        >
          <FileText className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-white mb-1">No reports yet</h3>
          <p className="text-zinc-500 text-sm">You haven't submitted any infrastructure reports.</p>
        </motion.div>
      ) : (
        <div className="grid gap-4">
          {complaints.map((c, i) => (
            <motion.div 
              key={c.id} 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={cn(
                "bg-zinc-950/80 backdrop-blur-md rounded-xl border p-5 hover:shadow-lg transition-all",
                c.aiSeverity === 'CRITICAL' ? 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)]' : 'border-pink-500/20'
              )}
            >
              <div className="flex justify-between items-start mb-3 gap-4 flex-col sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-display text-xl uppercase tracking-wider text-white line-clamp-1 flex items-center gap-2">
                    {c.aiSeverity === 'CRITICAL' && <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />}
                    {c.description}
                  </h3>
                  <p className="text-sm text-zinc-500 mt-1 flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    {new Date(c.createdAt).toLocaleDateString()} at {c.location}
                  </p>
                </div>
                {getStatusBadge(c.status)}
              </div>
              
              {c.aiCategory && (
                <div className="mt-4 pt-4 border-t border-cyan-500/20 flex flex-wrap gap-2">
                  <span className="px-2 py-1 bg-zinc-900 border border-zinc-800 text-zinc-300 rounded text-xs font-medium">Category: {c.aiCategory}</span>
                  {c.aiSeverity && <span className={cn("px-2 py-1 border rounded text-xs font-medium", c.aiSeverity === 'CRITICAL' ? 'bg-red-950/50 border-red-500 text-red-400' : 'bg-zinc-900 border-zinc-800 text-zinc-300')}>Severity: {c.aiSeverity}</span>}
                  {c.incidentId && (
                    <button 
                      onClick={() => navigate(`/incidents/${c.incidentId}`)}
                      className="px-2 py-1 bg-cyan-950/50 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-900/50 rounded text-xs font-medium transition-colors"
                    >
                      View Incident {c.incidentId}
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
