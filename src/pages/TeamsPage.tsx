import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  Plus,
  Edit3,
  Trash2,
  MapPin,
  Shield,
  X,
  CheckCircle2,
  Wrench,
} from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { ResponseTeam, TeamCategory, TeamStatus } from '../types/emergency';
import {
  formatDateTime,
  getTeamCategoryColor,
  getTeamStatusClass,
} from '../utils/formatters';
import { NEON_CITY_ZONES } from '../data/seedData';
import { useNavigate } from 'react-router-dom';

const CATEGORIES: TeamCategory[] = [
  'Ambulance',
  'Fire and Rescue',
  'Police',
  'Disaster Response',
];

const TEAM_STATUSES: TeamStatus[] = [
  'AVAILABLE',
  'DISPATCHED',
  'EN_ROUTE',
  'ON_SCENE',
  'BUSY',
  'OFFLINE',
];

export const TeamsPage: React.FC = () => {
  const { teams, addTeam, updateTeam, removeTeam, changeTeamStatus } = useEmergency();
  const navigate = useNavigate();

  const [categoryFilter, setCategoryFilter] = useState<TeamCategory | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<TeamStatus | 'ALL'>('ALL');
  const [selectedTeamId, setSelectedTeamId] = useState<string>(teams[0]?.id ?? '');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<ResponseTeam | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  // Form state
  const [teamId, setTeamId] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<TeamCategory>('Ambulance');
  const [memberCount, setMemberCount] = useState(4);
  const [vehicleId, setVehicleId] = useState('');
  const [zone, setZone] = useState('Downtown');
  const [currentLocation, setCurrentLocation] = useState('');
  const [latitude, setLatitude] = useState('37.7850');
  const [longitude, setLongitude] = useState('-122.4080');
  const [estimatedResponseTimeMin, setEstimatedResponseTimeMin] = useState(3);
  const [equipmentInput, setEquipmentInput] = useState('ALS Defibrillator, Trauma Kit');

  const filteredTeams = useMemo(
    () =>
      teams.filter((t) => {
        if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
        if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
        return true;
      }),
    [teams, categoryFilter, statusFilter]
  );

  const selectedTeam = useMemo(
    () => teams.find((t) => t.id === selectedTeamId) ?? filteredTeams[0] ?? null,
    [teams, selectedTeamId, filteredTeams]
  );

  const openAdd = () => {
    setEditingTeam(null);
    setTeamId(`AMB-${Math.floor(20 + Math.random() * 70)}`);
    setName('');
    setCategory('Ambulance');
    setMemberCount(4);
    setVehicleId('NC-UNIT-NEW');
    setZone('Downtown');
    setCurrentLocation('');
    setLatitude('37.7850');
    setLongitude('-122.4080');
    setEstimatedResponseTimeMin(3);
    setEquipmentInput('ALS Defibrillator, Trauma Kit, Oxygen Array');
    setIsModalOpen(true);
  };

  const openEdit = (team: ResponseTeam) => {
    setEditingTeam(team);
    setTeamId(team.id);
    setName(team.name);
    setCategory(team.category);
    setMemberCount(team.memberCount);
    setVehicleId(team.vehicleId);
    setZone(team.zone);
    setCurrentLocation(team.currentLocation);
    setLatitude(String(team.latitude));
    setLongitude(String(team.longitude));
    setEstimatedResponseTimeMin(team.estimatedResponseTimeMin);
    setEquipmentInput(team.equipment.join(', '));
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const equipment = equipmentInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingTeam) {
      updateTeam(editingTeam.id, {
        name: name.trim(),
        category,
        memberCount: Math.max(1, memberCount),
        vehicleId: vehicleId.trim(),
        zone,
        currentLocation: currentLocation.trim(),
        latitude: Number(latitude) || 37.785,
        longitude: Number(longitude) || -122.408,
        estimatedResponseTimeMin: Math.max(1, estimatedResponseTimeMin),
        equipment,
      });
      setIsModalOpen(false);
    } else {
      const ok = addTeam({
        id: teamId,
        name: name.trim(),
        category,
        memberCount: Math.max(1, memberCount),
        vehicleId: vehicleId.trim(),
        zone,
        currentLocation: currentLocation.trim(),
        latitude: Number(latitude) || 37.785,
        longitude: Number(longitude) || -122.408,
        status: 'AVAILABLE',
        estimatedResponseTimeMin: Math.max(1, estimatedResponseTimeMin),
        equipment,
      });
      if (ok) setIsModalOpen(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[#F4F7FC] flex items-center gap-2">
            <Users className="h-5 w-5 text-[#00E5FF]" />
            Response Team & Fleet Management
          </h1>
          <p className="text-xs text-[#9AA8BD]">
            Manage Neon City Ambulance, Fire & Rescue, Police, and Disaster Response units
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-1.5 rounded-lg bg-[#00E5FF] px-4 py-2 text-xs font-bold text-[#080B14] hover:bg-[#33ECFF] cursor-pointer"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" /> ADD RESPONSE TEAM
        </button>
      </div>

      {/* Filters */}
      <div className="card-surface rounded-xl p-3.5 flex flex-wrap items-center gap-3">
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as TeamCategory | 'ALL')}
          className="rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC]"
        >
          <option value="ALL">All Divisions ({teams.length})</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as TeamStatus | 'ALL')}
          className="rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC]"
        >
          <option value="ALL">All Operational Statuses</option>
          {TEAM_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Teams Grid */}
        <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-3.5 content-start">
          {filteredTeams.map((team) => {
            const isSelected = selectedTeam?.id === team.id;
            return (
              <div
                key={team.id}
                onClick={() => setSelectedTeamId(team.id)}
                className={`card-surface rounded-xl p-4 transition cursor-pointer ${
                  isSelected
                    ? 'border-[#00E5FF]/60 shadow-[0_0_24px_rgba(0,229,255,0.1)]'
                    : 'hover:border-slate-600'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: getTeamCategoryColor(team.category) }}
                      />
                      <span className="font-mono-tech text-xs font-bold text-[#00E5FF]">
                        {team.id}
                      </span>
                      <span className="text-[11px] text-[#9AA8BD]">· {team.vehicleId}</span>
                    </div>
                    <h3 className="mt-1 font-display text-sm font-bold text-[#F4F7FC]">
                      {team.name}
                    </h3>
                  </div>

                  <span
                    className={`rounded px-2 py-0.5 font-mono-tech text-[10px] font-bold ${getTeamStatusClass(
                      team.status
                    )}`}
                  >
                    {team.status}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center gap-1.5 text-xs text-[#9AA8BD]">
                  <MapPin className="h-3.5 w-3.5 text-[#00E5FF] shrink-0" />
                  <span className="truncate">{team.currentLocation}</span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                  <div className="text-[11px] text-[#9AA8BD]">
                    {team.category} · {team.memberCount} crew · {team.zone}
                  </div>
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <select
                      value={team.status}
                      onChange={(e) => changeTeamStatus(team.id, e.target.value as TeamStatus)}
                      className="rounded border border-slate-700 bg-[#080B14] px-2 py-1 font-mono-tech text-[10px] text-[#F4F7FC]"
                    >
                      {TEAM_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => openEdit(team)}
                      className="rounded border border-slate-700 p-1 text-[#9AA8BD] hover:text-[#00E5FF]"
                      title="Edit Team"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setConfirmRemoveId(team.id)}
                      className="rounded border border-slate-700 p-1 text-[#9AA8BD] hover:text-[#FF3B5C]"
                      title="Remove Team"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Team Detail Drawer */}
        <div className="xl:col-span-4">
          {selectedTeam ? (
            <div className="card-surface rounded-xl p-5 space-y-4 sticky top-20">
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-mono-tech text-xs font-bold text-[#00E5FF]">
                    {selectedTeam.id} · {selectedTeam.category}
                  </span>
                  <h2 className="mt-1 font-display text-base font-bold text-[#F4F7FC]">
                    {selectedTeam.name}
                  </h2>
                </div>
                <span
                  className={`rounded px-2 py-0.5 font-mono-tech text-[10px] font-bold ${getTeamStatusClass(
                    selectedTeam.status
                  )}`}
                >
                  {selectedTeam.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg bg-[#080B14]/70 p-2.5 border border-slate-800">
                  <div className="text-[10px] text-[#9AA8BD]">Vehicle ID</div>
                  <div className="font-mono-tech font-semibold text-[#F4F7FC] mt-0.5">
                    {selectedTeam.vehicleId}
                  </div>
                </div>
                <div className="rounded-lg bg-[#080B14]/70 p-2.5 border border-slate-800">
                  <div className="text-[10px] text-[#9AA8BD]">Crew Size</div>
                  <div className="font-mono-tech font-semibold text-[#F4F7FC] mt-0.5">
                    {selectedTeam.memberCount} Specialists
                  </div>
                </div>
                <div className="rounded-lg bg-[#080B14]/70 p-2.5 border border-slate-800 col-span-2">
                  <div className="text-[10px] text-[#9AA8BD]">Coordinates (Simulated)</div>
                  <div className="font-mono-tech text-[#00E5FF] mt-0.5">
                    {selectedTeam.latitude.toFixed(4)}, {selectedTeam.longitude.toFixed(4)} ({selectedTeam.zone})
                  </div>
                </div>
              </div>

              {selectedTeam.assignedIncidentId && (
                <div className="rounded-lg border border-[#00E5FF]/35 bg-[#00E5FF]/10 p-3 text-xs">
                  <div className="font-semibold text-[#00E5FF]">Active Assignment</div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="font-mono-tech text-[#F4F7FC]">
                      {selectedTeam.assignedIncidentId}
                    </span>
                    <button
                      onClick={() => navigate(`/tracking/${selectedTeam.assignedIncidentId}`)}
                      className="text-[#00E5FF] hover:underline cursor-pointer"
                    >
                      View Incident →
                    </button>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9AA8BD] mb-2">
                  <Wrench className="h-3.5 w-3.5 text-[#7C5CFF]" /> Equipped Apparatus
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTeam.equipment.map((eq) => (
                    <span
                      key={eq}
                      className="rounded-md border border-slate-700 bg-[#080B14] px-2 py-1 text-[11px] text-[#F4F7FC]"
                    >
                      {eq}
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-800 pt-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9AA8BD] mb-2">
                  <Shield className="h-3.5 w-3.5 text-[#20D6A0]" /> Deployment History
                </div>
                {selectedTeam.deploymentHistory.length === 0 ? (
                  <p className="text-xs text-[#9AA8BD]">No prior completed deployments logged.</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {selectedTeam.deploymentHistory.map((h, i) => (
                      <div
                        key={`${h.incidentId}-${i}`}
                        className="rounded-lg border border-slate-800 bg-[#080B14]/60 p-2.5 text-[11px]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono-tech font-bold text-[#00E5FF]">
                            {h.incidentId}
                          </span>
                          {h.resolvedAt ? (
                            <span className="flex items-center gap-1 text-[#20D6A0]">
                              <CheckCircle2 className="h-3 w-3" /> Resolved
                            </span>
                          ) : (
                            <span className="text-[#FFB020]">Active</span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[#F4F7FC] truncate">{h.incidentTitle}</div>
                        <div className="mt-0.5 text-[10px] text-[#9AA8BD]">
                          Dispatched: {formatDateTime(h.dispatchedAt)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="card-surface rounded-xl p-6 text-center text-xs text-[#9AA8BD]">
              Select a team to inspect details.
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Team Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#101827] p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#F4F7FC]">
                {editingTeam ? `Edit Team ${editingTeam.id}` : 'Register New Response Team'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-[#9AA8BD]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#9AA8BD] mb-1">Team ID *</label>
                  <input
                    value={teamId}
                    disabled={Boolean(editingTeam)}
                    onChange={(e) => setTeamId(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 font-mono-tech text-[#F4F7FC] disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-[#9AA8BD] mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TeamCategory)}
                    className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[#9AA8BD] mb-1">Team Name *</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="e.g., Rapid Trauma Unit 18"
                  className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC]"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#9AA8BD] mb-1">Vehicle ID *</label>
                  <input
                    value={vehicleId}
                    onChange={(e) => setVehicleId(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 font-mono-tech text-[#F4F7FC]"
                  />
                </div>
                <div>
                  <label className="block text-[#9AA8BD] mb-1">Crew Count</label>
                  <input
                    type="number"
                    min={1}
                    value={memberCount}
                    onChange={(e) => setMemberCount(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC]"
                  />
                </div>
                <div>
                  <label className="block text-[#9AA8BD] mb-1">Staging (min)</label>
                  <input
                    type="number"
                    min={1}
                    value={estimatedResponseTimeMin}
                    onChange={(e) => setEstimatedResponseTimeMin(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#9AA8BD] mb-1">Zone</label>
                  <select
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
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
                  <label className="block text-[#9AA8BD] mb-1">Current Location *</label>
                  <input
                    value={currentLocation}
                    onChange={(e) => setCurrentLocation(e.target.value)}
                    required
                    placeholder="Station / Cross Street"
                    className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#9AA8BD] mb-1">Latitude</label>
                  <input
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 font-mono-tech text-[#F4F7FC]"
                  />
                </div>
                <div>
                  <label className="block text-[#9AA8BD] mb-1">Longitude</label>
                  <input
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 font-mono-tech text-[#F4F7FC]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[#9AA8BD] mb-1">
                  Equipment (comma-separated)
                </label>
                <input
                  value={equipmentInput}
                  onChange={(e) => setEquipmentInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-[#F4F7FC]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-[#9AA8BD]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#00E5FF] px-4 py-2 font-bold text-[#080B14] cursor-pointer"
                >
                  {editingTeam ? 'Save Changes' : 'Add Response Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmRemoveId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-[#FF3B5C]/40 bg-[#101827] p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-[#F4F7FC]">
              Confirm Unit Removal ({confirmRemoveId})
            </h3>
            <p className="text-xs text-[#9AA8BD]">
              This will decommission {confirmRemoveId} from the active Neon City dispatch roster.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmRemoveId(null)}
                className="rounded-lg border border-slate-700 px-3.5 py-1.5 text-xs text-[#9AA8BD]"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  removeTeam(confirmRemoveId);
                  setConfirmRemoveId(null);
                }}
                className="rounded-lg bg-[#FF3B5C] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                Remove Unit
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
