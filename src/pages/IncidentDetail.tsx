import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, BrainCircuit, Users, MapPin, AlertTriangle, ShieldAlert, CheckCircle2, Clock, Check, Search, ChevronDown } from 'lucide-react';
import { cn } from '../lib/utils.ts';

export function IncidentDetail() {
  const { id } = useParams<{ id: string }>();
  const [incident, setIncident] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [isStaffDropdownOpen, setIsStaffDropdownOpen] = useState(false);
  const [staffSearchQuery, setStaffSearchQuery] = useState('');
  const { token, user } = useAuth();
  const navigate = useNavigate();

  const filteredStaff = staffList.filter(s => 
    s.name.toLowerCase().includes(staffSearchQuery.toLowerCase()) || 
    (s.specialty && s.specialty.toLowerCase().includes(staffSearchQuery.toLowerCase()))
  );

  useEffect(() => {
    fetch(`/api/incidents/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(r => r.json())
    .then(data => {
      setIncident(data);
      setIsLoading(false);
    });

    if (user?.role === 'ADMIN') {
      fetch('/api/incidents/staff/available', {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) setStaffList(data);
      });
    }
  }, [id, token, user]);

  const updateStatus = async (status: string) => {
    try {
      await fetch(`/api/incidents/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status })
      });
      // Refresh
      const r = await fetch(`/api/incidents/${id}`, { headers: { Authorization: `Bearer ${token}` }});
      setIncident(await r.json());
    } catch (e) {
      console.error(e);
    }
  };

  const assignStaff = async (assigneeId: number) => {
    try {
      await fetch(`/api/incidents/${id}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ assigneeId })
      });
      const r = await fetch(`/api/incidents/${id}`, { headers: { Authorization: `Bearer ${token}` }});
      setIncident(await r.json());
    } catch (e) {
      console.error(e);
    }
  };

  if (isLoading) return <div className="p-8 text-center text-zinc-500 animate-pulse">Loading incident...</div>;
  if (!incident) return <div className="p-8 text-center text-red-500">Incident not found.</div>;

  let reasons = [];
  try {
    reasons = JSON.parse(incident.priorityReasons);
  } catch(e) {}

  const timeline = [
    {
      title: 'Incident Reported',
      status: 'REPORTED',
      timestamp: incident.createdAt,
      actor: 'System / Users',
      completed: true,
      active: incident.status === 'REPORTED'
    },
    {
      title: 'AI Analysis & Verification',
      status: 'VERIFIED',
      timestamp: incident.createdAt, 
      actor: 'CampusFix AI',
      completed: incident.status !== 'REPORTED',
      active: incident.status === 'AI ANALYZED' || incident.status === 'VERIFIED'
    },
    {
      title: 'Staff Assigned',
      status: 'ASSIGNED',
      timestamp: incident.assignedTo ? incident.updatedAt : null,
      actor: incident.assignee ? `Assigned to ${incident.assignee.name}` : 'Pending Assignment',
      completed: !!incident.assignedTo || ['IN PROGRESS', 'RESOLVED', 'CLOSED'].includes(incident.status),
      active: incident.status === 'ASSIGNED'
    },
    {
      title: 'Work In Progress',
      status: 'IN PROGRESS',
      timestamp: ['IN PROGRESS', 'RESOLVED', 'CLOSED'].includes(incident.status) ? incident.updatedAt : null,
      actor: incident.assignee?.name || 'Staff',
      completed: ['IN PROGRESS', 'RESOLVED', 'CLOSED'].includes(incident.status),
      active: incident.status === 'IN PROGRESS'
    },
    {
      title: 'Issue Resolved',
      status: 'RESOLVED',
      timestamp: ['RESOLVED', 'CLOSED'].includes(incident.status) ? (incident.resolvedAt || incident.updatedAt) : null,
      actor: incident.assignee?.name || 'Staff',
      completed: ['RESOLVED', 'CLOSED'].includes(incident.status),
      active: incident.status === 'RESOLVED' || incident.status === 'CLOSED'
    }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl mx-auto">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-sm font-medium text-zinc-500 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="px-2.5 py-1 bg-zinc-800 text-zinc-300 rounded-md text-xs font-bold font-mono tracking-wide">{incident.id}</span>
            <span className="px-2.5 py-1 bg-pink-500/20 text-pink-400 rounded-md text-xs font-bold">{incident.status}</span>
          </div>
          <h1 className="text-5xl font-display gta-gradient uppercase tracking-wide text-white">{incident.title}</h1>
          <p className="flex items-center gap-2 mt-2 text-zinc-500 text-sm">
            <MapPin className="w-4 h-4" /> {incident.location} • {incident.category}
          </p>
        </div>

        {/* Action Buttons based on role */}
        <div className="flex gap-3">
          {(user?.role === 'STAFF' || user?.role === 'ADMIN') && incident.status !== 'RESOLVED' && incident.status !== 'CLOSED' && (
            <>
              {incident.status !== 'IN PROGRESS' && (
                <button onClick={() => updateStatus('IN PROGRESS')} className="px-4 py-2 bg-gradient-to-r from-pink-500 via-purple-500 to-orange-500 text-white rounded-lg text-sm font-medium hover:from-pink-600 hover:to-orange-600 transition-colors">
                  Mark In Progress
                </button>
              )}
              <button onClick={() => updateStatus('RESOLVED')} className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> Mark Resolved
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content (Left) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-zinc-950/80 backdrop-blur-md rounded-2xl border border-pink-500/20 p-6 shadow-sm">
            <h3 className="font-display text-xl uppercase tracking-wider text-white mb-4">AI Incident Summary</h3>
            <p className="text-zinc-300 leading-relaxed whitespace-pre-wrap">{incident.description}</p>
          </div>

          {/* Status Timeline */}
          <div className="bg-zinc-950/80 backdrop-blur-md rounded-2xl border border-pink-500/20 shadow-sm p-6">
            <h3 className="font-display text-xl uppercase tracking-wider text-white mb-6">Status History</h3>
            <div className="relative border-l-2 border-zinc-800 ml-3 space-y-8">
              {timeline.map((step, idx) => (
                <div key={idx} className="relative pl-6">
                  <div className={cn(
                    "absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 bg-zinc-950",
                    step.completed ? "border-pink-500 bg-pink-500/20" : "border-zinc-700",
                    step.active ? "border-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]" : ""
                  )}>
                    {step.completed && <Check className="w-2.5 h-2.5 text-pink-500 mx-auto mt-[1px]" />}
                  </div>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                    <div>
                      <h4 className={cn("text-sm font-bold uppercase tracking-wider", step.completed || step.active ? "text-white" : "text-zinc-600")}>
                        {step.title}
                      </h4>
                      <p className="text-xs text-zinc-500 mt-1">{step.actor}</p>
                    </div>
                    {step.timestamp && (
                      <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-mono bg-zinc-900/50 px-2 py-1 rounded-md">
                        <Clock className="w-3 h-3" />
                        {new Date(step.timestamp).toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-zinc-950/80 backdrop-blur-md rounded-2xl border border-pink-500/20 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-cyan-500/20 flex items-center gap-2 bg-black/50">
              <Users className="w-5 h-5 text-zinc-500" />
              <h3 className="font-display text-xl uppercase tracking-wider text-white">Merged Reports ({incident.complaints?.length || 0})</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {incident.complaints?.map((c: any) => (
                <div key={c.id} className="p-5">
                  <p className="text-zinc-200 text-sm mb-2">"{c.description}"</p>
                  <div className="flex gap-2 text-xs text-zinc-500">
                    <span>{new Date(c.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar (Right) */}
        <div className="space-y-6">
          {/* Priority Score Engine UI */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-lg overflow-hidden text-slate-300">
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-white">
                <BrainCircuit className="w-5 h-5 text-blue-400" />
                <h3 className="font-semibold">AI Priority Engine</h3>
              </div>
              <div className="text-5xl font-display gta-gradient uppercase tracking-wide text-white tracking-tighter">{incident.priorityScore}</div>
            </div>
            <div className="p-6 bg-slate-950">
              <p className="text-xs uppercase tracking-wider text-zinc-500 font-semibold mb-4">Explainability Scorecard</p>
              <div className="space-y-3">
                {reasons.map((r: any, i: number) => (
                  <div key={i} className="flex justify-between items-center text-sm">
                    <span className="text-zinc-600">{r.reason}</span>
                    <span className="text-emerald-400 font-mono font-medium">+{r.score}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Metrics */}
          <div className="bg-zinc-950/80 backdrop-blur-md rounded-2xl border border-pink-500/20 p-6 shadow-sm space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">Severity</p>
              <div className="flex items-center gap-2">
                <AlertTriangle className={cn("w-5 h-5", incident.severity === 'CRITICAL' ? 'text-red-500' : 'text-orange-500')} />
                <span className="font-medium text-white">{incident.severity}</span>
              </div>
            </div>
            <div className="pt-4 border-t border-cyan-500/20">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">Safety Risk</p>
              <div className="flex items-center gap-2">
                <ShieldAlert className={cn("w-5 h-5", incident.safetyRisk === 'CRITICAL' ? 'text-red-500' : 'text-orange-500')} />
                <span className="font-medium text-white">{incident.safetyRisk}</span>
              </div>
            </div>
            <div className="pt-4 border-t border-cyan-500/20">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">Assigned Technician</p>
              {user?.role === 'ADMIN' && (incident.status !== 'RESOLVED' && incident.status !== 'CLOSED') ? (
                <div className="relative">
                  <button
                    onClick={() => setIsStaffDropdownOpen(!isStaffDropdownOpen)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm text-zinc-300 focus:ring-2 focus:ring-pink-500 outline-none flex items-center justify-between transition-colors hover:border-zinc-700"
                  >
                    <span>{incident.assignedTo ? (incident.assignee?.name || 'Unknown Staff') : '-- Assign a Technician --'}</span>
                    <ChevronDown className={cn("w-4 h-4 transition-transform", isStaffDropdownOpen && "rotate-180")} />
                  </button>
                  
                  {isStaffDropdownOpen && (
                    <div className="absolute top-full left-0 w-full mt-2 bg-zinc-900 border border-zinc-800 rounded-lg shadow-xl overflow-hidden z-20 flex flex-col">
                      <div className="p-2 border-b border-zinc-800 relative">
                        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                        <input 
                          type="text" 
                          placeholder="Search by name or specialty..."
                          value={staffSearchQuery}
                          onChange={(e) => setStaffSearchQuery(e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-md py-1.5 pl-8 pr-3 text-sm text-zinc-300 focus:outline-none focus:border-pink-500/50 transition-colors"
                        />
                      </div>
                      <div className="max-h-48 overflow-y-auto p-1 scrollbar-thin scrollbar-thumb-zinc-700">
                        {filteredStaff.length === 0 ? (
                          <div className="p-3 text-center text-zinc-500 text-xs">No technicians found.</div>
                        ) : (
                          filteredStaff.map(staff => (
                            <button
                              key={staff.id}
                              disabled={!staff.isAvailable}
                              onClick={() => {
                                assignStaff(staff.id);
                                setIsStaffDropdownOpen(false);
                                setStaffSearchQuery('');
                              }}
                              className={cn(
                                "w-full text-left px-3 py-2 rounded-md text-sm flex items-center justify-between mb-1 last:mb-0 transition-colors",
                                !staff.isAvailable ? "opacity-50 cursor-not-allowed bg-zinc-950/50" : "hover:bg-zinc-800",
                                incident.assignedTo === staff.id && "bg-pink-500/10 text-pink-400"
                              )}
                            >
                              <div>
                                <div className="font-medium text-white">{staff.name}</div>
                                {staff.specialty && <div className="text-xs text-zinc-500 mt-0.5">{staff.specialty}</div>}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className={cn(
                                  "w-2 h-2 rounded-full",
                                  staff.isAvailable ? "bg-emerald-500" : "bg-red-500"
                                )} />
                                <span className="text-xs text-zinc-500 hidden sm:inline-block">
                                  {staff.isAvailable ? 'Available' : 'Busy'}
                                </span>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <span className="font-medium text-white">{incident.assignee?.name || 'Unassigned'}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
