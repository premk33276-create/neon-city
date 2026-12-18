import {
  IncidentStatus,
  PriorityClassification,
  SeverityLevel,
  TeamCategory,
  TeamStatus,
} from '../types/emergency';

export function formatTimeAgo(isoString: string, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(isoString).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ${diffMin % 60}m ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export function formatClockTime(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function formatDateTime(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleString([], {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getSeverityBadgeClass(severity: SeverityLevel | PriorityClassification): string {
  switch (severity) {
    case 'CRITICAL':
      return 'bg-[#FF3B5C]/15 text-[#FF3B5C] border border-[#FF3B5C]/40';
    case 'HIGH':
      return 'bg-[#FFB020]/15 text-[#FFB020] border border-[#FFB020]/40';
    case 'MEDIUM':
      return 'bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/40';
    case 'LOW':
      return 'bg-[#20D6A0]/15 text-[#20D6A0] border border-[#20D6A0]/40';
  }
}

export function getSeverityHex(severity: SeverityLevel | PriorityClassification): string {
  switch (severity) {
    case 'CRITICAL':
      return '#FF3B5C';
    case 'HIGH':
      return '#FFB020';
    case 'MEDIUM':
      return '#00E5FF';
    case 'LOW':
      return '#20D6A0';
  }
}

export function getIncidentStatusClass(status: IncidentStatus): string {
  switch (status) {
    case 'REPORTED':
    case 'PRIORITIZED':
      return 'bg-[#7C5CFF]/15 text-[#B4A3FF] border border-[#7C5CFF]/40';
    case 'AWAITING_DISPATCH':
      return 'bg-[#FFB020]/15 text-[#FFB020] border border-[#FFB020]/40';
    case 'DISPATCHED':
    case 'EN_ROUTE':
      return 'bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/40';
    case 'ON_SCENE':
      return 'bg-[#FF3B5C]/15 text-[#FF7B92] border border-[#FF3B5C]/35';
    case 'RESOLVED':
      return 'bg-[#20D6A0]/15 text-[#20D6A0] border border-[#20D6A0]/40';
    case 'CLOSED':
      return 'bg-slate-700/40 text-[#9AA8BD] border border-slate-600/40';
  }
}

export function getTeamStatusClass(status: TeamStatus): string {
  switch (status) {
    case 'AVAILABLE':
      return 'bg-[#20D6A0]/15 text-[#20D6A0] border border-[#20D6A0]/40';
    case 'DISPATCHED':
    case 'EN_ROUTE':
      return 'bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/40';
    case 'ON_SCENE':
      return 'bg-[#7C5CFF]/15 text-[#B4A3FF] border border-[#7C5CFF]/40';
    case 'BUSY':
      return 'bg-[#FFB020]/15 text-[#FFB020] border border-[#FFB020]/40';
    case 'OFFLINE':
      return 'bg-slate-700/40 text-[#9AA8BD] border border-slate-600/40';
  }
}

export function getTeamCategoryColor(category: TeamCategory): string {
  switch (category) {
    case 'Ambulance':
      return '#20D6A0';
    case 'Fire and Rescue':
      return '#FF3B5C';
    case 'Police':
      return '#00E5FF';
    case 'Disaster Response':
      return '#7C5CFF';
  }
}
