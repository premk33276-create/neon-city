import { Incident } from '../types/emergency';
import { assessIncidentPriority } from '../engine/priorityEngine';
import { PriorityWeights } from '../types/emergency';

export function exportIncidentsToCsv(
  incidents: Incident[],
  weights: PriorityWeights,
  filename = 'neon-city-incidents-report.csv'
): void {
  const headers = [
    'Incident ID',
    'Title',
    'Category',
    'Severity',
    'Priority Score',
    'Priority Classification',
    'Status',
    'Zone',
    'Location',
    'Latitude',
    'Longitude',
    'People Affected',
    'Assigned Team',
    'Reported At',
    'Dispatched At',
    'Resolved At',
    'Response Time (min)',
    'Reporter',
  ];

  const escapeCell = (val: string | number | undefined | null) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = incidents.map((inc) => {
    const assessment = assessIncidentPriority(inc, weights);
    return [
      inc.id,
      inc.title,
      inc.category,
      inc.severity,
      assessment.effectiveScore,
      assessment.classification,
      inc.status,
      inc.zone,
      inc.location,
      inc.latitude,
      inc.longitude,
      inc.peopleAffected,
      inc.assignedTeamId ?? 'UNASSIGNED',
      inc.reportedAt,
      inc.dispatchedAt ?? '',
      inc.resolvedAt ?? '',
      inc.responseTimeMinutes ?? '',
      inc.reporterName,
    ]
      .map(escapeCell)
      .join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
