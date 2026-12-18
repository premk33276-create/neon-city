export type EmergencyCategory =
  | 'Medical Emergency'
  | 'Fire Emergency'
  | 'Road Accident'
  | 'Crime / Security Threat'
  | 'Natural Disaster'
  | 'Building Collapse'
  | 'Industrial Accident'
  | 'Other Emergency';

export type SeverityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type PriorityClassification = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type IncidentStatus =
  | 'REPORTED'
  | 'PRIORITIZED'
  | 'AWAITING_DISPATCH'
  | 'DISPATCHED'
  | 'EN_ROUTE'
  | 'ON_SCENE'
  | 'RESOLVED'
  | 'CLOSED';

export type TeamCategory =
  | 'Ambulance'
  | 'Fire and Rescue'
  | 'Police'
  | 'Disaster Response';

export type TeamStatus =
  | 'AVAILABLE'
  | 'DISPATCHED'
  | 'EN_ROUTE'
  | 'ON_SCENE'
  | 'BUSY'
  | 'OFFLINE';

export interface StatusHistoryEntry {
  status: IncidentStatus;
  timestamp: string;
  actor: string;
  note?: string;
}

export interface PriorityBreakdownItem {
  factor: 'Severity' | 'Emergency Category' | 'Waiting Time' | 'People Affected';
  label: string;
  rawPoints: number;
  maxRawPoints: number;
  normalizedPoints: number;
  explanation: string;
}

export interface PriorityAssessment {
  calculatedScore: number;
  effectiveScore: number;
  classification: PriorityClassification;
  isOverridden: boolean;
  overrideScore?: number;
  overrideReason?: string;
  overrideBy?: string;
  overrideAt?: string;
  breakdown: PriorityBreakdownItem[];
  summary: string;
}

export interface Incident {
  id: string;
  title: string;
  category: EmergencyCategory;
  description: string;
  severity: SeverityLevel;
  location: string;
  zone: string;
  latitude: number;
  longitude: number;
  reporterName: string;
  contactNumber: string;
  peopleAffected: number;
  additionalNotes: string;
  reportedAt: string; // ISO timestamp
  status: IncidentStatus;
  assignedTeamId: string | null;
  dispatchedAt?: string;
  arrivedAt?: string;
  resolvedAt?: string;
  responseTimeMinutes?: number;
  resolutionNotes?: string;
  statusHistory: StatusHistoryEntry[];
  priorityOverride?: {
    score: number;
    reason: string;
    operator: string;
    timestamp: string;
  };
  isSimulated?: boolean;
  escalated?: boolean;
}

export interface DeploymentHistoryItem {
  incidentId: string;
  incidentTitle: string;
  category: EmergencyCategory;
  dispatchedAt: string;
  resolvedAt?: string;
  responseTimeMinutes?: number;
}

export interface ResponseTeam {
  id: string;
  name: string;
  category: TeamCategory;
  memberCount: number;
  vehicleId: string;
  currentLocation: string;
  zone: string;
  latitude: number;
  longitude: number;
  status: TeamStatus;
  assignedIncidentId: string | null;
  estimatedResponseTimeMin: number; // baseline readiness / staging overhead
  equipment: string[];
  deploymentHistory: DeploymentHistoryItem[];
}

export interface TeamCandidateScore {
  team: ResponseTeam;
  distanceKm: number;
  etaMinutes: number;
  specializationMatch: 'PRIMARY' | 'SECONDARY' | 'SUPPORT';
  specializationScore: number;
  distanceScore: number;
  readinessScore: number;
  equipmentScore: number;
  compositeScore: number;
  reason: string;
  exclusionOrTradeoff: string;
}

export interface DispatchRecommendation {
  incidentId: string;
  recommended: TeamCandidateScore | null;
  alternatives: TeamCandidateScore[];
  unavailableRelevantCount: number;
  conflictWarning: string | null;
  explanation: string;
  whatIfMatrix: Array<{
    teamId: string;
    teamName: string;
    category: TeamCategory;
    distanceKm: number;
    etaMinutes: number;
    suitabilityPct: number;
    impactNote: string;
  }>;
}

export interface PriorityWeights {
  severity: {
    CRITICAL: number;
    HIGH: number;
    MEDIUM: number;
    LOW: number;
  };
  category: {
    'Medical Emergency': number;
    'Fire Emergency': number;
    'Building Collapse': number;
    'Road Accident': number;
    'Natural Disaster': number;
    'Industrial Accident': number;
    'Crime / Security Threat': number;
    'Other Emergency': number;
  };
  waitingTime: {
    gt15: number;
    from10to15: number;
    from5to10: number;
    lt5: number;
  };
  peopleAffected: {
    gt20: number;
    from10to20: number;
    from5to9: number;
    from1to4: number;
  };
}

export interface SystemSettings {
  operatorName: string;
  operatorRole: string;
  averageSpeedKmh: number;
  trafficMultiplier: number;
  escalationThresholdMinutes: number;
  autoPrioritize: boolean;
  preferOfflineMapFallback: boolean;
  weights: PriorityWeights;
}

export interface AuditLogEntry {
  id: string;
  action:
    | 'INCIDENT_REPORTED'
    | 'INCIDENT_UPDATED'
    | 'PRIORITY_CALCULATED'
    | 'PRIORITY_OVERRIDDEN'
    | 'TEAM_RECOMMENDED'
    | 'TEAM_DISPATCHED'
    | 'DISPATCH_OVERRIDDEN'
    | 'STATUS_CHANGED'
    | 'INCIDENT_RESOLVED'
    | 'TEAM_RELEASED'
    | 'TEAM_ADDED'
    | 'TEAM_UPDATED'
    | 'TEAM_REMOVED'
    | 'ESCALATION_TRIGGERED'
    | 'SIMULATION_RUN'
    | 'SETTINGS_UPDATED';
  timestamp: string;
  operator: string;
  incidentId?: string;
  teamId?: string;
  previousValue?: string;
  newValue?: string;
  details: string;
}

export interface AppNotification {
  id: string;
  type: 'critical' | 'warning' | 'info' | 'success';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  incidentId?: string;
}

export interface SimulationAllocationItem {
  incidentId: string;
  title: string;
  category: EmergencyCategory;
  zone: string;
  priorityScore: number;
  classification: PriorityClassification;
  allocated: boolean;
  teamId?: string;
  teamName?: string;
  teamCategory?: TeamCategory;
  distanceKm?: number;
  etaMinutes?: number;
  reason: string;
}

export interface SimulationReport {
  runId: string;
  timestamp: string;
  totalEmergencies: number;
  criticalCount: number;
  teamsAvailableBefore: number;
  teamsAssigned: number;
  incidentsWaiting: number;
  dispatchEfficiencyPct: number;
  allocations: SimulationAllocationItem[];
  conflictSummary: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}
