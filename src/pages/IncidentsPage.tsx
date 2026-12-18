import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Search,
  Edit3,
  Eye,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useEmergency } from '../context/EmergencyContext';
import {
  EmergencyCategory,
  Incident,
  IncidentStatus,
  SeverityLevel,
} from '../types/emergency';
import {
  formatDateTime,
  getIncidentStatusClass,
  getSeverityBadgeClass,
} from '../utils/formatters';
import { NEON_CITY_ZONES } from '../data/seedData';

const CATEGORIES: EmergencyCategory[] = [
  'Medical Emergency',
  'Fire Emergency',
  'Road Accident',
  'Crime / Security Threat',
  'Natural Disaster',
  'Building Collapse',
  'Industrial Accident',
  'Other Emergency',
];

const PAGE_SIZE = 8;

export const IncidentsPage: React.FC = () => {
  const {
    prioritizedIncidents,
    setReportModalOpen,
    updateIncidentDetails,
  } = useEmergency();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<EmergencyCategory | 'ALL'>('ALL');
  const [severityFilter, setSeverityFilter] = useState<SeverityLevel | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'priority' | 'newest' | 'people'>('priority');
  const [page, setPage] = useState(1);

  const [editingIncident, setEditingIncident] = useState<Incident | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSeverity, setEditSeverity] = useState<SeverityLevel>('HIGH');
  const [editCategory, setEditCategory] = useState<EmergencyCategory>('Medical Emergency');
  const [editZone, setEditZone] = useState('Downtown');
  const [editLocation, setEditLocation] = useState('');
  const [editPeople, setEditPeople] = useState(1);
  const [editDescription, setEditDescription] = useState('');

  const openEdit = (inc: Incident) => {
    setEditingIncident(inc);
    setEditTitle(inc.title);
    setEditSeverity(inc.severity);
    setEditCategory(inc.category);
    setEditZone(inc.zone);
    setEditLocation(inc.location);
    setEditPeople(inc.peopleAffected);
    setEditDescription(inc.description);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIncident) return;
    updateIncidentDetails(editingIncident.id, {
      title: editTitle.trim(),
      severity: editSeverity,
      category: editCategory,
      zone: editZone,
      location: editLocation.trim(),
      peopleAffected: Math.max(1, editPeople),
      description: editDescription.trim(),
    });
    setEditingIncident(null);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = prioritizedIncidents.filter(({ incident }) => {
      if (categoryFilter !== 'ALL' && incident.category !== categoryFilter) return false;
      if (severityFilter !== 'ALL' && incident.severity !== severityFilter) return false;
      if (statusFilter !== 'ALL' && incident.status !== statusFilter) return false;
      if (
        q &&
        !incident.id.toLowerCase().includes(q) &&
        !incident.title.toLowerCase().includes(q) &&
        !incident.location.toLowerCase().includes(q) &&
        !incident.zone.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'newest') {
      return [...list].sort(
        (a, b) =>
          new Date(b.incident.reportedAt).getTime() -
          new Date(a.incident.reportedAt).getTime()
      );
    }
    if (sortBy === 'people') {
      return [...list].sort(
        (a, b) => b.incident.peopleAffected - a.incident.peopleAffected
      );
    }
    return list;
  }, [prioritizedIncidents, search, categoryFilter, severityFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[#F4F7FC]">
            Incident Management Registry
          </h1>
          <p className="text-xs text-[#9AA8BD]">
            Register, filter, edit, and triage all Neon City emergency incidents
          </p>
        </div>
        <button
          onClick={() => setReportModalOpen(true)}
          className="flex items-center gap-1.5 rounded-lg bg-[#00E5FF] px-4 py-2 text-xs font-bold text-[#080B14] hover:bg-[#33ECFF] cursor-pointer"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" /> REPORT NEW EMERGENCY
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="card-surface rounded-xl p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#9AA8BD]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by ID, title, location, zone..."
            className="w-full rounded-lg border border-slate-700 bg-[#080B14] pl-8 pr-3 py-2 text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value as EmergencyCategory | 'ALL');
            setPage(1);
          }}
          className="rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC]"
        >
          <option value="ALL">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={severityFilter}
          onChange={(e) => {
            setSeverityFilter(e.target.value as SeverityLevel | 'ALL');
            setPage(1);
          }}
          className="rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC]"
        >
          <option value="ALL">All Severities</option>
          <option value="CRITICAL">CRITICAL</option>
          <option value="HIGH">HIGH</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="LOW">LOW</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as IncidentStatus | 'ALL');
            setPage(1);
          }}
          className="rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC]"
        >
          <option value="ALL">All Statuses</option>
          <option value="REPORTED">REPORTED</option>
          <option value="PRIORITIZED">PRIORITIZED</option>
          <option value="AWAITING_DISPATCH">AWAITING_DISPATCH</option>
          <option value="DISPATCHED">DISPATCHED</option>
          <option value="EN_ROUTE">EN_ROUTE</option>
          <option value="ON_SCENE">ON_SCENE</option>
          <option value="RESOLVED">RESOLVED</option>
          <option value="CLOSED">CLOSED</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'priority' | 'newest' | 'people')}
          className="rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#00E5FF]"
        >
          <option value="priority">Sort: Priority Score</option>
          <option value="newest">Sort: Most Recent</option>
          <option value="people">Sort: People Affected</option>
        </select>
      </div>

      {/* Table */}
      <div className="card-surface rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-[#080B14]/70 text-[10px] uppercase tracking-wider text-[#9AA8BD]">
              <tr>
                <th className="px-4 py-3">Incident</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Severity</th>
                <th className="px-3 py-3">Priority</th>
                <th className="px-3 py-3">Location / Zone</th>
                <th className="px-3 py-3">Affected</th>
                <th className="px-3 py-3">Reported</th>
                <th className="px-3 py-3">Status / Team</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-[#9AA8BD]">
                    No incidents match your active filters.
                  </td>
                </tr>
              ) : (
                paginated.map(({ incident, assessment }) => (
                  <tr key={incident.id} className="hover:bg-slate-800/35 transition">
                    <td className="px-4 py-3">
                      <div className="font-mono-tech font-bold text-[#00E5FF]">
                        {incident.id}
                      </div>
                      <div className="text-[#F4F7FC] font-medium max-w-[220px] truncate">
                        {incident.title}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[#9AA8BD]">{incident.category}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded px-2 py-0.5 font-mono-tech text-[10px] font-bold ${getSeverityBadgeClass(
                          incident.severity
                        )}`}
                      >
                        {incident.severity}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="font-mono-tech font-bold text-[#F4F7FC]">
                        {assessment.effectiveScore}
                      </span>
                      <span className="text-[#9AA8BD]">/100</span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="text-[#F4F7FC]">{incident.zone}</div>
                      <div className="text-[10px] text-[#9AA8BD] max-w-[160px] truncate">
                        {incident.location}
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono-tech text-[#F4F7FC]">
                      {incident.peopleAffected}
                    </td>
                    <td className="px-3 py-3 text-[#9AA8BD] whitespace-nowrap">
                      {formatDateTime(incident.reportedAt)}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-block rounded px-2 py-0.5 font-mono-tech text-[10px] ${getIncidentStatusClass(
                          incident.status
                        )}`}
                      >
                        {incident.status}
                      </span>
                      <div className="mt-0.5 font-mono-tech text-[10px] text-[#9AA8BD]">
                        {incident.assignedTeamId ?? 'Unassigned'}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => navigate(`/tracking/${incident.id}`)}
                          className="rounded border border-slate-700 p-1.5 text-[#9AA8BD] hover:border-[#00E5FF] hover:text-[#00E5FF] cursor-pointer"
                          title="Track Incident Lifecycle"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => openEdit(incident)}
                          className="rounded border border-slate-700 p-1.5 text-[#9AA8BD] hover:border-[#7C5CFF] hover:text-[#B4A3FF] cursor-pointer"
                          title="Edit Incident Details"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        {!incident.assignedTeamId &&
                          incident.status !== 'RESOLVED' &&
                          incident.status !== 'CLOSED' && (
                            <button
                              onClick={() => navigate(`/dispatch?incident=${incident.id}`)}
                              className="rounded border border-[#00E5FF]/40 bg-[#00E5FF]/15 p-1.5 text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#080B14] cursor-pointer"
                              title="Get Dispatch Recommendation"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                            </button>
                          )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-800 px-4 py-3 text-xs text-[#9AA8BD]">
          <span>
            Showing {paginated.length} of {filtered.length} incident(s)
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-slate-700 p-1 disabled:opacity-40 hover:border-[#00E5FF] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-mono-tech">
              Page {currentPage} / {totalPages}
            </span>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-slate-700 p-1 disabled:opacity-40 hover:border-[#00E5FF] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Edit Incident Modal */}
      {editingIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#101827] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#F4F7FC]">
                Edit Incident {editingIncident.id}
              </h3>
              <button
                onClick={() => setEditingIncident(null)}
                className="text-[#9AA8BD] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#9AA8BD] mb-1">Title</label>
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#9AA8BD] mb-1">Category</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as EmergencyCategory)}
                    className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[#9AA8BD] mb-1">Severity</label>
                  <select
                    value={editSeverity}
                    onChange={(e) => setEditSeverity(e.target.value as SeverityLevel)}
                    className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC]"
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#9AA8BD] mb-1">Zone</label>
                  <select
                    value={editZone}
                    onChange={(e) => setEditZone(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC]"
                  >
                    {NEON_CITY_ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[#9AA8BD] mb-1">People Affected</label>
                  <input
                    type="number"
                    min={1}
                    value={editPeople}
                    onChange={(e) => setEditPeople(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[#9AA8BD] mb-1">Location</label>
                <input
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC]"
                />
              </div>
              <div>
                <label className="block text-[#9AA8BD] mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingIncident(null)}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-[#9AA8BD]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#00E5FF] px-4 py-2 font-bold text-[#080B14] cursor-pointer"
                >
                  Save & Recalculate Priority
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
};
