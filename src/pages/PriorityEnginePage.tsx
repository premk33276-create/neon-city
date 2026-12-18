import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu, ShieldCheck, SlidersHorizontal, RotateCcw, Info } from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { getSeverityBadgeClass } from '../utils/formatters';
import { useNavigate } from 'react-router-dom';

export const PriorityEnginePage: React.FC = () => {
  const {
    prioritizedIncidents,
    overrideIncidentPriority,
    clearPriorityOverride,
  } = useEmergency();
  const navigate = useNavigate();

  const [selectedId, setSelectedId] = useState<string>(
    prioritizedIncidents[0]?.incident.id ?? ''
  );
  const [overrideScore, setOverrideScore] = useState<number>(85);
  const [overrideReason, setOverrideReason] = useState<string>('');

  const selectedItem = useMemo(
    () =>
      prioritizedIncidents.find((p) => p.incident.id === selectedId) ??
      prioritizedIncidents[0],
    [prioritizedIncidents, selectedId]
  );

  const handleApplyOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    const ok = overrideIncidentPriority(
      selectedItem.incident.id,
      overrideScore,
      overrideReason
    );
    if (ok) setOverrideReason('');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[#F4F7FC] flex items-center gap-2">
            <Cpu className="h-5 w-5 text-[#00E5FF]" />
            Explainable Smart Priority Engine
          </h1>
          <p className="text-xs text-[#9AA8BD]">
            Transparent deterministic rule-based scoring (0–100 normalized). Prototype configurable triage weights, not clinical validation.
          </p>
        </div>
        <button
          onClick={() => navigate('/settings')}
          className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#151E2F] px-3.5 py-2 text-xs font-medium text-[#00E5FF] hover:border-[#00E5FF]/50 cursor-pointer"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" /> Configure Scoring Weights
        </button>
      </div>

      {/* Top Grid: Priority Queue List + Explainable Breakdown Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Ranked Incidents */}
        <div className="lg:col-span-5 card-surface rounded-xl overflow-hidden flex flex-col">
          <div className="border-b border-slate-800 px-4 py-3 text-xs font-semibold text-[#F4F7FC]">
            Auto-Sorted Incident Priority Ranking
          </div>
          <div className="divide-y divide-slate-800/70 max-h-[580px] overflow-y-auto">
            {prioritizedIncidents.map(({ incident, assessment, waitingMinutes }, idx) => {
              const isSelected = selectedItem?.incident.id === incident.id;
              return (
                <button
                  key={incident.id}
                  onClick={() => {
                    setSelectedId(incident.id);
                    setOverrideScore(assessment.effectiveScore);
                  }}
                  className={`w-full text-left px-4 py-3 transition flex items-center justify-between gap-3 cursor-pointer ${
                    isSelected
                      ? 'bg-[#00E5FF]/10 border-l-2 border-l-[#00E5FF]'
                      : 'hover:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tech text-[11px] text-[#9AA8BD]">
                        #{idx + 1}
                      </span>
                      <span className="font-mono-tech text-xs font-bold text-[#00E5FF]">
                        {incident.id}
                      </span>
                      {assessment.isOverridden && (
                        <span className="rounded bg-[#7C5CFF]/25 px-1.5 py-0.5 font-mono-tech text-[9px] text-[#B4A3FF]">
                          OVERRIDE
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-[#F4F7FC] truncate">
                      {incident.title}
                    </div>
                    <div className="text-[10px] text-[#9AA8BD]">
                      {incident.category} · {waitingMinutes}m wait · {incident.peopleAffected} affected
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-tech text-base font-bold text-[#F4F7FC]">
                      {assessment.effectiveScore}
                    </div>
                    <span
                      className={`inline-block rounded px-1.5 py-0.5 font-mono-tech text-[9px] font-bold ${getSeverityBadgeClass(
                        assessment.classification
                      )}`}
                    >
                      {assessment.classification}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Explainable Breakdown + Override Controls */}
        <div className="lg:col-span-7 space-y-5">
          {selectedItem && (
            <>
              <div className="card-surface rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tech text-sm font-bold text-[#00E5FF]">
                        {selectedItem.incident.id}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 font-mono-tech text-[10px] font-bold ${getSeverityBadgeClass(
                          selectedItem.assessment.classification
                        )}`}
                      >
                        {selectedItem.assessment.classification} TIER
                      </span>
                    </div>
                    <h2 className="mt-1 font-display text-base font-bold text-[#F4F7FC]">
                      {selectedItem.incident.title}
                    </h2>
                    <p className="mt-1 text-xs text-[#9AA8BD]">
                      {selectedItem.assessment.summary}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#00E5FF]/35 bg-[#080B14] px-4 py-2.5 text-center">
                    <div className="text-[10px] uppercase tracking-wider text-[#9AA8BD]">
                      Effective Score
                    </div>
                    <div className="font-display text-3xl font-bold text-[#00E5FF]">
                      {selectedItem.assessment.effectiveScore}
                      <span className="text-sm text-[#9AA8BD]">/100</span>
                    </div>
                  </div>
                </div>

                {/* Visual Score Breakdown */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#9AA8BD]">
                    Visual Factor Breakdown (Calculated: {selectedItem.assessment.calculatedScore}/100)
                  </div>
                  {selectedItem.assessment.breakdown.map((item) => {
                    const pct = Math.min(
                      100,
                      Math.round((item.rawPoints / Math.max(1, item.maxRawPoints)) * 100)
                    );
                    return (
                      <div
                        key={item.factor}
                        className="rounded-lg border border-slate-800 bg-[#080B14]/65 p-3"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#F4F7FC]">
                            {item.factor}:{' '}
                            <span className="text-[#00E5FF] font-normal">{item.label}</span>
                          </span>
                          <span className="font-mono-tech font-bold text-[#F4F7FC]">
                            +{item.normalizedPoints} pts{' '}
                            <span className="text-[#9AA8BD] font-normal">
                              ({item.rawPoints}/{item.maxRawPoints} raw)
                            </span>
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#00E5FF] to-[#7C5CFF]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="mt-1.5 text-[11px] text-[#9AA8BD]">{item.explanation}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#101827] p-3 flex items-start gap-2.5 text-[11px] text-[#9AA8BD]">
                  <Info className="h-4 w-4 text-[#00E5FF] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#F4F7FC]">Classification Bands:</strong> 80–100 CRITICAL · 60–79 HIGH · 35–59 MEDIUM · 0–34 LOW. Guardrails prevent low-priority overrides from blocking critical incidents.
                  </span>
                </div>
              </div>

              {/* Manual Priority Override Panel */}
              <div className="card-surface rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#7C5CFF]" />
                    <h3 className="font-display text-sm font-bold text-[#F4F7FC]">
                      Authorized Operator Priority Override
                    </h3>
                  </div>
                  {selectedItem.assessment.isOverridden && (
                    <button
                      onClick={() => clearPriorityOverride(selectedItem.incident.id)}
                      className="flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-[#00E5FF] hover:border-[#00E5FF] cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" /> Revert to Calculated
                    </button>
                  )}
                </div>

                <form onSubmit={handleApplyOverride} className="space-y-3 text-xs">
                  <div className="flex items-center gap-4">
                    <label className="text-[#9AA8BD] w-32">Override Score:</label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={overrideScore}
                      onChange={(e) => setOverrideScore(Number(e.target.value))}
                      className="flex-1 accent-[#7C5CFF]"
                    />
                    <span className="font-mono-tech font-bold text-sm text-[#00E5FF] w-14 text-right">
                      {overrideScore}/100
                    </span>
                  </div>

                  <div>
                    <label className="block text-[#9AA8BD] mb-1">
                      Mandatory Audit Reason *
                    </label>
                    <input
                      type="text"
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder="e.g., Field commander confirmed structural collapse hazard escalating"
                      className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC] focus:border-[#7C5CFF] focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-bold text-white hover:bg-[#8E73FF] cursor-pointer"
                    >
                      APPLY PRIORITY OVERRIDE & LOG AUDIT
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
};
