import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, CheckCircle2, Clock, MapPin, Shield, ArrowRight } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { useEmergency } from '../context/EmergencyContext';
import {
  INCIDENT_LIFECYCLE_ORDER,
  VALID_STATUS_TRANSITIONS,
} from '../engine/lifecycleEngine';
import {
  formatDateTime,
  formatTimeAgo,
  getIncidentStatusClass,
  getSeverityBadgeClass,
} from '../utils/formatters';
import { assessIncidentPriority } from '../engine/priorityEngine';
import { IncidentStatus } from '../types/emergency';

export const TrackingPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const {
    prioritizedIncidents,
    teams,
    settings,
    updateIncidentStatus,
  } = useEmergency();

  const selectedItem = useMemo(() => {
    if (id) {
      const exact = prioritizedIncidents.find((p) => p.incident.id === id);
      if (exact) return exact;
    }
    return prioritizedIncidents[0] ?? null;
  }, [prioritizedIncidents, id]);

  const [statusNote, setStatusNote] = useState('');

  if (!selectedItem) {
    return (
      <div className="card-surface rounded-xl p-10 text-center text-xs text-[#9AA8BD]">
        No incidents available for tracking.
      </div>
    );
  }

  const { incident, assessment } = selectedItem;
  const assignedTeam = teams.find((t) => t.id === incident.assignedTeamId) ?? null;
  const allowedNext = VALID_STATUS_TRANSITIONS[incident.status];
  const currentStageIdx = INCIDENT_LIFECYCLE_ORDER.indexOf(incident.status);

  const handleTransition = (next: IncidentStatus) => {
    const ok = updateIncidentStatus(incident.id, next, statusNote);
    if (ok) setStatusNote('');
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
            <Activity className="h-5 w-5 text-[#00E5FF]" />
            Incident Lifecycle & Real-Time Tracking
          </h1>
          <p className="text-xs text-[#9AA8BD]">
            Enforced state-machine lifecycle with automatic unit release upon resolution
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Incident Selector List */}
        <div className="lg:col-span-4 card-surface rounded-xl overflow-hidden flex flex-col">
          <div className="border-b border-slate-800 px-4 py-3 text-xs font-semibold text-[#F4F7FC]">
            Select Incident ({prioritizedIncidents.length})
          </div>
          <div className="divide-y divide-slate-800/70 max-h-[650px] overflow-y-auto">
            {prioritizedIncidents.map((item) => {
              const inc = item.incident;
              const isSelected = inc.id === incident.id;
              const score = assessIncidentPriority(inc, settings.weights).effectiveScore;
              return (
                <button
                  key={inc.id}
                  onClick={() => navigate(`/tracking/${inc.id}`)}
                  className={`w-full text-left px-4 py-3 transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#00E5FF]/10 border-l-2 border-l-[#00E5FF]'
                      : 'hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-xs font-bold text-[#00E5FF]">
                      {inc.id}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono-tech text-[9px] ${getIncidentStatusClass(
                        inc.status
                      )}`}
                    >
                      {inc.status}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-medium text-[#F4F7FC] truncate">
                    {inc.title}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#9AA8BD]">
                    Score: {score}/100 · {inc.zone}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Detailed Lifecycle View */}
        <div className="lg:col-span-8 space-y-5">
          {/* Header & Progress Stepper */}
          <div className="card-surface rounded-xl p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tech text-sm font-bold text-[#00E5FF]">
                    {incident.id}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-mono-tech text-[10px] font-bold ${getSeverityBadgeClass(
                      assessment.classification
                    )}`}
                  >
                    {assessment.effectiveScore}/100 · {assessment.classification}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-mono-tech text-[10px] ${getIncidentStatusClass(
                      incident.status
                    )}`}
                  >
                    {incident.status}
                  </span>
                </div>
                <h2 className="mt-1.5 font-display text-lg font-bold text-[#F4F7FC]">
                  {incident.title}
                </h2>
                <p className="mt-1 text-xs text-[#9AA8BD]">{incident.description}</p>
              </div>

              {!incident.assignedTeamId &&
                incident.status !== 'RESOLVED' &&
                incident.status !== 'CLOSED' && (
                  <button
                    onClick={() => navigate(`/dispatch?incident=${incident.id}`)}
                    className="flex items-center gap-1.5 rounded-lg bg-[#00E5FF] px-3.5 py-2 text-xs font-bold text-[#080B14] hover:bg-[#33ECFF] cursor-pointer"
                  >
                    Find & Dispatch Team <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
            </div>

            {/* 8-Stage Visual Progress Tracker */}
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA8BD] mb-3">
                Lifecycle Progress Tracker
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                {INCIDENT_LIFECYCLE_ORDER.map((stage, idx) => {
                  const completed = idx < currentStageIdx;
                  const current = idx === currentStageIdx;
                  return (
                    <div
                      key={stage}
                      className={`rounded-lg border p-2 text-center transition ${
                        current
                          ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                          : completed
                            ? 'border-[#20D6A0]/40 bg-[#20D6A0]/10 text-[#20D6A0]'
                            : 'border-slate-800 bg-[#080B14]/60 text-slate-500'
                      }`}
                    >
                      <div className="font-mono-tech text-[9px] font-bold truncate">
                        {stage.replace(/_/g, ' ')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Valid Transition Controls */}
            <div className="rounded-xl border border-slate-800 bg-[#080B14]/70 p-4 space-y-3">
              <div className="text-xs font-semibold text-[#F4F7FC]">
                Advance Operational Status
              </div>
              {allowedNext.length === 0 ? (
                <div className="text-xs text-[#20D6A0] flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> Incident lifecycle is CLOSED.
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Optional field update or resolution notes..."
                    className="w-full rounded-lg border border-slate-700 bg-[#101827] px-3 py-2 text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-2">
                    {allowedNext.map((next) => (
                      <button
                        key={next}
                        onClick={() => handleTransition(next)}
                        className={`rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                          next === 'RESOLVED'
                            ? 'bg-[#20D6A0] text-[#080B14] hover:bg-[#3CE5B3]'
                            : next === 'DISPATCHED'
                              ? 'bg-[#00E5FF] text-[#080B14]'
                              : 'border border-[#00E5FF]/40 bg-[#00E5FF]/15 text-[#00E5FF] hover:bg-[#00E5FF]/25'
                        }`}
                      >
                        Mark as {next.replace(/_/g, ' ')}
                        {next === 'RESOLVED' && assignedTeam
                          ? ` & Release ${assignedTeam.id}`
                          : ''}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Info Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="card-surface rounded-xl p-4 space-y-2.5 text-xs">
              <div className="font-display text-sm font-bold text-[#F4F7FC] flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#00E5FF]" /> Incident Telemetry
              </div>
              <div className="flex justify-between">
                <span className="text-[#9AA8BD]">Location:</span>
                <span className="text-[#F4F7FC] text-right">{incident.location}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9AA8BD]">District Zone:</span>
                <span className="text-[#F4F7FC]">{incident.zone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9AA8BD]">Coordinates:</span>
                <span className="font-mono-tech text-[#00E5FF]">
                  {incident.latitude.toFixed(4)}, {incident.longitude.toFixed(4)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9AA8BD]">People Affected:</span>
                <span className="font-mono-tech text-[#F4F7FC]">
                  {incident.peopleAffected}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9AA8BD]">Reporter:</span>
                <span className="text-[#F4F7FC]">
                  {incident.reporterName} ({incident.contactNumber})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9AA8BD]">Response Time:</span>
                <span className="font-mono-tech text-[#20D6A0]">
                  {incident.responseTimeMinutes
                    ? `${incident.responseTimeMinutes} minutes`
                    : 'Pending arrival'}
                </span>
              </div>
            </div>

            <div className="card-surface rounded-xl p-4 space-y-2.5 text-xs">
              <div className="font-display text-sm font-bold text-[#F4F7FC] flex items-center gap-1.5">
                <Shield className="h-4 w-4 text-[#7C5CFF]" /> Assigned Response Unit
              </div>
              {assignedTeam ? (
                <div className="space-y-2">
                  <div className="font-mono-tech text-sm font-bold text-[#00E5FF]">
                    {assignedTeam.id} — {assignedTeam.name}
                  </div>
                  <div className="text-[#9AA8BD]">
                    {assignedTeam.category} · {assignedTeam.memberCount} personnel · Vehicle{' '}
                    {assignedTeam.vehicleId}
                  </div>
                  <div className="text-[#9AA8BD]">
                    Current Location: {assignedTeam.currentLocation}
                  </div>
                  <div className="text-[#20D6A0] font-mono-tech">
                    Unit Status: {assignedTeam.status}
                  </div>
                </div>
              ) : (
                <div className="text-[#9AA8BD]">
                  {incident.status === 'RESOLVED' || incident.status === 'CLOSED'
                    ? 'Unit released after resolution.'
                    : 'No unit currently assigned.'}
                </div>
              )}

              {incident.resolutionNotes && (
                <div className="mt-3 rounded-lg border border-[#20D6A0]/30 bg-[#20D6A0]/10 p-2.5 text-[#F4F7FC]">
                  <span className="font-semibold text-[#20D6A0]">Resolution Note: </span>
                  {incident.resolutionNotes}
                </div>
              )}
            </div>
          </div>

          {/* Status History Timeline */}
          <div className="card-surface rounded-xl p-5 space-y-3">
            <div className="font-display text-sm font-bold text-[#F4F7FC] flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-[#00E5FF]" /> Status History & Dispatch Timeline
            </div>
            <div className="space-y-3">
              {[...incident.statusHistory].reverse().map((h, i) => (
                <div
                  key={`${h.status}-${i}`}
                  className="flex items-start gap-3 border-l-2 border-[#00E5FF]/40 pl-3.5"
                >
                  <div className="flex-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tech font-bold text-[#00E5FF]">
                        {h.status}
                      </span>
                      <span className="font-mono-tech text-[10px] text-[#9AA8BD]">
                        {formatDateTime(h.timestamp)} ({formatTimeAgo(h.timestamp)})
                      </span>
                    </div>
                    <div className="text-[#9AA8BD] mt-0.5">Actor: {h.actor}</div>
                    {h.note && <div className="text-[#F4F7FC] mt-0.5">{h.note}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
