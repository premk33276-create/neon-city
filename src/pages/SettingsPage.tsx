import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, RotateCcw, ShieldCheck, Activity, Save } from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { DEFAULT_PRIORITY_WEIGHTS } from '../engine/priorityEngine';
import { formatDateTime } from '../utils/formatters';

export const SettingsPage: React.FC = () => {
  const {
    settings,
    lastUpdatedAt,
    isOnline,
    updateSettings,
    updatePriorityWeights,
    resetDemoData,
  } = useEmergency();

  const [operatorName, setOperatorName] = useState(settings.operatorName);
  const [operatorRole, setOperatorRole] = useState(settings.operatorRole);
  const [averageSpeedKmh, setAverageSpeedKmh] = useState(settings.averageSpeedKmh);
  const [trafficMultiplier, setTrafficMultiplier] = useState(settings.trafficMultiplier);
  const [escalationMinutes, setEscalationMinutes] = useState(
    settings.escalationThresholdMinutes
  );
  const [preferOfflineMapFallback, setPreferOfflineMapFallback] = useState(
    settings.preferOfflineMapFallback
  );

  const [weights, setWeights] = useState(settings.weights);

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      operatorName: operatorName.trim() || 'Cmdr. Alex Vance',
      operatorRole: operatorRole.trim() || 'Lead Dispatch Officer',
      averageSpeedKmh: Math.max(15, averageSpeedKmh),
      trafficMultiplier: Math.max(0.8, trafficMultiplier),
      escalationThresholdMinutes: Math.max(1, escalationMinutes),
      preferOfflineMapFallback,
    });
  };

  const handleSaveWeights = (e: React.FormEvent) => {
    e.preventDefault();
    updatePriorityWeights(weights);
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
            <SettingsIcon className="h-5 w-5 text-[#00E5FF]" />
            Command Center Settings & System Health
          </h1>
          <p className="text-xs text-[#9AA8BD]">
            Configure operator session, dispatch routing assumptions, priority weights & demo state
          </p>
        </div>

        <button
          onClick={resetDemoData}
          className="flex items-center gap-1.5 rounded-lg border border-[#FFB020]/50 bg-[#FFB020]/15 px-4 py-2 text-xs font-bold text-[#FFB020] hover:bg-[#FFB020]/25 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" /> RESTORE ONE-CLICK DEMO MODE
        </button>
      </div>

      {/* System Health Banner */}
      <div className="card-surface rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div>
          <div className="text-[#9AA8BD]">Operational Status</div>
          <div className="mt-1 flex items-center gap-1.5 font-mono-tech font-bold text-[#20D6A0]">
            <Activity className="h-4 w-4" /> SYSTEMS NOMINAL
          </div>
        </div>
        <div>
          <div className="text-[#9AA8BD]">Data Synchronization</div>
          <div className="mt-1 font-mono-tech font-bold text-[#00E5FF]">
            LocalStorage Synced ({isOnline ? 'Online' : 'Offline'})
          </div>
        </div>
        <div>
          <div className="text-[#9AA8BD]">Last State Commit</div>
          <div className="mt-1 font-mono-tech text-[#F4F7FC]">
            {formatDateTime(lastUpdatedAt)}
          </div>
        </div>
        <div>
          <div className="text-[#9AA8BD]">Active Operator Session</div>
          <div className="mt-1 flex items-center gap-1.5 text-[#F4F7FC] font-semibold">
            <ShieldCheck className="h-4 w-4 text-[#7C5CFF]" />
            {settings.operatorName}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* General & Routing Config */}
        <form onSubmit={handleSaveGeneral} className="card-surface rounded-xl p-5 space-y-4 text-xs">
          <h2 className="font-display text-sm font-bold text-[#F4F7FC]">
            Operator & Dispatch Routing Parameters
          </h2>

          <div>
            <label className="block text-[#9AA8BD] mb-1">Active Operator Name</label>
            <input
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC]"
            />
          </div>
          <div>
            <label className="block text-[#9AA8BD] mb-1">Operator Role</label>
            <input
              value={operatorRole}
              onChange={(e) => setOperatorRole(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC]"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[#9AA8BD] mb-1">Avg Speed (km/h)</label>
              <input
                type="number"
                min={15}
                max={120}
                value={averageSpeedKmh}
                onChange={(e) => setAverageSpeedKmh(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 font-mono-tech text-[#F4F7FC]"
              />
            </div>
            <div>
              <label className="block text-[#9AA8BD] mb-1">Traffic Multiplier</label>
              <input
                type="number"
                step="0.05"
                min={0.8}
                max={3}
                value={trafficMultiplier}
                onChange={(e) => setTrafficMultiplier(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 font-mono-tech text-[#F4F7FC]"
              />
            </div>
            <div>
              <label className="block text-[#9AA8BD] mb-1">Escalation (min)</label>
              <input
                type="number"
                min={1}
                max={60}
                value={escalationMinutes}
                onChange={(e) => setEscalationMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 font-mono-tech text-[#F4F7FC]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-[#F4F7FC] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={preferOfflineMapFallback}
              onChange={(e) => setPreferOfflineMapFallback(e.target.checked)}
              className="accent-[#00E5FF]"
            />
            <span>Prefer Tactical Vector Grid Map by default (offline-safe)</span>
          </label>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-lg bg-[#00E5FF] px-4 py-2 font-bold text-[#080B14] hover:bg-[#33ECFF] cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" /> Save Configuration
            </button>
          </div>
        </form>

        {/* Configurable Priority Engine Weights */}
        <form onSubmit={handleSaveWeights} className="card-surface rounded-xl p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#F4F7FC]">
              Smart Priority Engine Weights (Normalized / 100)
            </h2>
            <button
              type="button"
              onClick={() => setWeights(DEFAULT_PRIORITY_WEIGHTS)}
              className="text-[11px] text-[#00E5FF] hover:underline cursor-pointer"
            >
              Reset Defaults
            </button>
          </div>

          <div className="space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA8BD]">
              Severity Base Points
            </div>
            <div className="grid grid-cols-4 gap-2">
              {(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((lvl) => (
                <div key={lvl}>
                  <label className="block text-[10px] text-[#9AA8BD] mb-1">{lvl}</label>
                  <input
                    type="number"
                    min={1}
                    max={80}
                    value={weights.severity[lvl]}
                    onChange={(e) =>
                      setWeights({
                        ...weights,
                        severity: {
                          ...weights.severity,
                          [lvl]: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded border border-slate-700 bg-[#080B14] px-2 py-1.5 font-mono-tech text-[#F4F7FC]"
                  />
                </div>
              ))}
            </div>

            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA8BD] pt-1">
              Wait Time Escalation Points
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[
                { key: 'gt15' as const, label: '>15m' },
                { key: 'from10to15' as const, label: '10–15m' },
                { key: 'from5to10' as const, label: '5–10m' },
                { key: 'lt5' as const, label: '<5m' },
              ].map((w) => (
                <div key={w.key}>
                  <label className="block text-[10px] text-[#9AA8BD] mb-1">{w.label}</label>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={weights.waitingTime[w.key]}
                    onChange={(e) =>
                      setWeights({
                        ...weights,
                        waitingTime: {
                          ...weights.waitingTime,
                          [w.key]: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded border border-slate-700 bg-[#080B14] px-2 py-1.5 font-mono-tech text-[#F4F7FC]"
                  />
                </div>
              ))}
            </div>

            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA8BD] pt-1">
              People Affected Points
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[
                { key: 'gt20' as const, label: '>20 ppl' },
                { key: 'from10to20' as const, label: '10–20' },
                { key: 'from5to9' as const, label: '5–9' },
                { key: 'from1to4' as const, label: '1–4' },
              ].map((p) => (
                <div key={p.key}>
                  <label className="block text-[10px] text-[#9AA8BD] mb-1">{p.label}</label>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={weights.peopleAffected[p.key]}
                    onChange={(e) =>
                      setWeights({
                        ...weights,
                        peopleAffected: {
                          ...weights.peopleAffected,
                          [p.key]: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded border border-slate-700 bg-[#080B14] px-2 py-1.5 font-mono-tech text-[#F4F7FC]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-lg bg-[#7C5CFF] px-4 py-2 font-bold text-white hover:bg-[#8E73FF] cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" /> Apply Priority Weights
            </button>
          </div>
        </form>
      </div>
    </motion.div>
  );
};
