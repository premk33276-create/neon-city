import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Download, Clock, CheckCircle2, Activity, Users } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import { useEmergency } from '../context/EmergencyContext';
import { EmergencyCategory } from '../types/emergency';
import { exportIncidentsToCsv } from '../utils/csvExport';

const CATEGORIES: EmergencyCategory[] = [
  'Medical Emergency',
  'Fire Emergency',
  'Road Accident',
  'Crime / Security Threat',
  'Natural Disaster',
  'Building Collapse',
  'Industrial Accident',
  'Other Emergency',
];

const SEVERITY_COLORS: Record<string, string> = {
  CRITICAL: '#FF3B5C',
  HIGH: '#FFB020',
  MEDIUM: '#00E5FF',
  LOW: '#20D6A0',
};

export const AnalyticsPage: React.FC = () => {
  const { incidents, teams, settings, kpis } = useEmergency();
  const [rangeFilter, setRangeFilter] = useState<'ALL' | '24H' | '2H' | '1H'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<EmergencyCategory | 'ALL'>('ALL');

  const filteredIncidents = useMemo(() => {
    const now = Date.now();
    const maxAgeMs =
      rangeFilter === '1H'
        ? 3600000
        : rangeFilter === '2H'
          ? 7200000
          : rangeFilter === '24H'
            ? 86400000
            : Infinity;

    return incidents.filter((inc) => {
      if (categoryFilter !== 'ALL' && inc.category !== categoryFilter) return false;
      if (maxAgeMs < Infinity) {
        const age = now - new Date(inc.reportedAt).getTime();
        if (age > maxAgeMs) return false;
      }
      return true;
    });
  }, [incidents, rangeFilter, categoryFilter]);

  const byCategory = useMemo(() => {
    const counts = new Map<string, number>();
    filteredIncidents.forEach((i) => {
      counts.set(i.category, (counts.get(i.category) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({
        name: name.replace(' Emergency', '').replace(' / Security Threat', ''),
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredIncidents]);

  const bySeverity = useMemo(() => {
    const order = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
    return order
      .map((sev) => ({
        name: sev,
        value: filteredIncidents.filter((i) => i.severity === sev).length,
      }))
      .filter((d) => d.value > 0);
  }, [filteredIncidents]);

  const byZone = useMemo(() => {
    const counts = new Map<string, number>();
    filteredIncidents.forEach((i) => {
      counts.set(i.zone, (counts.get(i.zone) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([zone, count]) => ({ zone, count }))
      .sort((a, b) => b.count - a.count);
  }, [filteredIncidents]);

  const timeTrend = useMemo(() => {
    const buckets = [
      { bucket: '>3h ago', incidents: 0, critical: 0 },
      { bucket: '1h–3h', incidents: 0, critical: 0 },
      { bucket: '30–60m', incidents: 0, critical: 0 },
      { bucket: '15–30m', incidents: 0, critical: 0 },
      { bucket: '0–15m', incidents: 0, critical: 0 },
    ];
    const now = Date.now();
    filteredIncidents.forEach((inc) => {
      const mins = (now - new Date(inc.reportedAt).getTime()) / 60000;
      const idx =
        mins > 180 ? 0 : mins > 60 ? 1 : mins > 30 ? 2 : mins > 15 ? 3 : 4;
      buckets[idx].incidents += 1;
      if (inc.severity === 'CRITICAL') buckets[idx].critical += 1;
    });
    return buckets;
  }, [filteredIncidents]);

  const teamUtilization = useMemo(() => {
    const cats = ['Ambulance', 'Fire and Rescue', 'Police', 'Disaster Response'] as const;
    return cats.map((cat) => {
      const list = teams.filter((t) => t.category === cat);
      const available = list.filter((t) => t.status === 'AVAILABLE').length;
      const deployed = list.filter(
        (t) =>
          t.status === 'DISPATCHED' ||
          t.status === 'EN_ROUTE' ||
          t.status === 'ON_SCENE' ||
          t.status === 'BUSY'
      ).length;
      return {
        division: cat.replace(' and Rescue', '').replace(' Response', ''),
        available,
        deployed,
      };
    });
  }, [teams]);

  const unassignedCount = filteredIncidents.filter(
    (i) => !i.assignedTeamId && i.status !== 'RESOLVED' && i.status !== 'CLOSED'
  ).length;

  const resolvedCount = filteredIncidents.filter(
    (i) => i.status === 'RESOLVED' || i.status === 'CLOSED'
  ).length;
  const resolutionRate =
    filteredIncidents.length > 0
      ? Math.round((resolvedCount / filteredIncidents.length) * 100)
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[#F4F7FC] flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#00E5FF]" />
            Operational Analytics & Performance Reports
          </h1>
          <p className="text-xs text-[#9AA8BD]">
            Live metrics computed directly from active Neon City incident and dispatch state
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={rangeFilter}
            onChange={(e) => setRangeFilter(e.target.value as 'ALL' | '24H' | '2H' | '1H')}
            className="rounded-lg border border-slate-700 bg-[#151E2F] px-3 py-2 text-xs text-[#F4F7FC]"
          >
            <option value="ALL">All Recorded Time</option>
            <option value="24H">Last 24 Hours</option>
            <option value="2H">Last 2 Hours</option>
            <option value="1H">Last 1 Hour</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as EmergencyCategory | 'ALL')}
            className="rounded-lg border border-slate-700 bg-[#151E2F] px-3 py-2 text-xs text-[#F4F7FC]"
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            onClick={() => exportIncidentsToCsv(filteredIncidents, settings.weights)}
            className="flex items-center gap-1.5 rounded-lg bg-[#00E5FF] px-4 py-2 text-xs font-bold text-[#080B14] hover:bg-[#33ECFF] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> EXPORT CSV REPORT
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-surface rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#9AA8BD]">
            <span>Avg Response Time</span>
            <Clock className="h-4 w-4 text-[#00E5FF]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#F4F7FC]">
            {kpis.avgResponseTimeMin} min
          </div>
          <div className="text-[11px] text-[#20D6A0] mt-1">Dispatch to scene arrival</div>
        </div>

        <div className="card-surface rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#9AA8BD]">
            <span>Fleet Utilization</span>
            <Users className="h-4 w-4 text-[#7C5CFF]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#F4F7FC]">
            {kpis.resourceUtilizationPct}%
          </div>
          <div className="text-[11px] text-[#9AA8BD] mt-1">
            {kpis.deployedTeams} active / {teams.length} total units
          </div>
        </div>

        <div className="card-surface rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#9AA8BD]">
            <span>Resolution Rate</span>
            <CheckCircle2 className="h-4 w-4 text-[#20D6A0]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#20D6A0]">
            {resolutionRate}%
          </div>
          <div className="text-[11px] text-[#9AA8BD] mt-1">
            {resolvedCount} of {filteredIncidents.length} filtered
          </div>
        </div>

        <div className="card-surface rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#9AA8BD]">
            <span>Unassigned Queue</span>
            <Activity className="h-4 w-4 text-[#FFB020]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#FFB020]">
            {unassignedCount}
          </div>
          <div className="text-[11px] text-[#9AA8BD] mt-1">Awaiting unit assignment</div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-surface rounded-xl p-5">
          <h2 className="font-display text-sm font-bold text-[#F4F7FC] mb-4">
            Incidents by Category
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategory} margin={{ top: 5, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(154,168,189,0.1)" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#9AA8BD', fontSize: 10 }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis tick={{ fill: '#9AA8BD', fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101827',
                    border: '1px solid rgba(0,229,255,0.3)',
                    borderRadius: 8,
                    fontSize: 12,
                    color: '#F4F7FC',
                  }}
                />
                <Bar dataKey="count" fill="#00E5FF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface rounded-xl p-5">
          <h2 className="font-display text-sm font-bold text-[#F4F7FC] mb-4">
            Incidents by Severity Tier
          </h2>
          <div className="h-64 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={bySeverity}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={88}
                  paddingAngle={4}
                >
                  {bySeverity.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={SEVERITY_COLORS[entry.name] || '#00E5FF'}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101827',
                    border: '1px solid rgba(0,229,255,0.3)',
                    borderRadius: 8,
                    fontSize: 12,
                    color: '#F4F7FC',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 pr-4 shrink-0">
              {bySeverity.map((s) => (
                <div key={s.name} className="flex items-center gap-2 text-xs">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: SEVERITY_COLORS[s.name] }}
                  />
                  <span className="text-[#9AA8BD] w-16">{s.name}</span>
                  <span className="font-mono-tech font-bold text-[#F4F7FC]">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card-surface rounded-xl p-5">
          <h2 className="font-display text-sm font-bold text-[#F4F7FC] mb-4">
            Incidents by District / Zone
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byZone} margin={{ top: 5, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(154,168,189,0.1)" />
                <XAxis
                  dataKey="zone"
                  tick={{ fill: '#9AA8BD', fontSize: 10 }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis tick={{ fill: '#9AA8BD', fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101827',
                    border: '1px solid rgba(124,92,255,0.4)',
                    borderRadius: 8,
                    fontSize: 12,
                    color: '#F4F7FC',
                  }}
                />
                <Bar dataKey="count" fill="#7C5CFF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface rounded-xl p-5">
          <h2 className="font-display text-sm font-bold text-[#F4F7FC] mb-4">
            Incident Arrival Trend & Critical Wave
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeTrend} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(154,168,189,0.1)" />
                <XAxis dataKey="bucket" tick={{ fill: '#9AA8BD', fontSize: 11 }} />
                <YAxis tick={{ fill: '#9AA8BD', fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101827',
                    border: '1px solid rgba(0,229,255,0.3)',
                    borderRadius: 8,
                    fontSize: 12,
                    color: '#F4F7FC',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="incidents"
                  stroke="#00E5FF"
                  fill="rgba(0,229,255,0.18)"
                  name="Total Incidents"
                />
                <Area
                  type="monotone"
                  dataKey="critical"
                  stroke="#FF3B5C"
                  fill="rgba(255,59,92,0.2)"
                  name="Critical"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Team Utilization Bar */}
      <div className="card-surface rounded-xl p-5">
        <h2 className="font-display text-sm font-bold text-[#F4F7FC] mb-4">
          Division Deployment vs Availability
        </h2>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={teamUtilization} margin={{ top: 5, right: 20, left: -15, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(154,168,189,0.1)" />
              <XAxis dataKey="division" tick={{ fill: '#9AA8BD', fontSize: 11 }} />
              <YAxis tick={{ fill: '#9AA8BD', fontSize: 11 }} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#101827',
                  border: '1px solid rgba(0,229,255,0.3)',
                  borderRadius: 8,
                  fontSize: 12,
                  color: '#F4F7FC',
                }}
              />
              <Bar dataKey="deployed" stackId="a" fill="#7C5CFF" name="Deployed / Busy" />
              <Bar dataKey="available" stackId="a" fill="#20D6A0" name="Available" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
};
