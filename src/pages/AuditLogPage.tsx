import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ScrollText, Search } from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { formatDateTime } from '../utils/formatters';
import { useNavigate } from 'react-router-dom';

export const AuditLogPage: React.FC = () => {
  const { auditLogs } = useEmergency();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const actions = useMemo(
    () => Array.from(new Set(auditLogs.map((l) => l.action))),
    [auditLogs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (actionFilter !== 'ALL' && log.action !== actionFilter) return false;
      if (
        q &&
        !log.details.toLowerCase().includes(q) &&
        !log.operator.toLowerCase().includes(q) &&
        !(log.incidentId ?? '').toLowerCase().includes(q) &&
        !(log.teamId ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [auditLogs, search, actionFilter]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      <div>
        <h1 className="font-display text-xl font-bold text-[#F4F7FC] flex items-center gap-2">
          <ScrollText className="h-5 w-5 text-[#00E5FF]" />
          Command Activity & Audit Trail
        </h1>
        <p className="text-xs text-[#9AA8BD]">
          Immutable operational log of incident intake, priority overrides, dispatches, and escalations
        </p>
      </div>

      <div className="card-surface rounded-xl p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#9AA8BD]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by operator, incident ID, team ID, or details..."
            className="w-full rounded-lg border border-slate-700 bg-[#080B14] pl-8 pr-3 py-2 text-xs text-[#F4F7FC]"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC]"
        >
          <option value="ALL">All Audit Actions</option>
          {actions.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      <div className="card-surface rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-[#080B14]/70 text-[10px] uppercase tracking-wider text-[#9AA8BD]">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-3 py-3">Action</th>
                <th className="px-3 py-3">Operator</th>
                <th className="px-3 py-3">Incident / Team</th>
                <th className="px-3 py-3">State Change</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-mono-tech text-[11px] text-[#9AA8BD] whitespace-nowrap">
                    {formatDateTime(log.timestamp)}
                  </td>
                  <td className="px-3 py-3">
                    <span className="rounded bg-[#00E5FF]/12 border border-[#00E5FF]/30 px-2 py-0.5 font-mono-tech text-[10px] text-[#00E5FF]">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-[#F4F7FC]">{log.operator}</td>
                  <td className="px-3 py-3 font-mono-tech">
                    {log.incidentId && (
                      <button
                        onClick={() => navigate(`/tracking/${log.incidentId}`)}
                        className="text-[#00E5FF] hover:underline mr-2 cursor-pointer"
                      >
                        {log.incidentId}
                      </button>
                    )}
                    {log.teamId && (
                      <span className="text-[#20D6A0]">{log.teamId}</span>
                    )}
                    {!log.incidentId && !log.teamId && (
                      <span className="text-slate-500">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3 font-mono-tech text-[11px] text-[#9AA8BD]">
                    {log.previousValue || log.newValue ? (
                      <span>
                        {log.previousValue ?? '—'} →{' '}
                        <span className="text-[#F4F7FC]">{log.newValue ?? '—'}</span>
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3 text-[#F4F7FC]">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
};
