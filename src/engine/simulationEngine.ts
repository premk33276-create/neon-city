import {
  EmergencyCategory,
  Incident,
  PriorityWeights,
  ResponseTeam,
  SeverityLevel,
  SimulationAllocationItem,
  SimulationReport,
} from '../types/emergency';
import { assessIncidentPriority } from './priorityEngine';
import { recommendDispatchForIncident } from './dispatchEngine';

interface OutbreakTemplate {
  title: string;
  category: EmergencyCategory;
  severity: SeverityLevel;
  location: string;
  zone: string;
  latitude: number;
  longitude: number;
  peopleAffected: number;
  description: string;
  reporterName: string;
  contactNumber: string;
  waitMinutesAgo: number;
}

const OUTBREAK_SCENARIOS: OutbreakTemplate[][] = [
  [
    {
      title: 'Structural Wing Collapse at Horizon Apartments',
      category: 'Building Collapse',
      severity: 'CRITICAL',
      location: '420 Horizon Blvd, Residential Zone',
      zone: 'Residential Zone',
      latitude: 37.7615,
      longitude: -122.4352,
      peopleAffected: 24,
      description:
        'Partial 4-story residential collapse following subterranean gas line rupture; occupants trapped in lower stairwell.',
      reporterName: 'Elena Rostova (Sector Warden)',
      contactNumber: '+1-555-0194',
      waitMinutesAgo: 11,
    },
    {
      title: 'Chemical Tank Flash Fire — Industrial Zone',
      category: 'Fire Emergency',
      severity: 'CRITICAL',
      location: 'Sector 7 Foundry Way, Industrial Zone',
      zone: 'Industrial Zone',
      latitude: 37.7528,
      longitude: -122.3915,
      peopleAffected: 14,
      description:
        'High-intensity solvent fire spreading toward adjacent pressurized storage tanks; dense smoke plume moving east.',
      reporterName: 'Automated Plant Telemetry',
      contactNumber: '+1-555-0148',
      waitMinutesAgo: 8,
    },
    {
      title: 'Mass Cardiac & Respiratory Distress at Metro Hub',
      category: 'Medical Emergency',
      severity: 'CRITICAL',
      location: '100 Downtown Concourse, Downtown',
      zone: 'Downtown',
      latitude: 37.7862,
      longitude: -122.4088,
      peopleAffected: 6,
      description:
        'Multiple commuters exhibiting acute respiratory collapse and cardiac arrest inside transit concourse.',
      reporterName: 'Transit Security Desk',
      contactNumber: '+1-555-0112',
      waitMinutesAgo: 6,
    },
    {
      title: 'Multi-Vehicle Pileup on Central Highway',
      category: 'Road Accident',
      severity: 'HIGH',
      location: 'Central Highway Milepost 14, Overpass B',
      zone: 'Central Highway',
      latitude: 37.7724,
      longitude: -122.4195,
      peopleAffected: 7,
      description:
        'Five-vehicle collision blocking all northbound lanes; two drivers pinned inside deformed cabins.',
      reporterName: 'Highway Camera Node 14',
      contactNumber: '+1-555-0177',
      waitMinutesAgo: 4,
    },
    {
      title: 'Armed Perimeter Breach at Meridian Exchange',
      category: 'Crime / Security Threat',
      severity: 'MEDIUM',
      location: '88 Meridian Plaza, Commercial District',
      zone: 'Commercial District',
      latitude: 37.7918,
      longitude: -122.4012,
      peopleAffected: 3,
      description:
        'Security alarm triggered by armed intruders in vault lobby; staff sheltering inside reinforced office.',
      reporterName: 'Meridian Vault Ops',
      contactNumber: '+1-555-0163',
      waitMinutesAgo: 2,
    },
  ],
  [
    {
      title: 'Substation Transformer Explosion & Arc Fire',
      category: 'Industrial Accident',
      severity: 'CRITICAL',
      location: 'Grid Substation 9, Industrial Zone',
      zone: 'Industrial Zone',
      latitude: 37.7564,
      longitude: -122.3982,
      peopleAffected: 18,
      description:
        'High-voltage transformer detonation causing electrical burns and toxic coolant vapor leak.',
      reporterName: 'Neon Grid Control',
      contactNumber: '+1-555-0181',
      waitMinutesAgo: 12,
    },
    {
      title: 'High-Rise Atrium Fire — Downtown Tower',
      category: 'Fire Emergency',
      severity: 'CRITICAL',
      location: '550 Nexus Ave, Downtown',
      zone: 'Downtown',
      latitude: 37.7885,
      longitude: -122.4041,
      peopleAffected: 22,
      description:
        'Rapidly escalating fire on floors 11-12 with smoke entering upper stairwell evacuation routes.',
      reporterName: 'Building Safety Officer',
      contactNumber: '+1-555-0130',
      waitMinutesAgo: 7,
    },
    {
      title: 'Pedestrian Shuttle Collision in Commercial District',
      category: 'Road Accident',
      severity: 'HIGH',
      location: 'Market & 4th Promenade, Commercial District',
      zone: 'Commercial District',
      latitude: 37.7841,
      longitude: -122.4114,
      peopleAffected: 9,
      description:
        'Autonomous shuttle swerved onto crosswalk injuring multiple pedestrians.',
      reporterName: 'Traffic Patrol Unit',
      contactNumber: '+1-555-0129',
      waitMinutesAgo: 5,
    },
    {
      title: 'Acute Anaphylaxis Cluster at Civic Banquet',
      category: 'Medical Emergency',
      severity: 'HIGH',
      location: '12 Civic Plaza, Downtown',
      zone: 'Downtown',
      latitude: 37.7793,
      longitude: -122.4188,
      peopleAffected: 4,
      description:
        'Four attendees experiencing severe airway swelling requiring immediate epinephrine and ALS transport.',
      reporterName: 'Event Medic',
      contactNumber: '+1-555-0155',
      waitMinutesAgo: 3,
    },
    {
      title: 'Coastal Surge Barrier Breach',
      category: 'Natural Disaster',
      severity: 'MEDIUM',
      location: 'Pier 27 Floodgate, Neon Harbor',
      zone: 'Neon Harbor',
      latitude: 37.8022,
      longitude: -122.4075,
      peopleAffected: 5,
      description:
        'Storm surge overtopping harbor seawall; warehouse crew stranded on elevated loading dock.',
      reporterName: 'Harbor Master',
      contactNumber: '+1-555-0140',
      waitMinutesAgo: 2,
    },
  ],
];

export interface SimulationExecutionResult {
  newIncidents: Incident[];
  updatedTeams: ResponseTeam[];
  report: SimulationReport;
}

export function runOutbreakSimulation(
  currentTeams: ResponseTeam[],
  existingIncidents: Incident[],
  weights: PriorityWeights,
  config: { averageSpeedKmh: number; trafficMultiplier: number },
  scenarioIndex: number,
  operatorName: string
): SimulationExecutionResult {
  const now = Date.now();
  const runSuffix = String(now).slice(-4);
  const templateSet = OUTBREAK_SCENARIOS[scenarioIndex % OUTBREAK_SCENARIOS.length];

  // 1. Register all simultaneous incidents
  const createdIncidents: Incident[] = templateSet.map((tpl, idx) => {
    const reportedAt = new Date(now - tpl.waitMinutesAgo * 60000).toISOString();
    const id = `SIM-${runSuffix}-${idx + 1}`;
    return {
      id,
      title: tpl.title,
      category: tpl.category,
      description: tpl.description,
      severity: tpl.severity,
      location: tpl.location,
      zone: tpl.zone,
      latitude: tpl.latitude,
      longitude: tpl.longitude,
      reporterName: tpl.reporterName,
      contactNumber: tpl.contactNumber,
      peopleAffected: tpl.peopleAffected,
      additionalNotes: 'Generated by Simultaneous Emergency Outbreak Simulator.',
      reportedAt,
      status: 'PRIORITIZED',
      assignedTeamId: null,
      isSimulated: true,
      statusHistory: [
        {
          status: 'REPORTED',
          timestamp: reportedAt,
          actor: tpl.reporterName,
          note: 'Simultaneous outbreak telemetry received.',
        },
        {
          status: 'PRIORITIZED',
          timestamp: new Date(now).toISOString(),
          actor: 'Smart Priority Engine',
          note: 'Automatically triaged during multi-emergency outbreak.',
        },
      ],
    };
  });

  // 2. Score & sort strictly in descending priority order
  const scoredSorted = createdIncidents
    .map((inc) => ({
      incident: inc,
      assessment: assessIncidentPriority(inc, weights, now),
    }))
    .sort((a, b) => b.assessment.effectiveScore - a.assessment.effectiveScore);

  // Clone teams so we prevent duplicate assignment during batch allocation
  const workingTeams: ResponseTeam[] = currentTeams.map((t) => ({
    ...t,
    equipment: [...t.equipment],
    deploymentHistory: [...t.deploymentHistory],
  }));

  const teamsAvailableBefore = workingTeams.filter(
    (t) => t.status === 'AVAILABLE' && !t.assignedIncidentId
  ).length;

  const allocations: SimulationAllocationItem[] = [];
  const finalizedIncidents: Incident[] = [];

  // 3. Allocate scarce teams strictly in priority order
  for (const item of scoredSorted) {
    const rec = recommendDispatchForIncident(
      item.incident,
      workingTeams,
      [...existingIncidents, ...finalizedIncidents],
      {
        averageSpeedKmh: config.averageSpeedKmh,
        trafficMultiplier: config.trafficMultiplier,
        weights,
      }
    );

    if (rec.recommended) {
      const chosen = rec.recommended;
      const teamIdx = workingTeams.findIndex((t) => t.id === chosen.team.id);
      if (teamIdx !== -1) {
        const dispatchTime = new Date(now).toISOString();
        workingTeams[teamIdx] = {
          ...workingTeams[teamIdx],
          status: 'DISPATCHED',
          assignedIncidentId: item.incident.id,
          deploymentHistory: [
            {
              incidentId: item.incident.id,
              incidentTitle: item.incident.title,
              category: item.incident.category,
              dispatchedAt: dispatchTime,
            },
            ...workingTeams[teamIdx].deploymentHistory,
          ],
        };

        const updatedIncident: Incident = {
          ...item.incident,
          status: 'DISPATCHED',
          assignedTeamId: chosen.team.id,
          dispatchedAt: dispatchTime,
          statusHistory: [
            ...item.incident.statusHistory,
            {
              status: 'DISPATCHED',
              timestamp: dispatchTime,
              actor: operatorName,
              note: `Auto-dispatched ${chosen.team.id} (${chosen.distanceKm} km, ~${chosen.etaMinutes}m ETA) — Priority ${item.assessment.effectiveScore}/100.`,
            },
          ],
        };
        finalizedIncidents.push(updatedIncident);

        allocations.push({
          incidentId: updatedIncident.id,
          title: updatedIncident.title,
          category: updatedIncident.category,
          zone: updatedIncident.zone,
          priorityScore: item.assessment.effectiveScore,
          classification: item.assessment.classification,
          allocated: true,
          teamId: chosen.team.id,
          teamName: chosen.team.name,
          teamCategory: chosen.team.category,
          distanceKm: chosen.distanceKm,
          etaMinutes: chosen.etaMinutes,
          reason: chosen.reason,
        });
        continue;
      }
    }

    // No unit left — place into AWAITING_DISPATCH with clear explanation
    const waitTime = new Date(now).toISOString();
    const waitingIncident: Incident = {
      ...item.incident,
      status: 'AWAITING_DISPATCH',
      assignedTeamId: null,
      statusHistory: [
        ...item.incident.statusHistory,
        {
          status: 'AWAITING_DISPATCH',
          timestamp: waitTime,
          actor: 'Smart Dispatch Engine',
          note: 'Placed in priority wait queue: higher-scored incidents exhausted available response units.',
        },
      ],
    };
    finalizedIncidents.push(waitingIncident);

    allocations.push({
      incidentId: waitingIncident.id,
      title: waitingIncident.title,
      category: waitingIncident.category,
      zone: waitingIncident.zone,
      priorityScore: item.assessment.effectiveScore,
      classification: item.assessment.classification,
      allocated: false,
      reason:
        teamsAvailableBefore === 0
          ? 'Zero units were available at outbreak onset; queued strictly by priority score until a unit clears.'
          : `All ${teamsAvailableBefore} available unit(s) were allocated to higher-scoring emergencies (${allocations
              .filter((a) => a.allocated)
              .map((a) => `${a.incidentId}: ${a.priorityScore}pt`)
              .join(', ')}).`,
    });
  }

  const teamsAssigned = allocations.filter((a) => a.allocated).length;
  const incidentsWaiting = allocations.filter((a) => !a.allocated).length;
  const criticalCount = scoredSorted.filter(
    (s) => s.assessment.classification === 'CRITICAL'
  ).length;

  const dispatchEfficiencyPct =
    teamsAvailableBefore === 0
      ? 0
      : Math.round((teamsAssigned / Math.min(createdIncidents.length, teamsAvailableBefore)) * 100);

  const conflictSummary =
    incidentsWaiting > 0
      ? `${createdIncidents.length} simultaneous emergencies exceeded ${teamsAvailableBefore} available team(s). Top ${teamsAssigned} highest-priority incidents received immediate dispatch without duplicate assignments; ${incidentsWaiting} lower-ranked incident(s) held in AWAITING_DISPATCH.`
      : `All ${createdIncidents.length} simultaneous emergencies were matched to ${teamsAssigned} distinct available units in descending priority order.`;

  return {
    newIncidents: finalizedIncidents,
    updatedTeams: workingTeams,
    report: {
      runId: `SIM-RUN-${runSuffix}`,
      timestamp: new Date(now).toISOString(),
      totalEmergencies: createdIncidents.length,
      criticalCount,
      teamsAvailableBefore,
      teamsAssigned,
      incidentsWaiting,
      dispatchEfficiencyPct,
      allocations,
      conflictSummary,
    },
  };
}
