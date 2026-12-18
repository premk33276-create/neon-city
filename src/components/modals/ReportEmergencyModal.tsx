import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertTriangle, MapPin, CheckCircle2, Sparkles } from 'lucide-react';
import { useEmergency } from '../../context/EmergencyContext';
import { EmergencyCategory, SeverityLevel } from '../../types/emergency';
import { NEON_CITY_ZONES } from '../../data/seedData';
import { assessIncidentPriority } from '../../engine/priorityEngine';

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

const SEVERITIES: SeverityLevel[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

const ZONE_COORDS: Record<string, [number, number]> = {
  Downtown: [37.7875, -122.4065],
  'Industrial Zone': [37.7545, -122.393],
  'Central Highway': [37.7722, -122.4205],
  'Commercial District': [37.788, -122.4035],
  'Residential Zone': [37.7618, -122.435],
  'Neon Harbor': [37.7995, -122.405],
  'Tech Corridor': [37.7685, -122.3955],
  'Civic Plaza': [37.7788, -122.4168],
};

export const ReportEmergencyModal: React.FC = () => {
  const {
    isReportModalOpen,
    setReportModalOpen,
    registerIncident,
    dispatchTeamToIncident,
    settings,
  } = useEmergency();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EmergencyCategory>('Medical Emergency');
  const [severity, setSeverity] = useState<SeverityLevel>('HIGH');
  const [zone, setZone] = useState('Downtown');
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState('37.7875');
  const [longitude, setLongitude] = useState('-122.4065');
  const [reporterName, setReporterName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [peopleAffected, setPeopleAffected] = useState('4');
  const [description, setDescription] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedResult, setSubmittedResult] = useState<{
    incidentId: string;
    score: number;
    classification: string;
    recommendedTeamId?: string;
    recommendedTeamName?: string;
    etaMin?: number;
    reason?: string;
  } | null>(null);

  const handleZoneChange = (newZone: string) => {
    setZone(newZone);
    const coords = ZONE_COORDS[newZone];
    if (coords) {
      const jitterLat = (Math.random() - 0.5) * 0.004;
      const jitterLon = (Math.random() - 0.5) * 0.004;
      setLatitude((coords[0] + jitterLat).toFixed(4));
      setLongitude((coords[1] + jitterLon).toFixed(4));
    }
  };

  const resetForm = () => {
    setTitle('');
    setCategory('Medical Emergency');
    setSeverity('HIGH');
    setZone('Downtown');
    setLocation('');
    setLatitude('37.7875');
    setLongitude('-122.4065');
    setReporterName('');
    setContactNumber('');
    setPeopleAffected('4');
    setDescription('');
    setAdditionalNotes('');
    setErrors({});
    setSubmittedResult(null);
  };

  const handleClose = () => {
    resetForm();
    setReportModalOpen(false);
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (title.trim().length < 4) nextErrors.title = 'Enter a descriptive incident title (min 4 chars).';
    if (location.trim().length < 3) nextErrors.location = 'Street or landmark location is required.';
    if (description.trim().length < 8) nextErrors.description = 'Provide incident details (min 8 chars).';
    if (reporterName.trim().length < 2) nextErrors.reporterName = 'Reporter name is required.';
    if (contactNumber.trim().length < 5) nextErrors.contactNumber = 'Valid contact number required.';
    const latNum = Number(latitude);
    const lonNum = Number(longitude);
    if (Number.isNaN(latNum) || latNum < -90 || latNum > 90) nextErrors.latitude = 'Invalid latitude.';
    if (Number.isNaN(lonNum) || lonNum < -180 || lonNum > 180) nextErrors.longitude = 'Invalid longitude.';
    const pplNum = Number(peopleAffected);
    if (Number.isNaN(pplNum) || pplNum < 1) nextErrors.peopleAffected = 'Must be at least 1.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const { incident, recommendation } = registerIncident({
      title,
      category,
      description,
      severity,
      location,
      zone,
      latitude: Number(latitude),
      longitude: Number(longitude),
      reporterName,
      contactNumber,
      peopleAffected: Number(peopleAffected),
      additionalNotes,
    });

    const assessment = assessIncidentPriority(incident, settings.weights);
    setSubmittedResult({
      incidentId: incident.id,
      score: assessment.effectiveScore,
      classification: assessment.classification,
      recommendedTeamId: recommendation.recommended?.team.id,
      recommendedTeamName: recommendation.recommended?.team.name,
      etaMin: recommendation.recommended?.etaMinutes,
      reason: recommendation.recommended?.reason ?? recommendation.conflictWarning ?? undefined,
    });
  };

  return (
    <AnimatePresence>
      {isReportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#101827] shadow-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800 bg-[#101827]/95 backdrop-blur px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FF3B5C]/15 border border-[#FF3B5C]/40 text-[#FF3B5C]">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#F4F7FC]">
                    Register Emergency Incident
                  </h2>
                  <p className="text-xs text-[#9AA8BD]">
                    Automatic triage scoring & dispatch unit recommendation upon submission
                  </p>
                </div>
              </div>
              <button
                onClick={handleClose}
                className="rounded-lg p-1.5 text-[#9AA8BD] hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submittedResult ? (
              <div className="p-6 space-y-5">
                <div className="rounded-xl border border-[#20D6A0]/35 bg-[#20D6A0]/10 p-4 flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-[#20D6A0] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-bold text-[#F4F7FC]">
                      Incident {submittedResult.incidentId} Logged & Prioritized
                    </div>
                    <div className="mt-1 text-xs text-[#9AA8BD]">
                      Smart Priority Engine assigned{' '}
                      <span className="font-mono-tech font-bold text-[#00E5FF]">
                        {submittedResult.score}/100 ({submittedResult.classification})
                      </span>{' '}
                      and placed it into the active priority queue.
                    </div>
                  </div>
                </div>

                {submittedResult.recommendedTeamId ? (
                  <div className="rounded-xl border border-[#00E5FF]/30 bg-[#151E2F] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-[#00E5FF]">
                        <Sparkles className="h-4 w-4" /> Recommended Dispatch Unit
                      </span>
                      <span className="font-mono-tech text-xs text-[#20D6A0]">
                        ETA ~{submittedResult.etaMin} min
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#F4F7FC]">
                      {submittedResult.recommendedTeamId} — {submittedResult.recommendedTeamName}
                    </div>
                    <p className="text-xs text-[#9AA8BD]">{submittedResult.reason}</p>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        onClick={() => {
                          dispatchTeamToIncident(
                            submittedResult.incidentId,
                            submittedResult.recommendedTeamId!
                          );
                          handleClose();
                        }}
                        className="rounded-lg bg-[#00E5FF] px-4 py-2 text-xs font-bold text-[#080B14] hover:bg-[#33ECFF] cursor-pointer"
                      >
                        DISPATCH {submittedResult.recommendedTeamId} NOW
                      </button>
                      <button
                        onClick={handleClose}
                        className="rounded-lg border border-slate-700 bg-slate-800/60 px-4 py-2 text-xs font-medium text-[#F4F7FC] hover:bg-slate-800 cursor-pointer"
                      >
                        Keep in Queue & Close
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#FFB020]/35 bg-[#FFB020]/10 p-4 text-xs text-[#FFB020]">
                    {submittedResult.reason ||
                      'No units are currently available. Incident queued in AWAITING_DISPATCH.'}
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    onClick={resetForm}
                    className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs text-[#9AA8BD] hover:text-white cursor-pointer"
                  >
                    Report Another Incident
                  </button>
                  <button
                    onClick={handleClose}
                    className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700 cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#9AA8BD] mb-1">
                      Incident Title *
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Multi-Vehicle Collision at Nexus Overpass"
                      className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
                    />
                    {errors.title && <p className="mt-1 text-[11px] text-[#FF3B5C]">{errors.title}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#9AA8BD] mb-1">
                      Emergency Category *
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as EmergencyCategory)}
                      className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#9AA8BD] mb-1">
                      Severity Level *
                    </label>
                    <select
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                      className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
                    >
                      {SEVERITIES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#9AA8BD] mb-1">
                      District / Zone *
                    </label>
                    <select
                      value={zone}
                      onChange={(e) => handleZoneChange(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
                    >
                      {NEON_CITY_ZONES.map((z) => (
                        <option key={z} value={z}>
                          {z}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#9AA8BD] mb-1">
                      People Affected *
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={peopleAffected}
                      onChange={(e) => setPeopleAffected(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
                    />
                    {errors.peopleAffected && (
                      <p className="mt-1 text-[11px] text-[#FF3B5C]">{errors.peopleAffected}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#9AA8BD] mb-1">
                      Exact Location / Address *
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#9AA8BD]" />
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g., 420 Horizon Blvd, Sector 4"
                        className="w-full rounded-lg border border-slate-700 bg-[#080B14] pl-8 pr-3 py-2 text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
                      />
                    </div>
                    {errors.location && (
                      <p className="mt-1 text-[11px] text-[#FF3B5C]">{errors.location}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#9AA8BD] mb-1">
                      Latitude (Simulated Telemetry)
                    </label>
                    <input
                      type="text"
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 font-mono-tech text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
                    />
                    {errors.latitude && (
                      <p className="mt-1 text-[11px] text-[#FF3B5C]">{errors.latitude}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#9AA8BD] mb-1">
                      Longitude (Simulated Telemetry)
                    </label>
                    <input
                      type="text"
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 font-mono-tech text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
                    />
                    {errors.longitude && (
                      <p className="mt-1 text-[11px] text-[#FF3B5C]">{errors.longitude}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#9AA8BD] mb-1">
                      Reporter Name *
                    </label>
                    <input
                      type="text"
                      value={reporterName}
                      onChange={(e) => setReporterName(e.target.value)}
                      placeholder="Caller or sensor source"
                      className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
                    />
                    {errors.reporterName && (
                      <p className="mt-1 text-[11px] text-[#FF3B5C]">{errors.reporterName}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#9AA8BD] mb-1">
                      Contact Number *
                    </label>
                    <input
                      type="text"
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="+1-555-0199"
                      className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
                    />
                    {errors.contactNumber && (
                      <p className="mt-1 text-[11px] text-[#FF3B5C]">{errors.contactNumber}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#9AA8BD] mb-1">
                      Situation Description *
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe hazards, casualties, structural risks, or access constraints..."
                      className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
                    />
                    {errors.description && (
                      <p className="mt-1 text-[11px] text-[#FF3B5C]">{errors.description}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#9AA8BD] mb-1">
                      Additional Tactical Notes
                    </label>
                    <input
                      type="text"
                      value={additionalNotes}
                      onChange={(e) => setAdditionalNotes(e.target.value)}
                      placeholder="Gate codes, wind direction, staging instructions..."
                      className="w-full rounded-lg border border-slate-700 bg-[#080B14] px-3 py-2 text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-[#9AA8BD] hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#00E5FF] px-5 py-2 text-xs font-bold text-[#080B14] shadow-[0_0_20px_rgba(0,229,255,0.25)] hover:bg-[#33ECFF] cursor-pointer"
                  >
                    SUBMIT & CALCULATE PRIORITY
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
