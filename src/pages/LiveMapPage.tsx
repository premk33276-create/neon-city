import React from 'react';
import { motion } from 'framer-motion';
import { Map as MapIcon, MapPin, Radio } from 'lucide-react';
import { CityOperationsMap } from '../components/map/CityOperationsMap';
import { useEmergency } from '../context/EmergencyContext';

export const LiveMapPage: React.FC = () => {
  const { zoneInsights, prioritizedIncidents, teams } = useEmergency();

  const activeRoutes = prioritizedIncidents.filter(
    ({ incident }) =>
      incident.assignedTeamId &&
      incident.status !== 'RESOLVED' &&
      incident.status !== 'CLOSED'
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[#F4F7FC] flex items-center gap-2">
            <MapIcon className="h-5 w-5 text-[#00E5FF]" />
            Neon City Live Operational Map
          </h1>
          <p className="text-xs text-[#9AA8BD]">
            Geospatial incident clustering, fleet positions & approximate dispatch corridors (simulated coordinates)
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#151E2F] px-3 py-1.5 text-[11px] font-mono-tech text-[#9AA8BD]">
          <Radio className="h-3.5 w-3.5 text-[#00E5FF]" />
          <span>OSM + Tactical Vector Fallback Ready</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-9">
          <CityOperationsMap heightClass="h-[580px]" />
        </div>

        <div className="xl:col-span-3 space-y-4">
          <div className="card-surface rounded-xl p-4 space-y-3">
            <h2 className="font-display text-sm font-bold text-[#F4F7FC] flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#00E5FF]" /> Zone Concentration
            </h2>
            <div className="space-y-2">
              {zoneInsights.map((z) => (
                <div
                  key={z.zone}
                  className="rounded-lg border border-slate-800 bg-[#080B14]/70 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#F4F7FC]">{z.zone}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono-tech text-[9px] font-bold ${
                        z.concentrationLevel === 'HIGH'
                          ? 'bg-[#FF3B5C]/20 text-[#FF3B5C]'
                          : z.concentrationLevel === 'ELEVATED'
                            ? 'bg-[#FFB020]/20 text-[#FFB020]'
                            : 'bg-[#20D6A0]/20 text-[#20D6A0]'
                      }`}
                    >
                      {z.concentrationLevel}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#9AA8BD]">
                    {z.activeCount} active · {z.criticalCount} critical · {z.totalPeopleAffected} affected
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card-surface rounded-xl p-4 space-y-3">
            <h2 className="font-display text-sm font-bold text-[#F4F7FC]">
              Active Dispatch Vectors ({activeRoutes.length})
            </h2>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {activeRoutes.map(({ incident }) => {
                const unit = teams.find((t) => t.id === incident.assignedTeamId);
                return (
                  <div
                    key={incident.id}
                    className="rounded-lg border border-slate-800 bg-[#080B14]/70 p-2.5 text-[11px]"
                  >
                    <div className="flex items-center justify-between font-mono-tech">
                      <span className="text-[#20D6A0] font-bold">{unit?.id}</span>
                      <span className="text-[#9AA8BD]">→</span>
                      <span className="text-[#00E5FF] font-bold">{incident.id}</span>
                    </div>
                    <div className="mt-1 text-[#F4F7FC] truncate">{incident.zone}</div>
                    <div className="text-[10px] text-[#9AA8BD]">{incident.status}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
