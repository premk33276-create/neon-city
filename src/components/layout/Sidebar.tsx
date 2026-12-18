import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  AlertTriangle,
  Cpu,
  Users,
  Sparkles,
  Map as MapIcon,
  Activity,
  BarChart3,
  ScrollText,
  Settings,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useEmergency } from '../../context/EmergencyContext';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Command Center', icon: LayoutDashboard, end: true },
  { to: '/incidents', label: 'Incident Management', icon: AlertTriangle },
  { to: '/priority-engine', label: 'Smart Priority Engine', icon: Cpu },
  { to: '/teams', label: 'Response Teams', icon: Users },
  { to: '/dispatch', label: 'Dispatch Recommendations', icon: Sparkles },
  { to: '/map', label: 'Live Incident Map', icon: MapIcon },
  { to: '/tracking', label: 'Incident Tracking', icon: Activity },
  { to: '/analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { to: '/audit-log', label: 'Activity & Audit Log', icon: ScrollText },
  { to: '/settings', label: 'System Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { kpis, conflicts } = useEmergency();

  const content = (
    <div className="flex h-full flex-col bg-[#101827] border-r border-slate-800/80 w-64 select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-[#00E5FF]/10 border border-[#00E5FF]/40 text-[#00E5FF] shadow-[0_0_16px_rgba(0,229,255,0.18)]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-sm font-bold tracking-wider text-[#F4F7FC]">
              NEON CITY
            </div>
            <div className="font-mono-tech text-[10px] tracking-widest text-[#00E5FF]">
              PS-01 · DISPATCH OS
            </div>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          className="lg:hidden rounded-md p-1 text-[#9AA8BD] hover:bg-slate-800 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Operational Readiness Mini Banner */}
      <div className="mx-3 mt-3 rounded-lg bg-[#151E2F] border border-slate-800 p-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[#9AA8BD] uppercase tracking-wider font-medium">Readiness</span>
          <span className="flex items-center gap-1.5 font-mono-tech text-[#20D6A0]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#20D6A0] animate-pulse" />
            ACTIVE
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded bg-[#080B14]/70 px-2 py-1.5">
            <div className="text-[10px] text-[#9AA8BD]">Waiting</div>
            <div className="font-mono-tech font-semibold text-[#FFB020]">
              {kpis.waitingIncidents} Incidents
            </div>
          </div>
          <div className="rounded bg-[#080B14]/70 px-2 py-1.5">
            <div className="text-[10px] text-[#9AA8BD]">Free Units</div>
            <div className="font-mono-tech font-semibold text-[#00E5FF]">
              {kpis.availableTeams} Teams
            </div>
          </div>
        </div>
        {conflicts.length > 0 && (
          <div className="mt-2 rounded bg-[#FF3B5C]/10 border border-[#FF3B5C]/30 px-2 py-1 text-[10px] text-[#FF7B92]">
            {conflicts.length} Resource Conflict{conflicts.length > 1 ? 's' : ''} Active
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `group flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-[#00E5FF]/12 text-[#00E5FF] border border-[#00E5FF]/30 shadow-[0_0_16px_rgba(0,229,255,0.08)]'
                    : 'text-[#9AA8BD] border border-transparent hover:bg-[#151E2F] hover:text-[#F4F7FC]'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.to === '/incidents' && kpis.criticalIncidents > 0 && (
                <span className="rounded-full bg-[#FF3B5C]/20 px-1.5 py-0.5 font-mono-tech text-[10px] text-[#FF3B5C]">
                  {kpis.criticalIncidents}
                </span>
              )}
              {item.to === '/dispatch' && kpis.waitingIncidents > 0 && (
                <span className="rounded-full bg-[#FFB020]/20 px-1.5 py-0.5 font-mono-tech text-[10px] text-[#FFB020]">
                  {kpis.waitingIncidents}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Tagline */}
      <div className="border-t border-slate-800/80 px-4 py-3 text-[11px] text-[#9AA8BD]">
        <div className="font-medium text-[#F4F7FC]">Command Authority</div>
        <div className="text-[10px] opacity-80 mt-0.5">
          "Every Second Matters. Every Response Counts."
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0 z-30">{content}</aside>

      {/* Mobile slide-over */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
