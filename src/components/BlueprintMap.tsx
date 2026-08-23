import React, { useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { AlertCircle } from 'lucide-react';

interface Room {
  id: string;
  name: string;
  type: string;
  gridArea: string;
}

interface Floor {
  id: number;
  name: string;
  rooms: Room[];
}

const floors: Floor[] = [
  {
    id: 1,
    name: 'Ground Floor',
    rooms: [
      { id: 'G-101', name: 'Main Hall', type: 'hall', gridArea: '1 / 1 / 3 / 3' },
      { id: 'G-102', name: 'Cafeteria', type: 'food', gridArea: '1 / 3 / 2 / 5' },
      { id: 'G-103', name: 'Restrooms', type: 'utility', gridArea: '2 / 3 / 3 / 4' },
      { id: 'G-104', name: 'Admin Office', type: 'office', gridArea: '2 / 4 / 3 / 5' },
      { id: 'G-105', name: 'Library', type: 'study', gridArea: '3 / 1 / 5 / 5' },
    ]
  },
  {
    id: 2,
    name: 'First Floor',
    rooms: [
      { id: 'F-201', name: 'Computer Lab A', type: 'lab', gridArea: '1 / 1 / 2 / 3' },
      { id: 'F-202', name: 'Server Room', type: 'utility', gridArea: '1 / 3 / 2 / 4' },
      { id: 'F-203', name: 'Staff Lounge', type: 'office', gridArea: '1 / 4 / 2 / 5' },
      { id: 'F-204', name: 'Lecture Room 1', type: 'hall', gridArea: '2 / 1 / 5 / 3' },
      { id: 'F-205', name: 'Lecture Room 2', type: 'hall', gridArea: '2 / 3 / 5 / 5' },
    ]
  }
];

interface BlueprintMapProps {
  mode: 'view' | 'select';
  selectedRoom?: string | null;
  onSelectRoom?: (roomId: string) => void;
  incidents?: any[];
  onIncidentClick?: (incidentId: string) => void;
}

export function BlueprintMap({ mode, selectedRoom, onSelectRoom, incidents = [], onIncidentClick }: BlueprintMapProps) {
  const [activeFloorId, setActiveFloorId] = useState<number>(1);

  const activeFloor = floors.find(f => f.id === activeFloorId)!;

  const getIncidentsForRoom = (roomId: string) => {
    return incidents.filter(i => i.location === roomId && (i.status !== 'RESOLVED' && i.status !== 'CLOSED'));
  };

  const getHighestSeverity = (roomIncidents: any[]) => {
    if (roomIncidents.some(i => i.severity === 'CRITICAL')) return 'CRITICAL';
    if (roomIncidents.some(i => i.severity === 'HIGH')) return 'HIGH';
    if (roomIncidents.some(i => i.severity === 'MEDIUM')) return 'MEDIUM';
    if (roomIncidents.length > 0) return 'LOW';
    return null;
  };

  return (
    <div className="w-full h-full flex flex-col bg-black border border-pink-500/20 rounded-2xl overflow-hidden shadow-[0_0_40px_rgba(236,72,153,0.05)]">
      {/* Floor Selector Header */}
      <div className="flex items-center gap-2 p-4 bg-zinc-950/80 border-b border-pink-500/20">
        <div className="text-pink-500 font-display text-xl uppercase tracking-wider mr-4">Blueprint</div>
        <div className="flex gap-2">
          {floors.map(floor => (
            <button
              key={floor.id}
              onClick={() => setActiveFloorId(floor.id)}
              className={cn(
                "px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-300",
                activeFloorId === floor.id 
                  ? "bg-gradient-to-r from-pink-500 to-orange-500 text-white shadow-[0_0_15px_rgba(236,72,153,0.4)]"
                  : "bg-zinc-900 text-zinc-500 hover:text-zinc-300 border border-zinc-800"
              )}
            >
              {floor.name}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Canvas */}
      <div className="flex-1 p-2 md:p-6 relative bg-[#050510] flex items-center justify-center overflow-auto">
        {/* Subtle grid background */}
        <div 
          className="absolute inset-0 opacity-[0.03]"
          style={{ 
            backgroundImage: 'linear-gradient(#f701c4 1px, transparent 1px), linear-gradient(90deg, #f701c4 1px, transparent 1px)',
            backgroundSize: '20px 20px'
          }}
        />

        <div 
          className="relative w-full h-full min-w-[400px] min-h-[400px] max-w-5xl mx-auto grid gap-2 md:gap-4 p-2 md:p-4 border-2 border-cyan-500/20 bg-cyan-950/10 rounded-xl"
          style={{
            gridTemplateColumns: 'repeat(4, 1fr)',
            gridTemplateRows: 'repeat(4, 1fr)',
          }}
        >
          {activeFloor.rooms.map((room, index) => {
            const isSelected = selectedRoom === room.id;
            const roomIncidents = getIncidentsForRoom(room.id);
            const severity = getHighestSeverity(roomIncidents);
            
            return (
              <motion.div
                key={room.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                onClick={() => mode === 'select' && onSelectRoom && onSelectRoom(room.id)}
                className={cn(
                  "relative flex flex-col items-center justify-center p-2 rounded-lg transition-all duration-300 backdrop-blur-sm group select-none",
                  mode === 'select' ? "cursor-pointer" : "",
                  isSelected
                    ? "bg-pink-500/20 border-2 border-pink-500 shadow-[0_0_20px_rgba(236,72,153,0.4)] z-10"
                    : "bg-cyan-950/30 border border-cyan-500/40 hover:bg-cyan-900/40 hover:border-cyan-400",
                  severity === 'CRITICAL' && !isSelected && "border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)] bg-red-950/30",
                  severity === 'HIGH' && !isSelected && "border-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.3)] bg-orange-950/30"
                )}
                style={{ gridArea: room.gridArea }}
              >
                <span className={cn(
                  "text-xs md:text-sm font-display tracking-wider uppercase opacity-80",
                  isSelected ? "text-pink-300" : "text-cyan-400"
                )}>
                  {room.id}
                </span>
                <span className={cn(
                  "text-[10px] md:text-xs text-center mt-1 font-medium",
                  isSelected ? "text-white" : "text-zinc-400"
                )}>
                  {room.name}
                </span>

                {/* Incident Markers */}
                {roomIncidents.length > 0 && mode === 'view' && (
                  <div className="absolute top-2 right-2 flex gap-1">
                    {roomIncidents.slice(0, 3).map((incident, i) => (
                      <div 
                        key={incident.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onIncidentClick) onIncidentClick(incident.id);
                        }}
                        className={cn(
                          "w-4 h-4 rounded-full flex items-center justify-center cursor-pointer hover:scale-125 transition-transform",
                          incident.severity === 'CRITICAL' ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]' :
                          incident.severity === 'HIGH' ? 'bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.8)]' :
                          'bg-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.8)]'
                        )}
                        title={incident.title}
                      >
                        <span className="text-[8px] text-white font-bold">{i === 2 && roomIncidents.length > 3 ? '+' : '!'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
