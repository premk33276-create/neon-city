import React from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Activity,
  Flame,
  Users,
  Send,
  Clock,
  ArrowRight,
  Zap,
  ShieldAlert,
  MapPin,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useEmergency } from '../context/EmergencyContext';
import { CityOperationsMap } from '../components/map/CityOperationsMap';
import {
  formatTimeAgo,
  getIncidentStatusClass,
  getSeverityBadgeClass,
  getTeamCategoryColor,
} from '../utils/formatters';
import { getWaitingMinutes } from '../engine/priorityEngine';
import { TeamCategory } from '../types/emergency';

const TEAM_CATEGORIES: TeamCategory[] = [
  'Ambulance',
  'Fire and Rescue',
  'Police',
  'Disaster Response',
];

export const DashboardPage: React.FC = () => {
  const {
    kpis,
    prioritizedIncidents,
    teams,
    auditLogs,
    conflicts,
    zoneInsights,
    runSimulation,
    getRecommendationForIncident,
    dispatchTeamToIncident,
  } = useEmergency();
  const navigate = useNavigate();

  const activeQueue = prioritizedIncidents.filter(
    (p) => p.incident.status !== 'RESOLVED' && p.incident.status !== 'CLOSED'
  );

  const kpiCards = [
    {
      label: 'Total Incidents',
      value: kpis.totalIncidents,
      desc: `${kpis.totalIncidents - kpis.activeEmergencies} resolved/closed`,
      trend: '+Live Feed',
      icon: Activity,
      accent: 'text-[#00E5FF]',
      border: 'border-slate-800',
    },
    {
      label: 'Active Emergencies',
      value: kpis.activeEmergencies,
      desc: `${kpis.waitingIncidents} awaiting unit dispatch`,
      trend: kpis.waitingIncidents > 0 ? 'Queue Active' : 'Covered',
      icon: AlertTriangle,
      accent: 'text-[#FFB020]',
      border: 'border-[#FFB020]/25',
    },
    {
      label: 'Critical Incidents',
      value: kpis.criticalIncidents,
      desc: 'Score 80–100 immediate tier',
      trend: kpis.criticalIncidents > 0 ? 'High Priority' : 'Nominal',
      icon: Flame,
      accent: 'text-[#FF3B5C]',
      border: 'border-[#FF3B5C]/30',
    },
    {
      label: 'Available Teams',
      value: kpis.availableTeams,
      desc: `${teams.length} total fleet units`,
      trend: kpis.availableTeams <= 3 ? 'Constrained' : 'Ready',
      icon: Users,
      accent: 'text-[#20D6A0]',
      border: 'border-[#20D6A0]/25',
    },
    {
      label: 'Teams Deployed',
      value: kpis.deployedTeams,
      desc: `${kpis.busyTeams} busy · ${kpis.offlineTeams} offline`,
      trend: `${kpis.resourceUtilizationPct}% Util`,
      icon: Send,
      accent: 'text-[#7C5CFF]',
      border: 'border-[#7C5CFF]/30',
    },
    {
      label: 'Avg Response Time',
      value: `${kpis.avgResponseTimeMin}m`,
      desc: 'Dispatch to on-scene arrival',
      trend: 'Target < 8m',
      icon: Clock,
      accent: 'text-[#00E5FF]',
      border: 'border-slate-800',
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-5"
    >
      {/* Command Header + Primary Judge CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F4F7FC]">
            Emergency Operations Command Center
          </h1>
          <p className="text-xs text-[#9AA8BD] mt-0.5">
            Real-time multi-incident triage, automated dispatch recommendations & scarce-resource coordination
          </p>
        </div>

        <button
          onClick={() => runSimulation()}
          className="flex items-center gap-2 rounded-xl border border-[#7C5CFF]/60 bg-gradient-to-r from-[#7C5CFF]/25 to-[#00E5FF]/15 px-4 py-2.5 text-xs font-bold text-[#F4F7FC] shadow-[0_0_24px_rgba(124,92,255,0.22)] hover:border-[#00E5FF] transition cursor-pointer"
        >
          <Zap className="h-4 w-4 text-[#00E5FF]" />
          <span>RUN LIVE EMERGENCY SIMULATION</span>
        </button>
      </div>

      {/* Conflict Alert Strip */}
      {conflicts.length > 0 && (
        <div className="rounded-xl border border-[#FF3B5C]/35 bg-[#FF3B5C]/[0.07] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 text-[#FF3B5C] shrink-0" />
            <div className="text-xs">
              <span className="font-bold text-[#FF3B5C]">{conflicts[0].title}: </span>
              <span className="text-[#F4F7FC]">{conflicts[0].description}</span>
            </div>
          </div>
          <button
            onClick={() => navigate('/dispatch')}
            className="flex items-center gap-1 rounded-lg bg-[#FF3B5C]/20 border border-[#FF3B5C]/40 px-3 py-1.5 text-[11px] font-semibold text-[#FF7B92] hover:bg-[#FF3B5C]/30 cursor-pointer"
          >
            Resolve in Dispatch Engine <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`card-surface card-surface-hover rounded-xl p-4 transition ${card.border}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#9AA8BD]">{card.label}</span>
                <Icon className={`h-4 w-4 ${card.accent}`} />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-display text-2xl font-bold text-[#F4F7FC]">
                  {card.value}
                </span>
                <span className="rounded bg-[#080B14]/80 px-1.5 py-0.5 font-mono-tech text-[10px] text-[#9AA8BD]">
                  {card.trend}
                </span>
              </div>
              <div className="mt-1.5 text-[11px] text-[#9AA8BD] truncate">{card.desc}</div>
            </div>
          );
        })}
      </div>

      {/* Main Split: Priority Queue + Live City Map */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* A. Priority Incident Queue */}
        <div className="xl:col-span-7 card-surface rounded-xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3.5">
            <div>
              <h2 className="font-display text-sm font-bold text-[#F4F7FC]">
                Priority Incident Queue
              </h2>
              <p className="text-[11px] text-[#9AA8BD]">
                Sorted automatically by descending Smart Priority Score (0–100)
              </p>
            </div>
            <button
              onClick={() => navigate('/incidents')}
              className="flex items-center gap-1 text-xs font-medium text-[#00E5FF] hover:underline cursor-pointer"
            >
              View All ({prioritizedIncidents.length}) <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#080B14]/60 text-[10px] uppercase tracking-wider text-[#9AA8BD]">
                <tr>
                  <th className="px-3.5 py-2.5">ID / Type</th>
                  <th className="px-3 py-2.5">Severity</th>
                  <th className="px-3 py-2.5">Location</th>
                  <th className="px-3 py-2.5">Wait</th>
                  <th className="px-3 py-2.5">Score</th>
                  <th className="px-3 py-2.5">Team / Status</th>
                  <th className="px-3.5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {activeQueue.slice(0, 8).map(({ incident, assessment }) => {
                  const waitMin = getWaitingMinutes(incident.reportedAt);
                  const rec = !incident.assignedTeamId
                    ? getRecommendationForIncident(incident.id)
                    : null;

                  return (
                    <tr
                      key={incident.id}
                      className="hover:bg-slate-800/35 transition"
                    >
                      <td className="px-3.5 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono-tech font-bold text-[#00E5FF]">
                            {incident.id}
                          </span>
                          {incident.isSimulated && (
                            <span className="rounded bg-[#7C5CFF]/25 px-1 py-0.5 font-mono-tech text-[9px] text-[#B4A3FF]">
                              SIM
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#F4F7FC] font-medium truncate max-w-[170px]">
                          {incident.category}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 font-mono-tech text-[10px] font-bold ${getSeverityBadgeClass(
                            incident.severity
                          )}`}
                        >
                          {incident.severity}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="text-[#F4F7FC] truncate max-w-[140px]">
                          {incident.zone}
                        </div>
                        <div className="text-[10px] text-[#9AA8BD]">
                          {formatTimeAgo(incident.reportedAt)}
                        </div>
                      </td>
                      <td className="px-3 py-3 font-mono-tech text-[#9AA8BD]">
                        {waitMin}m
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-mono-tech text-xs font-bold ${
                              assessment.effectiveScore >= 80
                                ? 'text-[#FF3B5C]'
                                : assessment.effectiveScore >= 60
                                  ? 'text-[#FFB020]'
                                  : 'text-[#00E5FF]'
                            }`}
                          >
                            {assessment.effectiveScore}
                          </span>
                          <span className="text-[10px] text-[#9AA8BD]">/100</span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="space-y-1">
                          <span
                            className={`inline-block rounded px-1.5 py-0.5 font-mono-tech text-[10px] ${getIncidentStatusClass(
                              incident.status
                            )}`}
                          >
                            {incident.status}
                          </span>
                          <div className="font-mono-tech text-[10px] text-[#9AA8BD]">
                            {incident.assignedTeamId ?? 'Unassigned'}
                          </div>
                        </div>
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        {rec?.recommended ? (
                          <button
                            onClick={() =>
                              dispatchTeamToIncident(incident.id, rec.recommended!.team.id)
                            }
                            className="rounded-md bg-[#00E5FF]/15 border border-[#00E5FF]/40 px-2.5 py-1 font-mono-tech text-[10px] font-semibold text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#080B14] transition cursor-pointer"
                            title={`Dispatch ${rec.recommended.team.id} (~${rec.recommended.etaMinutes}m)`}
                          >
                            Dispatch {rec.recommended.team.id}
                          </button>
                        ) : (
                          <button
                            onClick={() => navigate(`/tracking/${incident.id}`)}
                            className="rounded-md border border-slate-700 px-2.5 py-1 text-[10px] text-[#9AA8BD] hover:text-white hover:border-slate-500 cursor-pointer"
                          >
                            Track
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* B. Live City Map */}
        <div className="xl:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-bold text-[#F4F7FC]">
                Live Neon City Operational Map
              </h2>
              <p className="text-[11px] text-[#9AA8BD]">
                Click any incident or team marker for route & dispatch controls
              </p>
            </div>
            <button
              onClick={() => navigate('/map')}
              className="text-xs text-[#00E5FF] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Expand Map <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <CityOperationsMap compact heightClass="h-[410px]" />
        </div>
      </div>

      {/* Bottom 3-Column Row: Resource Availability + Recent Activity + Response Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* C. Resource Availability */}
        <div className="card-surface rounded-xl p-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#F4F7FC]">
              Resource Availability by Division
            </h2>
            <button
              onClick={() => navigate('/teams')}
              className="text-[11px] text-[#00E5FF] hover:underline cursor-pointer"
            >
              Manage Fleet
            </button>
          </div>

          <div className="space-y-3">
            {TEAM_CATEGORIES.map((cat) => {
              const catTeams = teams.filter((t) => t.category === cat);
              const avail = catTeams.filter(
                (t) => t.status === 'AVAILABLE' && !t.assignedIncidentId
              ).length;
              const busy = catTeams.filter(
                (t) =>
                  t.status === 'DISPATCHED' ||
                  t.status === 'EN_ROUTE' ||
                  t.status === 'ON_SCENE' ||
                  t.status === 'BUSY'
              ).length;
              const offline = catTeams.filter((t) => t.status === 'OFFLINE').length;
              const pct = catTeams.length > 0 ? Math.round((avail / catTeams.length) * 100) : 0;

              return (
                <div
                  key={cat}
                  className="rounded-lg border border-slate-800/80 bg-[#080B14]/60 p-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-semibold text-[#F4F7FC]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: getTeamCategoryColor(cat) }}
                      />
                      {cat}
                    </span>
                    <span className="font-mono-tech text-[11px] text-[#9AA8BD]">
                      {avail} Free · {busy} Active · {offline} Off
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: getTeamCategoryColor(cat),
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Zone Hotspots */}
          {zoneInsights.length > 0 && (
            <div className="border-t border-slate-800 pt-3">
              <div className="text-[11px] font-semibold text-[#9AA8BD] mb-2 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#00E5FF]" /> Smart Location Insights
              </div>
              <div className="flex flex-wrap gap-1.5">
                {zoneInsights.slice(0, 4).map((z) => (
                  <span
                    key={z.zone}
                    className={`rounded-md px-2 py-1 text-[10px] font-mono-tech border ${
                      z.concentrationLevel === 'HIGH'
                        ? 'border-[#FF3B5C]/40 bg-[#FF3B5C]/10 text-[#FF7B92]'
                        : z.concentrationLevel === 'ELEVATED'
                          ? 'border-[#FFB020]/40 bg-[#FFB020]/10 text-[#FFB020]'
                          : 'border-slate-700 bg-slate-800/60 text-[#9AA8BD]'
                    }`}
                  >
                    {z.zone}: {z.activeCount} active
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* D. Recent Activity Timeline */}
        <div className="card-surface rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-bold text-[#F4F7FC]">
              Recent Command Activity
            </h2>
            <button
              onClick={() => navigate('/audit-log')}
              className="text-[11px] text-[#00E5FF] hover:underline cursor-pointer"
            >
              Full Audit Trail
            </button>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[340px] pr-1">
            {auditLogs.slice(0, 8).map((log) => (
              <div
                key={log.id}
                className="relative pl-4 border-l border-slate-700/80 pb-2 last:pb-0"
              >
                <span className="absolute -left-[4.5px] top-1.5 h-2 w-2 rounded-full bg-[#00E5FF]" />
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-mono-tech font-semibold text-[#00E5FF]">
                    {log.action.replace(/_/g, ' ')}
                  </span>
                  <span className="font-mono-tech text-[#9AA8BD]">
                    {formatTimeAgo(log.timestamp)}
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-[#F4F7FC] leading-snug">
                  {log.details}
                </div>
                <div className="mt-0.5 text-[10px] text-[#9AA8BD]">
                  By {log.operator}
                  {log.incidentId ? ` · ${log.incidentId}` : ''}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* E. Response Performance */}
        <div className="card-surface rounded-xl p-4 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#F4F7FC]">
              City Response Performance
            </h2>
            <button
              onClick={() => navigate('/analytics')}
              className="text-[11px] text-[#00E5FF] hover:underline cursor-pointer"
            >
              Analytics
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-slate-800 bg-[#080B14]/70 p-3">
              <div className="text-[10px] uppercase text-[#9AA8BD]">Incidents Handled</div>
              <div className="mt-1 font-display text-xl font-bold text-[#F4F7FC]">
                {kpis.totalIncidents - kpis.activeEmergencies}
              </div>
              <div className="text-[10px] text-[#20D6A0] flex items-center gap-1 mt-1">
                <CheckCircle2 className="h-3 w-3" /> Resolved / Closed
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#080B14]/70 p-3">
              <div className="text-[10px] uppercase text-[#9AA8BD]">Avg Response</div>
              <div className="mt-1 font-display text-xl font-bold text-[#00E5FF]">
                {kpis.avgResponseTimeMin} min
              </div>
              <div className="text-[10px] text-[#9AA8BD] flex items-center gap-1 mt-1">
                <TrendingUp className="h-3 w-3 text-[#20D6A0]" /> Live Fleet Telemetry
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#080B14]/70 p-3">
              <div className="text-[10px] uppercase text-[#9AA8BD]">Assignments</div>
              <div className="mt-1 font-display text-xl font-bold text-[#F4F7FC]">
                {kpis.successfulAssignments}
              </div>
              <div className="text-[10px] text-[#9AA8BD] mt-1">Zero duplicate dispatches</div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#080B14]/70 p-3">
              <div className="text-[10px] uppercase text-[#9AA8BD]">Resolution Rate</div>
              <div className="mt-1 font-display text-xl font-bold text-[#20D6A0]">
                {kpis.resolutionRatePct}%
              </div>
              <div className="text-[10px] text-[#9AA8BD] mt-1">Citywide closure</div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#080B14]/70 p-3.5">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-[#9AA8BD]">Active Fleet Resource Utilization</span>
              <span className="font-mono-tech font-bold text-[#7C5CFF]">
                {kpis.resourceUtilizationPct}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#00E5FF] to-[#7C5CFF] transition-all duration-500"
                style={{ width: `${Math.min(100, kpis.resourceUtilizationPct)}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
