import { Incident, IncidentStatus, ResponseTeam, TeamStatus } from '../types/emergency';
import { assessIncidentPriority } from './priorityEngine';
import { PriorityWeights } from '../types/emergency';

export const INCIDENT_LIFECYCLE_ORDER: IncidentStatus[] = [
  'REPORTED',
  'PRIORITIZED',
  'AWAITING_DISPATCH',
  'DISPATCHED',
  'EN_ROUTE',
  'ON_SCENE',
  'RESOLVED',
  'CLOSED',
];

export const VALID_STATUS_TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  REPORTED: ['PRIORITIZED', 'AWAITING_DISPATCH', 'DISPATCHED'],
  PRIORITIZED: ['AWAITING_DISPATCH', 'DISPATCHED'],
  AWAITING_DISPATCH: ['DISPATCHED'],
  DISPATCHED: ['EN_ROUTE', 'ON_SCENE', 'RESOLVED'],
  EN_ROUTE: ['ON_SCENE', 'RESOLVED'],
  ON_SCENE: ['RESOLVED'],
  RESOLVED: ['CLOSED'],
  CLOSED: [],
};

export function isValidStatusTransition(from: IncidentStatus, to: IncidentStatus): boolean {
  if (from === to) return false;
  return VALID_STATUS_TRANSITIONS[from].includes(to);
}

export function mapIncidentStatusToTeamStatus(status: IncidentStatus): TeamStatus {
  switch (status) {
    case 'DISPATCHED':
      return 'DISPATCHED';
    case 'EN_ROUTE':
      return 'EN_ROUTE';
    case 'ON_SCENE':
      return 'ON_SCENE';
    case 'RESOLVED':
    case 'CLOSED':
      return 'AVAILABLE';
    default:
      return 'BUSY';
  }
}

export interface ResourceConflict {
  id: string;
  severity: 'CRITICAL' | 'HIGH';
  title: string;
  description: string;
  competingIncidentIds: string[];
  recommendedAction: string;
}

export function detectResourceConflicts(
  incidents: Incident[],
  teams: ResponseTeam[],
  weights?: PriorityWeights
): ResourceConflict[] {
  const conflicts: ResourceConflict[] = [];
  const activeUnassigned = incidents.filter(
    (i) => !i.assignedTeamId && i.status !== 'RESOLVED' && i.status !== 'CLOSED'
  );
  const availableTeams = teams.filter((t) => t.status === 'AVAILABLE' && !t.assignedIncidentId);

  if (activeUnassigned.length > availableTeams.length && activeUnassigned.length > 0) {
    conflicts.push({
      id: 'CONF-POOL-DEFICIT',
      severity: 'CRITICAL',
      title: 'Citywide Dispatch Pool Deficit',
      description: `${activeUnassigned.length} unassigned active emergencies exceed ${availableTeams.length} available response unit(s).`,
      competingIncidentIds: activeUnassigned.map((i) => i.id),
      recommendedAction:
        'Allocate strictly by descending priority score and trigger mutual-aid or secondary cross-trained units.',
    });
  }

  // Check category-specific scarcity
  const medicalWaiting = activeUnassigned.filter((i) => i.category === 'Medical Emergency');
  const availableAmb = availableTeams.filter((t) => t.category === 'Ambulance');
  if (medicalWaiting.length > availableAmb.length && medicalWaiting.length > 0) {
    conflicts.push({
      id: 'CONF-MED-SCARCITY',
      severity: 'HIGH',
      title: 'Ambulance Fleet Scarcity',
      description: `${medicalWaiting.length} medical emergency(ies) competing for ${availableAmb.length} available Ambulance unit(s).`,
      competingIncidentIds: medicalWaiting.map((i) => i.id),
      recommendedAction:
        'Deploy highest-scored medical incident first; consider Fire & Rescue ALS-equipped secondary support.',
    });
  }

  const fireWaiting = activeUnassigned.filter(
    (i) => i.category === 'Fire Emergency' || i.category === 'Industrial Accident'
  );
  const availableFire = availableTeams.filter((t) => t.category === 'Fire and Rescue');
  if (fireWaiting.length > availableFire.length && fireWaiting.length > 0) {
    conflicts.push({
      id: 'CONF-FIRE-SCARCITY',
      severity: 'HIGH',
      title: 'Fire & Hazmat Containment Bottleneck',
      description: `${fireWaiting.length} fire/industrial incident(s) exceed ${availableFire.length} available Fire & Rescue unit(s).`,
      competingIncidentIds: fireWaiting.map((i) => i.id),
      recommendedAction:
        'Dispatch closest Disaster Response team for perimeter & evacuation until primary Fire unit clears.',
    });
  }

  // Check if any critical incident is waiting while low-priority got assigned recently
  const criticalWaiting = activeUnassigned.filter(
    (i) => assessIncidentPriority(i, weights).classification === 'CRITICAL'
  );
  if (criticalWaiting.length > 0 && availableTeams.length > 0) {
    conflicts.push({
      id: 'CONF-CRIT-WAIT',
      severity: 'CRITICAL',
      title: 'Critical Incident(s) Awaiting Immediate Dispatch',
      description: `${criticalWaiting.length} CRITICAL incident(s) (${criticalWaiting
        .map((i) => i.id)
        .join(', ')}) have not yet been dispatched despite available units.`,
      competingIncidentIds: criticalWaiting.map((i) => i.id),
      recommendedAction: 'Dispatch highest-fit available team immediately.',
    });
  }

  return conflicts;
}

export interface ZoneInsight {
  zone: string;
  activeCount: number;
  criticalCount: number;
  totalPeopleAffected: number;
  concentrationLevel: 'ELEVATED' | 'HIGH' | 'NORMAL';
}

export function computeZoneInsights(incidents: Incident[]): ZoneInsight[] {
  const map = new Map<string, ZoneInsight>();
  for (const inc of incidents) {
    if (inc.status === 'RESOLVED' || inc.status === 'CLOSED') continue;
    const existing = map.get(inc.zone) ?? {
      zone: inc.zone,
      activeCount: 0,
      criticalCount: 0,
      totalPeopleAffected: 0,
      concentrationLevel: 'NORMAL',
    };
    existing.activeCount += 1;
    if (inc.severity === 'CRITICAL') existing.criticalCount += 1;
    existing.totalPeopleAffected += inc.peopleAffected;
    map.set(inc.zone, existing);
  }

  return Array.from(map.values())
    .map((z) => ({
      ...z,
      concentrationLevel:
        z.activeCount >= 3 || z.criticalCount >= 2
          ? ('HIGH' as const)
          : z.activeCount >= 2
            ? ('ELEVATED' as const)
            : ('NORMAL' as const),
    }))
    .sort((a, b) => b.activeCount - a.activeCount || b.criticalCount - a.criticalCount);
}
