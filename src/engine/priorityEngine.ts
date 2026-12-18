import {
  Incident,
  PriorityAssessment,
  PriorityBreakdownItem,
  PriorityClassification,
  PriorityWeights,
} from '../types/emergency';

export const DEFAULT_PRIORITY_WEIGHTS: PriorityWeights = {
  severity: {
    CRITICAL: 50,
    HIGH: 35,
    MEDIUM: 20,
    LOW: 10,
  },
  category: {
    'Medical Emergency': 20,
    'Fire Emergency': 20,
    'Building Collapse': 20,
    'Road Accident': 18,
    'Natural Disaster': 18,
    'Industrial Accident': 17,
    'Crime / Security Threat': 15,
    'Other Emergency': 10,
  },
  waitingTime: {
    gt15: 15,
    from10to15: 12,
    from5to10: 8,
    lt5: 3,
  },
  peopleAffected: {
    gt20: 15,
    from10to20: 12,
    from5to9: 8,
    from1to4: 4,
  },
};

export function getWaitingMinutes(reportedAt: string, nowMs = Date.now()): number {
  const reportedMs = new Date(reportedAt).getTime();
  if (Number.isNaN(reportedMs)) return 0;
  return Math.max(0, Math.round((nowMs - reportedMs) / 60000));
}

export function classifyPriority(score: number): PriorityClassification {
  if (score >= 80) return 'CRITICAL';
  if (score >= 60) return 'HIGH';
  if (score >= 35) return 'MEDIUM';
  return 'LOW';
}

/**
 * Explainable deterministic triage & priority scoring engine.
 * Note: Prototype configurable scoring weights (0-100 normalized scale),
 * not a clinically validated emergency triage protocol.
 */
export function assessIncidentPriority(
  incident: Incident,
  weights: PriorityWeights = DEFAULT_PRIORITY_WEIGHTS,
  nowMs = Date.now()
): PriorityAssessment {
  const sevRaw = weights.severity[incident.severity];
  const sevMax = Math.max(1, weights.severity.CRITICAL);

  const catRaw = weights.category[incident.category];
  const catMax = Math.max(1, ...Object.values(weights.category));

  // If incident is already resolved or closed, waiting time stops accruing at resolution time
  const effectiveNow =
    incident.resolvedAt && (incident.status === 'RESOLVED' || incident.status === 'CLOSED')
      ? new Date(incident.resolvedAt).getTime()
      : nowMs;
  const waitingMin = getWaitingMinutes(incident.reportedAt, effectiveNow);

  let waitRaw = weights.waitingTime.lt5;
  let waitLabel = `${waitingMin} min (< 5 min)`;
  if (waitingMin > 15) {
    waitRaw = weights.waitingTime.gt15;
    waitLabel = `${waitingMin} min (> 15 min)`;
  } else if (waitingMin >= 10) {
    waitRaw = weights.waitingTime.from10to15;
    waitLabel = `${waitingMin} min (10–15 min)`;
  } else if (waitingMin >= 5) {
    waitRaw = weights.waitingTime.from5to10;
    waitLabel = `${waitingMin} min (5–10 min)`;
  }
  const waitMax = Math.max(1, weights.waitingTime.gt15);

  const ppl = Math.max(1, incident.peopleAffected || 1);
  let pplRaw = weights.peopleAffected.from1to4;
  let pplLabel = `${ppl} ${ppl === 1 ? 'person' : 'people'} (1–4)`;
  if (ppl > 20) {
    pplRaw = weights.peopleAffected.gt20;
    pplLabel = `${ppl} people (> 20)`;
  } else if (ppl >= 10) {
    pplRaw = weights.peopleAffected.from10to20;
    pplLabel = `${ppl} people (10–20)`;
  } else if (ppl >= 5) {
    pplRaw = weights.peopleAffected.from5to9;
    pplLabel = `${ppl} people (5–9)`;
  }
  const pplMax = Math.max(1, weights.peopleAffected.gt20);

  const totalMaxPossible = sevMax + catMax + waitMax + pplMax;
  const rawTotal = sevRaw + catRaw + waitRaw + pplRaw;
  const scale = totalMaxPossible > 0 ? 100 / totalMaxPossible : 1;

  const breakdown: PriorityBreakdownItem[] = [
    {
      factor: 'Severity',
      label: incident.severity,
      rawPoints: sevRaw,
      maxRawPoints: sevMax,
      normalizedPoints: Math.round(sevRaw * scale * 10) / 10,
      explanation: `Operator-reported severity level ${incident.severity} contributes ${sevRaw}/${sevMax} base points.`,
    },
    {
      factor: 'Emergency Category',
      label: incident.category,
      rawPoints: catRaw,
      maxRawPoints: catMax,
      normalizedPoints: Math.round(catRaw * scale * 10) / 10,
      explanation: `${incident.category} carries a risk weight of ${catRaw}/${catMax} based on life-safety hazard profile.`,
    },
    {
      factor: 'Waiting Time',
      label: waitLabel,
      rawPoints: waitRaw,
      maxRawPoints: waitMax,
      normalizedPoints: Math.round(waitRaw * scale * 10) / 10,
      explanation: `Incident elapsed wait time of ${waitingMin} min adds ${waitRaw}/${waitMax} escalation points.`,
    },
    {
      factor: 'People Affected',
      label: pplLabel,
      rawPoints: pplRaw,
      maxRawPoints: pplMax,
      normalizedPoints: Math.round(pplRaw * scale * 10) / 10,
      explanation: `${ppl} affected individual(s) adds ${pplRaw}/${pplMax} casualty-impact points.`,
    },
  ];

  const calculatedScore = Math.min(100, Math.max(0, Math.round(rawTotal * scale)));
  const isOverridden = Boolean(incident.priorityOverride);
  const effectiveScore = isOverridden
    ? Math.min(100, Math.max(0, incident.priorityOverride!.score))
    : calculatedScore;

  const classification = classifyPriority(effectiveScore);

  const summary = isOverridden
    ? `Manual commander override (${effectiveScore}/100, ${classification}) applied over calculated ${calculatedScore}/100. Reason: ${incident.priorityOverride!.reason}`
    : `Weighted prototype score ${calculatedScore}/100 (${classification}): ${incident.severity} severity (${sevRaw}pt) + ${incident.category} (${catRaw}pt) + ${waitingMin}m wait (${waitRaw}pt) + ${ppl} affected (${pplRaw}pt).`;

  return {
    calculatedScore,
    effectiveScore,
    classification,
    isOverridden,
    overrideScore: incident.priorityOverride?.score,
    overrideReason: incident.priorityOverride?.reason,
    overrideBy: incident.priorityOverride?.operator,
    overrideAt: incident.priorityOverride?.timestamp,
    breakdown,
    summary,
  };
}

export interface PrioritizedIncident {
  incident: Incident;
  assessment: PriorityAssessment;
  waitingMinutes: number;
}

export function sortIncidentsByPriority(
  incidents: Incident[],
  weights: PriorityWeights = DEFAULT_PRIORITY_WEIGHTS,
  nowMs = Date.now()
): PrioritizedIncident[] {
  return incidents
    .map((incident) => ({
      incident,
      assessment: assessIncidentPriority(incident, weights, nowMs),
      waitingMinutes: getWaitingMinutes(incident.reportedAt, nowMs),
    }))
    .sort((a, b) => {
      // Closed/resolved incidents sink below active incidents in operational queue sorting
      const aClosed = a.incident.status === 'RESOLVED' || a.incident.status === 'CLOSED';
      const bClosed = b.incident.status === 'RESOLVED' || b.incident.status === 'CLOSED';
      if (aClosed !== bClosed) return aClosed ? 1 : -1;

      // Never allow low priority to outrank critical/higher score
      if (b.assessment.effectiveScore !== a.assessment.effectiveScore) {
        return b.assessment.effectiveScore - a.assessment.effectiveScore;
      }
      // Tie-breaker: longer waiting time first
      return b.waitingMinutes - a.waitingMinutes;
    });
}
