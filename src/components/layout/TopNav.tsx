import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Menu,
  Plus,
  Zap,
  Wifi,
  WifiOff,
  CheckCheck,
  Trash2,
  UserCheck,
  Radio,
} from 'lucide-react';
import { useEmergency } from '../../context/EmergencyContext';
import { formatTimeAgo } from '../../utils/formatters';
import { useNavigate } from 'react-router-dom';

interface TopNavProps {
  onOpenMobileMenu: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({ onOpenMobileMenu }) => {
  const {
    kpis,
    notifications,
    settings,
    isOnline,
    setReportModalOpen,
    runSimulation,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
  } = useEmergency();

  const [now, setNow] = useState(() => new Date());
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const opsCondition =
    kpis.criticalIncidents >= 3
      ? { label: 'ELEVATED ALERT', color: 'text-[#FF3B5C]', dot: 'bg-[#FF3B5C]' }
      : kpis.criticalIncidents > 0
        ? { label: 'ACTIVE RESPONSE', color: 'text-[#FFB020]', dot: 'bg-[#FFB020]' }
        : { label: 'NOMINAL OPS', color: 'text-[#20D6A0]', dot: 'bg-[#20D6A0]' };

  return (
    <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#080B14]/90 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6">
        {/* Left: Mobile toggle + Ops status + Date/Time */}
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden rounded-lg border border-slate-700 bg-[#151E2F] p-2 text-[#F4F7FC] hover:border-[#00E5FF]/50"
            aria-label="Open navigation"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2.5 rounded-lg border border-slate-800 bg-[#101827] px-3 py-1.5">
            <Radio className={`h-3.5 w-3.5 ${opsCondition.color}`} />
            <span className="text-[11px] uppercase tracking-wider text-[#9AA8BD] hidden sm:inline">
              Ops Status:
            </span>
            <span className={`flex items-center gap-1.5 font-mono-tech text-xs font-semibold ${opsCondition.color}`}>
              <span className={`h-2 w-2 rounded-full ${opsCondition.dot} animate-pulse`} />
              {opsCondition.label}
            </span>
          </div>

          <div className="hidden xl:flex items-center gap-2 rounded-lg border border-slate-800 bg-[#101827] px-3 py-1.5 font-mono-tech text-xs text-[#9AA8BD]">
            <span className="text-[#F4F7FC]">
              {now.toLocaleDateString([], { weekday: 'short', month: 'short', day: '2-digit' })}
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-[#00E5FF]">
              {now.toLocaleTimeString([], { hour12: false })}
            </span>
          </div>
        </div>

        {/* Right: Quick Action Buttons + Connectivity + Notifications + Operator */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => runSimulation()}
            className="flex items-center gap-1.5 rounded-lg border border-[#7C5CFF]/50 bg-[#7C5CFF]/15 px-3 py-2 text-xs font-semibold text-[#D6CCFF] transition hover:bg-[#7C5CFF]/25 hover:border-[#7C5CFF] cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5 text-[#00E5FF]" />
            <span className="hidden md:inline">RUN LIVE EMERGENCY SIMULATION</span>
            <span className="md:hidden">SIMULATE</span>
          </button>

          <button
            onClick={() => setReportModalOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-[#00E5FF] px-3.5 py-2 text-xs font-bold text-[#080B14] shadow-[0_0_20px_rgba(0,229,255,0.25)] transition hover:bg-[#33ECFF] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>REPORT NEW EMERGENCY</span>
          </button>

          {/* Connectivity */}
          <div
            title={
              isOnline
                ? 'Network Online · Local Persistence Synced'
                : 'Offline Mode · Using Tactical Fallback Map & LocalStorage'
            }
            className={`hidden sm:flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-mono-tech ${
              isOnline
                ? 'border-[#20D6A0]/30 bg-[#20D6A0]/10 text-[#20D6A0]'
                : 'border-[#FFB020]/30 bg-[#FFB020]/10 text-[#FFB020]'
            }`}
          >
            {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            <span>{isOnline ? 'SYNCED' : 'OFFLINE'}</span>
          </div>

          {/* Notification Center */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setNotifOpen((o) => !o)}
              className="relative rounded-lg border border-slate-800 bg-[#101827] p-2 text-[#9AA8BD] hover:border-[#00E5FF]/40 hover:text-[#F4F7FC] cursor-pointer"
              aria-label="Notification Center"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF3B5C] px-1 font-mono-tech text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-700/80 bg-[#151E2F] shadow-2xl z-40 overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
                  <div>
                    <div className="text-xs font-semibold text-[#F4F7FC]">
                      Command Notification Center
                    </div>
                    <div className="text-[11px] text-[#9AA8BD]">
                      {unreadCount} unread alert{unreadCount === 1 ? '' : 's'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={markAllNotificationsRead}
                      className="rounded px-2 py-1 text-[11px] text-[#00E5FF] hover:bg-slate-800 flex items-center gap-1"
                      title="Mark all read"
                    >
                      <CheckCheck className="h-3.5 w-3.5" /> Read all
                    </button>
                    <button
                      onClick={clearNotifications}
                      className="rounded p-1 text-[#9AA8BD] hover:bg-slate-800 hover:text-[#FF3B5C]"
                      title="Clear notifications"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/70">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-[#9AA8BD]">
                      No notifications in feed.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          markNotificationRead(n.id);
                          if (n.incidentId) {
                            setNotifOpen(false);
                            navigate(`/tracking/${n.incidentId}`);
                          }
                        }}
                        className={`px-4 py-3 text-xs transition cursor-pointer hover:bg-slate-800/60 ${
                          !n.read ? 'bg-[#00E5FF]/[0.04]' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-semibold ${
                              n.type === 'critical'
                                ? 'text-[#FF3B5C]'
                                : n.type === 'warning'
                                  ? 'text-[#FFB020]'
                                  : n.type === 'success'
                                    ? 'text-[#20D6A0]'
                                    : 'text-[#00E5FF]'
                            }`}
                          >
                            {n.title}
                          </span>
                          <span className="font-mono-tech text-[10px] text-[#9AA8BD]">
                            {formatTimeAgo(n.timestamp)}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#9AA8BD] leading-relaxed">
                          {n.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Operator Profile */}
          <button
            onClick={() => navigate('/settings')}
            className="hidden sm:flex items-center gap-2 rounded-lg border border-slate-800 bg-[#101827] px-2.5 py-1.5 text-left hover:border-slate-700 cursor-pointer"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7C5CFF]/25 text-[#B4A3FF]">
              <UserCheck className="h-3.5 w-3.5" />
            </div>
            <div className="leading-tight">
              <div className="text-[11px] font-semibold text-[#F4F7FC]">
                {settings.operatorName}
              </div>
              <div className="text-[10px] text-[#9AA8BD]">Control Desk</div>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};
