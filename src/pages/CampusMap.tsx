import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { BlueprintMap } from '../components/BlueprintMap';

export function CampusMap() {
  const { token, user } = useAuth();
  const [incidents, setIncidents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchIncidents = async () => {
      try {
        const res = await fetch('/api/incidents', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        setIncidents(data);
      } catch (err) {
        console.error('Failed to fetch incidents', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchIncidents();
  }, [token]);

  const handleIncidentClick = (incidentId: string) => {
    if (user?.role === 'ADMIN') navigate(`/admin/incidents/${incidentId}`);
    else if (user?.role === 'STAFF') navigate(`/incidents/${incidentId}`);
  };

  return (
    <div className="h-[calc(100vh-6rem)] md:h-[calc(100vh-4rem)] flex flex-col space-y-6">
      <div>
        <h1 className="text-4xl font-display gta-gradient uppercase tracking-wide text-white">Live Incidents Map</h1>
        <p className="text-sm text-zinc-500">Tracking {incidents.filter(i => i.status !== 'RESOLVED' && i.status !== 'CLOSED').length} active issues</p>
      </div>

      <div className="flex-1 w-full rounded-2xl overflow-hidden relative">
        <BlueprintMap 
          mode="view" 
          incidents={incidents} 
          onIncidentClick={handleIncidentClick} 
        />
      </div>
    </div>
  );
}
