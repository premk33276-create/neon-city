import {
  DispatchRecommendation,
  EmergencyCategory,
  Incident,
  ResponseTeam,
  TeamCandidateScore,
  TeamCategory,
} from '../types/emergency';
import { assessIncidentPriority } from './priorityEngine';
import { PriorityWeights } from '../types/emergency';

const EARTH_RADIUS_KM = 6371;

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

export function estimateEtaMinutes(
  distanceKm: number,
  averageSpeedKmh: number,
  trafficMultiplier: number,
  stagingOverheadMin: number
): number {
  const safeSpeed = Math.max(10, averageSpeedKmh);
  const travelMinutes = (distanceKm / safeSpeed) * 60 * Math.max(0.8, trafficMultiplier);
  return Math.max(2, Math.round(travelMinutes + stagingOverheadMin * 0.4));
}

export const CATEGORY_SPECIALIZATION_MAP: Record<
  EmergencyCategory,
  { primary: TeamCategory[]; secondary: TeamCategory[] }
> = {
  'Medical Emergency': {
    primary: ['Ambulance'],
    secondary: ['Fire and Rescue', 'Disaster Response'],
  },
  'Fire Emergency': {
    primary: ['Fire and Rescue'],
    secondary: ['Disaster Response', 'Ambulance'],
  },
  'Road Accident': {
    primary: ['Ambulance', 'Police'],
    secondary: ['Fire and Rescue'],
  },
  'Crime / Security Threat': {
    primary: ['Police'],
    secondary: ['Disaster Response'],
  },
  'Natural Disaster': {
    primary: ['Disaster Response', 'Fire and Rescue'],
    secondary: ['Ambulance', 'Police'],
  },
  'Building Collapse': {
    primary: ['Disaster Response', 'Fire and Rescue'],
    secondary: ['Ambulance'],
  },
  'Industrial Accident': {
    primary: ['Fire and Rescue', 'Disaster Response'],
    secondary: ['Ambulance', 'Police'],
  },
  'Other Emergency': {
    primary: ['Police', 'Disaster Response', 'Ambulance', 'Fire and Rescue'],
    secondary: [],
  },
};

const EQUIPMENT_KEYWORDS: Record<EmergencyCategory, string[]> = {
  'Medical Emergency': ['Defibrillator', 'ALS', 'Trauma', 'Oxygen', 'Paramedic'],
  'Fire Emergency': ['Thermal', 'Hazmat', 'Ladder', 'Pump', 'Foam'],
  'Road Accident': ['Extrication', 'Trauma', 'Traffic', 'Jaws', 'ALS'],
  'Crime / Security Threat': ['Tactical', 'Drone', 'SWAT', 'Ballistic', 'Patrol'],
  'Natural Disaster': ['Search', 'Boat', 'Generator', 'Rescue', 'Sonar'],
  'Building Collapse': ['Shoring', 'Canine', 'Acoustic', 'Extrication', 'Hydraulic'],
  'Industrial Accident': ['Hazmat', 'Decontam', 'Gas', 'Foam', 'Breathing'],
  'Other Emergency': ['Radio', 'First Aid', 'Mobile'],
};

function computeEquipmentMatchScore(category: EmergencyCategory, equipment: string[]): number {
  const keywords = EQUIPMENT_KEYWORDS[category] || [];
  if (keywords.length === 0 || equipment.length === 0) return 60;
  const joined = equipment.join(' ').toLowerCase();
  const hits = keywords.filter((kw) => joined.includes(kw.toLowerCase())).length;
  return Math.min(100, 55 + hits * 15);
}

/**
 * Rule-based multi-factor dispatch recommendation engine.
 * Evaluates specialization, Haversine distance, traffic-adjusted ETA,
 * readiness, equipment suitability, and active resource conflicts.
 */
export function recommendDispatchForIncident(
  incident: Incident,
  allTeams: ResponseTeam[],
  allIncidents: Incident[],
  config: {
    averageSpeedKmh: number;
    trafficMultiplier: number;
    weights?: PriorityWeights;
  }
): DispatchRecommendation {
  const spec = CATEGORY_SPECIALIZATION_MAP[incident.category];
  const availableTeams = allTeams.filter(
    (t) => t.status === 'AVAILABLE' && !t.assignedIncidentId
  );

  const relevantBusyOrOffline = allTeams.filter(
    (t) =>
      (spec.primary.includes(t.category) || spec.secondary.includes(t.category)) &&
      (t.status !== 'AVAILABLE' || Boolean(t.assignedIncidentId))
  ).length;

  // Check if higher-priority unassigned incidents are competing for the same pool
  const currentAssessment = assessIncidentPriority(incident, config.weights);
  const higherPriorityWaiting = allIncidents.filter((other) => {
    if (other.id === incident.id) return false;
    if (other.assignedTeamId) return false;
    if (other.status === 'RESOLVED' || other.status === 'CLOSED') return false;
    const otherScore = assessIncidentPriority(other, config.weights).effectiveScore;
    return otherScore > currentAssessment.effectiveScore;
  });

  if (availableTeams.length === 0) {
    return {
      incidentId: incident.id,
      recommended: null,
      alternatives: [],
      unavailableRelevantCount: relevantBusyOrOffline,
      conflictWarning:
        'All response units are currently deployed or offline. Incident must remain in priority wait queue until a unit clears.',
      explanation:
        'Zero AVAILABLE units remain across Neon City. Automatic duplicate assignment is blocked to preserve single-incident unit integrity.',
      whatIfMatrix: [],
    };
  }

  const scoredCandidates: TeamCandidateScore[] = availableTeams.map((team) => {
    const distanceKm = haversineDistanceKm(
      incident.latitude,
      incident.longitude,
      team.latitude,
      team.longitude
    );
    const etaMinutes = estimateEtaMinutes(
      distanceKm,
      config.averageSpeedKmh,
      config.trafficMultiplier,
      team.estimatedResponseTimeMin
    );

    let specializationMatch: 'PRIMARY' | 'SECONDARY' | 'SUPPORT' = 'SUPPORT';
    let specializationScore = 30;
    if (spec.primary.includes(team.category)) {
      specializationMatch = 'PRIMARY';
      specializationScore = 100;
    } else if (spec.secondary.includes(team.category)) {
      specializationMatch = 'SECONDARY';
      specializationScore = 70;
    }

    // Closer distance gets up to 100 pts (0km -> 100, >=12km -> 10)
    const distanceScore = Math.max(10, Math.round(100 - distanceKm * 7.5));
    const readinessScore = Math.max(
      20,
      Math.round(100 - team.estimatedResponseTimeMin * 5)
    );
    const equipmentScore = computeEquipmentMatchScore(incident.category, team.equipment);

    const compositeScore = Math.round(
      specializationScore * 0.42 +
        distanceScore * 0.30 +
        equipmentScore * 0.16 +
        readinessScore * 0.12
    );

    const reason =
      specializationMatch === 'PRIMARY'
        ? `Primary ${team.category} specialist ${distanceKm} km away (~${etaMinutes} min ETA) with ${team.memberCount} personnel.`
        : specializationMatch === 'SECONDARY'
          ? `Secondary cross-trained ${team.category} unit (${distanceKm} km, ~${etaMinutes} min ETA); primary units scarce or farther.`
          : `General support ${team.category} unit (${distanceKm} km, ~${etaMinutes} min ETA) available for immediate containment.`;

    return {
      team,
      distanceKm,
      etaMinutes,
      specializationMatch,
      specializationScore,
      distanceScore,
      readinessScore,
      equipmentScore,
      compositeScore,
      reason,
      exclusionOrTradeoff: '',
    };
  });

  scoredCandidates.sort((a, b) => {
    if (b.compositeScore !== a.compositeScore) {
      return b.compositeScore - a.compositeScore;
    }
    return a.distanceKm - b.distanceKm;
  });

  const best = scoredCandidates[0];
  const alternatives = scoredCandidates.slice(1, 5).map((alt) => {
    const reasons: string[] = [];
    if (alt.specializationScore < best.specializationScore) {
      reasons.push(`non-primary specialization (${alt.team.category})`);
    }
    if (alt.distanceKm > best.distanceKm) {
      reasons.push(`+${(alt.distanceKm - best.distanceKm).toFixed(2)} km farther`);
    }
    if (alt.etaMinutes > best.etaMinutes) {
      reasons.push(`+${alt.etaMinutes - best.etaMinutes} min slower ETA`);
    }
    if (alt.equipmentScore < best.equipmentScore) {
      reasons.push('lower equipment match');
    }
    return {
      ...alt,
      exclusionOrTradeoff:
        reasons.length > 0
          ? `Ranked lower due to ${reasons.join(', ')}.`
          : `Slightly lower composite score (${alt.compositeScore} vs ${best.compositeScore}).`,
    };
  });

  let conflictWarning: string | null = null;
  if (higherPriorityWaiting.length > 0) {
    conflictWarning = `Resource conflict: ${higherPriorityWaiting.length} higher-priority unassigned incident(s) (${higherPriorityWaiting
      .slice(0, 2)
      .map((i) => i.id)
      .join(', ')}) are waiting. Prioritize higher-scored incidents first.`;
  } else if (best.specializationMatch !== 'PRIMARY') {
    conflictWarning = `No primary ${spec.primary.join(' / ')} unit is available. Recommending best ${best.specializationMatch.toLowerCase()} unit (${best.team.category}).`;
  }

  const whatIfMatrix = scoredCandidates.slice(0, 5).map((c) => ({
    teamId: c.team.id,
    teamName: c.team.name,
    category: c.team.category,
    distanceKm: c.distanceKm,
    etaMinutes: c.etaMinutes,
    suitabilityPct: c.compositeScore,
    impactNote:
      c.team.id === best.team.id
        ? 'Optimal dispatch — fastest qualified coverage'
        : c.specializationMatch === 'PRIMARY'
          ? `+${Math.max(0, c.etaMinutes - best.etaMinutes)}m delay vs optimal`
          : `Cross-role deployment (${c.team.category})`,
  }));

  return {
    incidentId: incident.id,
    recommended: best,
    alternatives,
    unavailableRelevantCount: relevantBusyOrOffline,
    conflictWarning,
    explanation: `Evaluated ${availableTeams.length} available team(s) (${relevantBusyOrOffline} matching units currently busy/offline). Selected ${best.team.id} (${best.team.name}) with composite fit ${best.compositeScore}/100: ${best.reason}`,
    whatIfMatrix,
  };
}
