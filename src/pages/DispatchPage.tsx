import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Navigation,
  ShieldAlert,
  CheckCircle2,
  ArrowRight,
  GitCompare,
  Send,
} from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useEmergency } from '../context/EmergencyContext';
import { getSeverityBadgeClass } from '../utils/formatters';

export const DispatchPage: React.FC = () => {
  const {
    prioritizedIncidents,
    teams,
    conflicts,
    getRecommendationForIncident,
    dispatchTeamToIncident,
  } = useEmergency();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const unassignedActive = useMemo(
    () =>
      prioritizedIncidents.filter(
        ({ incident }) =>
          !incident.assignedTeamId &&
          incident.status !== 'RESOLVED' &&
          incident.status !== 'CLOSED'
      ),
    [prioritizedIncidents]
  );

  const paramId = searchParams.get('incident');
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>(
    paramId || unassignedActive[0]?.incident.id || ''
  );
  const [overrideReason, setOverrideReason] = useState('');

  const activeSelection = useMemo(() => {
    const found = unassignedActive.find((p) => p.incident.id === selectedIncidentId);
    return found ?? unassignedActive[0] ?? null;
  }, [unassignedActive, selectedIncidentId]);

  const recommendation = useMemo(() => {
    if (!activeSelection) return null;
    return getRecommendationForIncident(activeSelection.incident.id);
  }, [activeSelection, getRecommendationForIncident]);

  const availableTeamsCount = teams.filter(
    (t) => t.status === 'AVAILABLE' && !t.assignedIncidentId
  ).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[#F4F7FC] flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#00E5FF]" />
            Intelligent Dispatch Recommendation Engine
          </h1>
          <p className="text-xs text-[#9AA8BD]">
            Haversine distance, traffic-adjusted ETA, specialization matrix & duplicate-assignment prevention
          </p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-[#151E2F] px-3.5 py-2 text-xs">
          <span className="text-[#9AA8BD]">Available Pool: </span>
          <span className="font-mono-tech font-bold text-[#20D6A0]">
            {availableTeamsCount} Unit(s)
          </span>
          <span className="text-slate-600 mx-2">|</span>
          <span className="text-[#9AA8BD]">Waiting: </span>
          <span className="font-mono-tech font-bold text-[#FFB020]">
            {unassignedActive.length} Incident(s)
          </span>
        </div>
      </div>

      {/* Resource Conflict Detector */}
      {conflicts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {conflicts.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-[#FF3B5C]/35 bg-[#FF3B5C]/[0.07] p-3.5 flex items-start gap-3"
            >
              <ShieldAlert className="h-4 w-4 text-[#FF3B5C] shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="font-bold text-[#FF3B5C]">{c.title}</div>
                <div className="mt-0.5 text-[#F4F7FC]">{c.description}</div>
                <div className="mt-1 text-[11px] text-[#9AA8BD]">
                  Suggested mitigation: {c.recommendedAction}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {unassignedActive.length === 0 ? (
        <div className="card-surface rounded-xl p-10 text-center space-y-2">
          <CheckCircle2 className="h-10 w-10 text-[#20D6A0] mx-auto" />
          <h2 className="font-display text-base font-bold text-[#F4F7FC]">
            All Active Emergencies Have Assigned Response Teams
          </h2>
          <p className="text-xs text-[#9AA8BD]">
            No unassigned incidents are waiting in the queue. Report a new incident or run the live simulation to test scarce-resource dispatch.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Unassigned Queue Selector */}
          <div className="lg:col-span-4 card-surface rounded-xl overflow-hidden flex flex-col">
            <div className="border-b border-slate-800 px-4 py-3 text-xs font-semibold text-[#F4F7FC]">
              Unassigned Priority Queue ({unassignedActive.length})
            </div>
            <div className="divide-y divide-slate-800/70 max-h-[600px] overflow-y-auto">
              {unassignedActive.map(({ incident, assessment }) => {
                const isSelected = activeSelection?.incident.id === incident.id;
                return (
                  <button
                    key={incident.id}
                    onClick={() => setSelectedIncidentId(incident.id)}
                    className={`w-full text-left p-4 transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#00E5FF]/10 border-l-2 border-l-[#00E5FF]'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tech text-xs font-bold text-[#00E5FF]">
                        {incident.id}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 font-mono-tech text-[10px] font-bold ${getSeverityBadgeClass(
                          assessment.classification
                        )}`}
                      >
                        {assessment.effectiveScore}/100 · {assessment.classification}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[#F4F7FC]">
                      {incident.title}
                    </div>
                    <div className="mt-1 text-[11px] text-[#9AA8BD]">
                      {incident.category} · {incident.zone}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recommendation & What-If Panel */}
          <div className="lg:col-span-8 space-y-5">
            {activeSelection && recommendation && (
              <>
                <div className="card-surface rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] uppercase tracking-wider text-[#9AA8BD]">
                          INCIDENT: {activeSelection.incident.category.toUpperCase()}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 font-mono-tech text-[10px] font-bold ${getSeverityBadgeClass(
                            activeSelection.assessment.classification
                          )}`}
                        >
                          PRIORITY: {activeSelection.assessment.classification} (
                          {activeSelection.assessment.effectiveScore}/100)
                        </span>
                      </div>
                      <h2 className="mt-1 font-display text-base font-bold text-[#F4F7FC]">
                        {activeSelection.incident.id} — {activeSelection.incident.title}
                      </h2>
                      <p className="text-xs text-[#9AA8BD] mt-0.5">
                        {activeSelection.incident.location} · {activeSelection.incident.peopleAffected} affected
                      </p>
                    </div>
                    <button
                      onClick={() => navigate(`/tracking/${activeSelection.incident.id}`)}
                      className="flex items-center gap-1 text-xs text-[#00E5FF] hover:underline cursor-pointer"
                    >
                      Incident Timeline <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {recommendation.conflictWarning && (
                    <div className="rounded-lg border border-[#FFB020]/35 bg-[#FFB020]/10 px-3.5 py-2.5 text-xs text-[#FFB020]">
                      {recommendation.conflictWarning}
                    </div>
                  )}

                  {recommendation.recommended ? (
                    <div className="rounded-xl border border-[#00E5FF]/40 bg-gradient-to-br from-[#00E5FF]/[0.08] to-[#151E2F] p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-[11px] font-mono-tech uppercase tracking-widest text-[#00E5FF]">
                            Recommended Team · {recommendation.recommended.specializationMatch} MATCH
                          </div>
                          <div className="mt-1 font-display text-xl font-bold text-[#F4F7FC]">
                            {recommendation.recommended.team.id} —{' '}
                            {recommendation.recommended.team.name}
                          </div>
                          <div className="text-xs text-[#9AA8BD]">
                            {recommendation.recommended.team.category} ·{' '}
                            {recommendation.recommended.team.memberCount} personnel ·{' '}
                            {recommendation.recommended.team.currentLocation}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="rounded-lg bg-[#080B14]/80 border border-slate-700 px-3 py-2 text-center">
                            <div className="text-[10px] text-[#9AA8BD]">Distance</div>
                            <div className="font-mono-tech text-sm font-bold text-[#F4F7FC]">
                              {recommendation.recommended.distanceKm} km
                            </div>
                          </div>
                          <div className="rounded-lg bg-[#080B14]/80 border border-slate-700 px-3 py-2 text-center">
                            <div className="text-[10px] text-[#9AA8BD]">Est. Arrival</div>
                            <div className="font-mono-tech text-sm font-bold text-[#20D6A0]">
                              {recommendation.recommended.etaMinutes} min
                            </div>
                          </div>
                          <div className="rounded-lg bg-[#080B14]/80 border border-slate-700 px-3 py-2 text-center">
                            <div className="text-[10px] text-[#9AA8BD]">Fit Score</div>
                            <div className="font-mono-tech text-sm font-bold text-[#00E5FF]">
                              {recommendation.recommended.compositeScore}%
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-lg bg-[#080B14]/70 border border-slate-800 p-3 text-xs text-[#F4F7FC]">
                        <span className="font-semibold text-[#00E5FF]">Explainable Rationale: </span>
                        {recommendation.explanation}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="text-[11px] text-[#9AA8BD]">
                          Status:{' '}
                          <span className="font-mono-tech font-bold text-[#20D6A0]">
                            AVAILABLE
                          </span>{' '}
                          · Equipment: {recommendation.recommended.team.equipment.join(', ')}
                        </div>
                        <button
                          onClick={() =>
                            dispatchTeamToIncident(
                              activeSelection.incident.id,
                              recommendation.recommended!.team.id
                            )
                          }
                          className="flex items-center gap-2 rounded-lg bg-[#00E5FF] px-5 py-2.5 text-xs font-bold text-[#080B14] shadow-[0_0_20px_rgba(0,229,255,0.28)] hover:bg-[#33ECFF] cursor-pointer"
                        >
                          <Send className="h-3.5 w-3.5" />
                          DISPATCH TEAM {recommendation.recommended.team.id}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#FF3B5C]/40 bg-[#FF3B5C]/10 p-5 text-xs text-[#FF7B92]">
                      {recommendation.explanation}
                    </div>
                  )}
                </div>

                {/* Alternative Teams + What-If Dispatch Analysis */}
                {recommendation.whatIfMatrix.length > 0 && (
                  <div className="card-surface rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-sm font-bold text-[#F4F7FC] flex items-center gap-2">
                          <GitCompare className="h-4 w-4 text-[#7C5CFF]" />
                          What-If Dispatch Comparison & Alternative Units
                        </h3>
                        <p className="text-[11px] text-[#9AA8BD]">
                          Compare candidate ETAs or execute a Commander Override dispatch with audit reason
                        </p>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder="Optional Commander Override reason (required if bypassing critical queue protection)..."
                      className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC] focus:border-[#7C5CFF] focus:outline-none"
                    />

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-[#9AA8BD]">
                          <tr>
                            <th className="py-2 pr-3">Unit</th>
                            <th className="py-2 px-3">Category</th>
                            <th className="py-2 px-3">Distance</th>
                            <th className="py-2 px-3">ETA</th>
                            <th className="py-2 px-3">Suitability</th>
                            <th className="py-2 px-3">Tradeoff / Why Not Top</th>
                            <th className="py-2 pl-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {recommendation.whatIfMatrix.map((row) => {
                            const altInfo = recommendation.alternatives.find(
                              (a) => a.team.id === row.teamId
                            );
                            const isTop = recommendation.recommended?.team.id === row.teamId;
                            return (
                              <tr key={row.teamId} className="hover:bg-slate-800/30">
                                <td className="py-2.5 pr-3 font-mono-tech font-bold text-[#00E5FF]">
                                  {row.teamId}
                                  <div className="font-sans text-[11px] font-normal text-[#F4F7FC]">
                                    {row.teamName}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 text-[#9AA8BD]">{row.category}</td>
                                <td className="py-2.5 px-3 font-mono-tech text-[#F4F7FC]">
                                  {row.distanceKm} km
                                </td>
                                <td className="py-2.5 px-3 font-mono-tech text-[#20D6A0]">
                                  ~{row.etaMinutes} min
                                </td>
                                <td className="py-2.5 px-3 font-mono-tech font-bold text-[#F4F7FC]">
                                  {row.suitabilityPct}%
                                </td>
                                <td className="py-2.5 px-3 text-[11px] text-[#9AA8BD]">
                                  {isTop
                                    ? row.impactNote
                                    : altInfo?.exclusionOrTradeoff || row.impactNote}
                                </td>
                                <td className="py-2.5 pl-3 text-right">
                                  <button
                                    onClick={() =>
                                      dispatchTeamToIncident(
                                        activeSelection.incident.id,
                                        row.teamId,
                                        !isTop ? overrideReason || 'Operator selected alternative unit' : undefined
                                      )
                                    }
                                    className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                                      isTop
                                        ? 'bg-[#00E5FF] text-[#080B14]'
                                        : 'border border-slate-700 text-[#F4F7FC] hover:border-[#7C5CFF]'
                                    }`}
                                  >
                                    <Navigation className="h-3 w-3" />
                                    {isTop ? 'Dispatch' : 'Select'}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
};
