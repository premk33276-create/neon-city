import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Zap,
  RotateCcw,
  Trash2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { useEmergency } from '../../context/EmergencyContext';
import { getSeverityBadgeClass } from '../../utils/formatters';
import { useNavigate } from 'react-router-dom';

export const SimulationModal: React.FC = () => {
  const {
    isSimulationModalOpen,
    setSimulationModalOpen,
    lastSimulationReport,
    runSimulation,
    resetSimulation,
  } = useEmergency();
  const navigate = useNavigate();

  if (!isSimulationModalOpen || !lastSimulationReport) return null;

  const r = lastSimulationReport;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setSimulationModalOpen(false)}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.96 }}
          className="relative z-10 w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#7C5CFF]/45 bg-[#101827] shadow-[0_0_50px_rgba(124,92,255,0.2)]"
        >
          {/* Header */}
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800 bg-[#101827]/95 backdrop-blur px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7C5CFF]/20 border border-[#7C5CFF]/50 text-[#00E5FF]">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-base font-bold text-[#F4F7FC]">
                    Simultaneous Emergency Outbreak Simulation
                  </h2>
                  <span className="rounded bg-[#00E5FF]/15 px-2 py-0.5 font-mono-tech text-[10px] text-[#00E5FF]">
                    {r.runId}
                  </span>
                </div>
                <p className="text-xs text-[#9AA8BD]">
                  Demonstrating priority-driven resource allocation under constrained fleet capacity
                </p>
              </div>
            </div>
            <button
              onClick={() => setSimulationModalOpen(false)}
              className="rounded-lg p-1.5 text-[#9AA8BD] hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            {/* KPI Summary Row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="rounded-xl border border-slate-800 bg-[#151E2F] p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#9AA8BD]">
                  Emergencies
                </div>
                <div className="mt-1 font-display text-xl font-bold text-[#F4F7FC]">
                  {r.totalEmergencies}
                </div>
              </div>
              <div className="rounded-xl border border-[#FF3B5C]/30 bg-[#FF3B5C]/10 p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#FF7B92]">
                  Critical
                </div>
                <div className="mt-1 font-display text-xl font-bold text-[#FF3B5C]">
                  {r.criticalCount}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#151E2F] p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#9AA8BD]">
                  Teams Free
                </div>
                <div className="mt-1 font-display text-xl font-bold text-[#00E5FF]">
                  {r.teamsAvailableBefore}
                </div>
              </div>
              <div className="rounded-xl border border-[#20D6A0]/30 bg-[#20D6A0]/10 p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#20D6A0]">
                  Teams Assigned
                </div>
                <div className="mt-1 font-display text-xl font-bold text-[#20D6A0]">
                  {r.teamsAssigned}
                </div>
              </div>
              <div className="rounded-xl border border-[#FFB020]/30 bg-[#FFB020]/10 p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#FFB020]">
                  Waiting Queue
                </div>
                <div className="mt-1 font-display text-xl font-bold text-[#FFB020]">
                  {r.incidentsWaiting}
                </div>
              </div>
              <div className="rounded-xl border border-[#7C5CFF]/35 bg-[#7C5CFF]/10 p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#B4A3FF]">
                  Efficiency
                </div>
                <div className="mt-1 font-display text-xl font-bold text-[#F4F7FC]">
                  {r.dispatchEfficiencyPct}%
                </div>
              </div>
            </div>

            {/* Conflict Summary Callout */}
            <div className="rounded-xl border border-[#00E5FF]/30 bg-[#080B14]/70 p-4 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-[#FFB020] shrink-0 mt-0.5" />
              <div className="text-xs text-[#F4F7FC] leading-relaxed">
                <span className="font-semibold text-[#00E5FF]">Allocation Decision Summary: </span>
                {r.conflictSummary}
              </div>
            </div>

            {/* Sorted Outbreak Allocation Feed */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#9AA8BD]">
                Priority-Sorted Triage & Dispatch Results (No Duplicate Team Assignments)
              </div>
              {r.allocations.map((item, idx) => (
                <motion.div
                  key={item.incidentId}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  className={`rounded-xl border p-4 ${
                    item.allocated
                      ? 'border-[#20D6A0]/30 bg-[#151E2F]'
                      : 'border-[#FFB020]/35 bg-[#FFB020]/[0.06]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-tech text-xs font-bold text-[#9AA8BD]">
                        #{idx + 1}
                      </span>
                      <span className="font-mono-tech text-xs font-semibold text-[#00E5FF]">
                        {item.incidentId}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 font-mono-tech text-[10px] font-bold ${getSeverityBadgeClass(
                          item.classification
                        )}`}
                      >
                        {item.priorityScore}/100 · {item.classification}
                      </span>
                      <span className="text-xs font-semibold text-[#F4F7FC]">
                        {item.title}
                      </span>
                    </div>

                    {item.allocated ? (
                      <div className="flex items-center gap-2 rounded-lg bg-[#20D6A0]/15 border border-[#20D6A0]/35 px-2.5 py-1 text-xs font-semibold text-[#20D6A0]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          DISPATCHED: {item.teamId} ({item.distanceKm} km · ~{item.etaMinutes}m)
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 rounded-lg bg-[#FFB020]/15 border border-[#FFB020]/35 px-2.5 py-1 text-xs font-semibold text-[#FFB020]">
                        <Clock className="h-3.5 w-3.5" />
                        <span>AWAITING RESOURCES</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9AA8BD]">
                    <span>
                      <strong className="text-[#F4F7FC]">Decision Rationale:</strong> {item.reason}
                    </span>
                    <button
                      onClick={() => {
                        setSimulationModalOpen(false);
                        navigate(`/tracking/${item.incidentId}`);
                      }}
                      className="flex items-center gap-1 text-[#00E5FF] hover:underline cursor-pointer"
                    >
                      Inspect Incident <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
              <button
                onClick={() => {
                  resetSimulation();
                  setSimulationModalOpen(false);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-[#FF3B5C]/40 bg-[#FF3B5C]/10 px-4 py-2 text-xs font-semibold text-[#FF7B92] hover:bg-[#FF3B5C]/20 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                RESET SIMULATION
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => runSimulation()}
                  className="flex items-center gap-1.5 rounded-lg border border-[#7C5CFF]/50 bg-[#7C5CFF]/20 px-4 py-2 text-xs font-semibold text-[#D6CCFF] hover:bg-[#7C5CFF]/30 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  RUN SIMULATION AGAIN
                </button>
                <button
                  onClick={() => setSimulationModalOpen(false)}
                  className="rounded-lg bg-[#00E5FF] px-5 py-2 text-xs font-bold text-[#080B14] hover:bg-[#33ECFF] cursor-pointer"
                >
                  VIEW LIVE DASHBOARD
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
