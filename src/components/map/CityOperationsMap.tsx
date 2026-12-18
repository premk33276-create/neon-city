import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Layers,
  ZoomIn,
  ZoomOut,
  Compass,
  Search,
  Navigation,
  AlertTriangle,
  Truck,
  X,
  ArrowRight,
  Radio,
} from 'lucide-react';
import { useEmergency } from '../../context/EmergencyContext';
import { ResponseTeam, SeverityLevel, TeamCategory } from '../../types/emergency';
import {
  getIncidentStatusClass,
  getSeverityBadgeClass,
  getSeverityHex,
  getTeamCategoryColor,
  getTeamStatusClass,
} from '../../utils/formatters';
import { assessIncidentPriority } from '../../engine/priorityEngine';
import { NEON_CITY_CENTER } from '../../data/seedData';
import { useNavigate } from 'react-router-dom';

interface CityOperationsMapProps {
  compact?: boolean;
  initialSelectedIncidentId?: string | null;
  heightClass?: string;
}

const BOUNDS = {
  minLat: 37.746,
  maxLat: 37.810,
  minLon: -122.450,
  maxLon: -122.382,
};

function projectToPercent(lat: number, lon: number): { x: number; y: number } {
  const x = ((lon - BOUNDS.minLon) / (BOUNDS.maxLon - BOUNDS.minLon)) * 100;
  const y = (1 - (lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 100;
  return {
    x: Math.min(95, Math.max(5, x)),
    y: Math.min(94, Math.max(6, y)),
  };
}

const DISTRICT_LABELS = [
  { name: 'NEON HARBOR', lat: 37.801, lon: -122.406 },
  { name: 'COMMERCIAL DISTRICT', lat: 37.791, lon: -122.404 },
  { name: 'DOWNTOWN CORE', lat: 37.786, lon: -122.411 },
  { name: 'CIVIC PLAZA', lat: 37.778, lon: -122.417 },
  { name: 'CENTRAL HIGHWAY', lat: 37.771, lon: -122.423 },
  { name: 'TECH CORRIDOR', lat: 37.768, lon: -122.395 },
  { name: 'RESIDENTIAL ZONE', lat: 37.761, lon: -122.435 },
  { name: 'INDUSTRIAL ZONE', lat: 37.753, lon: -122.393 },
];

export const CityOperationsMap: React.FC<CityOperationsMapProps> = ({
  compact = false,
  initialSelectedIncidentId = null,
  heightClass = 'h-[430px]',
}) => {
  const {
    incidents,
    teams,
    settings,
    isOnline,
    getRecommendationForIncident,
    dispatchTeamToIncident,
  } = useEmergency();
  const navigate = useNavigate();

  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(
    initialSelectedIncidentId
  );
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState<SeverityLevel | 'ALL'>('ALL');
  const [teamFilter, setTeamFilter] = useState<TeamCategory | 'ALL'>('ALL');
  const [showResolved, setShowResolved] = useState(false);
  const [useFallbackGrid, setUseFallbackGrid] = useState<boolean>(
    settings.preferOfflineMapFallback || !isOnline
  );
  const [tileErrorCount, setTileErrorCount] = useState(0);
  const [gridZoom, setGridZoom] = useState(1);

  const leafletContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (initialSelectedIncidentId) {
      setSelectedIncidentId(initialSelectedIncidentId);
    }
  }, [initialSelectedIncidentId]);

  useEffect(() => {
    if (settings.preferOfflineMapFallback || !isOnline || tileErrorCount >= 4) {
      setUseFallbackGrid(true);
    }
  }, [settings.preferOfflineMapFallback, isOnline, tileErrorCount]);

  const filteredIncidents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return incidents.filter((inc) => {
      if (!showResolved && (inc.status === 'RESOLVED' || inc.status === 'CLOSED')) return false;
      if (severityFilter !== 'ALL' && inc.severity !== severityFilter) return false;
      if (
        q &&
        !inc.id.toLowerCase().includes(q) &&
        !inc.title.toLowerCase().includes(q) &&
        !inc.zone.toLowerCase().includes(q) &&
        !inc.location.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [incidents, showResolved, severityFilter, searchTerm]);

  const filteredTeams = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return teams.filter((t) => {
      if (teamFilter !== 'ALL' && t.category !== teamFilter) return false;
      if (
        q &&
        !t.id.toLowerCase().includes(q) &&
        !t.name.toLowerCase().includes(q) &&
        !t.zone.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [teams, teamFilter, searchTerm]);

  const selectedIncident = useMemo(
    () => incidents.find((i) => i.id === selectedIncidentId) ?? null,
    [incidents, selectedIncidentId]
  );

  const selectedTeam = useMemo(
    () => teams.find((t) => t.id === selectedTeamId) ?? null,
    [teams, selectedTeamId]
  );

  const activeRecommendation = useMemo(() => {
    if (!selectedIncident || selectedIncident.assignedTeamId) return null;
    return getRecommendationForIncident(selectedIncident.id);
  }, [selectedIncident, getRecommendationForIncident]);

  const routeTargetTeam: ResponseTeam | null = useMemo(() => {
    if (!selectedIncident) return null;
    if (selectedIncident.assignedTeamId) {
      return teams.find((t) => t.id === selectedIncident.assignedTeamId) ?? null;
    }
    return activeRecommendation?.recommended?.team ?? null;
  }, [selectedIncident, teams, activeRecommendation]);

  // Initialize Leaflet Map when not in fallback mode
  useEffect(() => {
    if (useFallbackGrid || !leafletContainerRef.current) return;
    if (leafletMapRef.current) return;

    const map = L.map(leafletContainerRef.current, {
      center: NEON_CITY_CENTER,
      zoom: 13,
      zoomControl: false,
    });

    const tileLayer = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        maxZoom: 18,
      }
    );

    tileLayer.on('tileerror', () => {
      setTileErrorCount((c) => c + 1);
    });

    tileLayer.addTo(map);
    const layerGroup = L.layerGroup().addTo(map);

    leafletMapRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      leafletMapRef.current = null;
      markersLayerRef.current = null;
    };
  }, [useFallbackGrid]);

  // Sync markers & route line to Leaflet
  useEffect(() => {
    if (useFallbackGrid || !leafletMapRef.current || !markersLayerRef.current) return;
    const layer = markersLayerRef.current;
    layer.clearLayers();

    // Route polyline
    if (selectedIncident && routeTargetTeam) {
      L.polyline(
        [
          [routeTargetTeam.latitude, routeTargetTeam.longitude],
          [selectedIncident.latitude, selectedIncident.longitude],
        ],
        {
          color: '#00E5FF',
          weight: 3,
          dashArray: '8 6',
          opacity: 0.9,
        }
      ).addTo(layer);
    }

    // Incident markers
    filteredIncidents.forEach((inc) => {
      const isDone = inc.status === 'RESOLVED' || inc.status === 'CLOSED';
      const color = isDone ? '#64748B' : getSeverityHex(inc.severity);
      const isSelected = inc.id === selectedIncidentId;

      const icon = L.divIcon({
        className: 'custom-inc-marker',
        html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:24px;height:24px;">
          ${
            !isDone && inc.severity === 'CRITICAL'
              ? `<span style="position:absolute;inset:0;border-radius:9999px;background:${color};opacity:0.35;" class="animate-pulse-ring"></span>`
              : ''
          }
          <span style="width:${isSelected ? 16 : 12}px;height:${
          isSelected ? 16 : 12
        }px;border-radius:9999px;background:${color};border:2px solid #080B14;box-shadow:0 0 12px ${color};"></span>
        </div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const marker = L.marker([inc.latitude, inc.longitude], { icon });
      marker.on('click', () => {
        setSelectedTeamId(null);
        setSelectedIncidentId(inc.id);
      });
      marker.bindTooltip(`${inc.id}: ${inc.title} (${inc.severity})`, {
        direction: 'top',
        offset: [0, -10],
      });
      marker.addTo(layer);
    });

    // Team markers
    filteredTeams.forEach((team) => {
      const color = getTeamCategoryColor(team.category);
      const isAvailable = team.status === 'AVAILABLE';
      const icon = L.divIcon({
        className: 'custom-team-marker',
        html: `<div style="display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:6px;background:#101827;border:2px solid ${
          isAvailable ? '#20D6A0' : color
        };color:${color};font-size:9px;font-weight:700;font-family:JetBrains Mono,monospace;box-shadow:0 0 10px rgba(0,0,0,0.6);">
          ${team.id.slice(0, 1)}
        </div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });

      const marker = L.marker([team.latitude, team.longitude], { icon });
      marker.on('click', () => {
        setSelectedIncidentId(null);
        setSelectedTeamId(team.id);
      });
      marker.bindTooltip(`${team.id} · ${team.category} (${team.status})`, {
        direction: 'top',
        offset: [0, -10],
      });
      marker.addTo(layer);
    });
  }, [
    useFallbackGrid,
    filteredIncidents,
    filteredTeams,
    selectedIncident,
    selectedIncidentId,
    routeTargetTeam,
  ]);

  const handleZoomIn = () => {
    if (useFallbackGrid) {
      setGridZoom((z) => Math.min(2, Math.round((z + 0.2) * 10) / 10));
    } else {
      leafletMapRef.current?.zoomIn();
    }
  };

  const handleZoomOut = () => {
    if (useFallbackGrid) {
      setGridZoom((z) => Math.max(1, Math.round((z - 0.2) * 10) / 10));
    } else {
      leafletMapRef.current?.zoomOut();
    }
  };

  const handleRecenter = () => {
    if (useFallbackGrid) {
      setGridZoom(1);
    } else {
      leafletMapRef.current?.setView(NEON_CITY_CENTER, 13);
    }
  };

  const selectedAssessment = selectedIncident
    ? assessIncidentPriority(selectedIncident, settings.weights)
    : null;

  return (
    <div className="flex flex-col rounded-xl border border-slate-800 bg-[#101827] overflow-hidden">
      {/* Map Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#151E2F]/70 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-[#9AA8BD]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search zone, ID, unit..."
              className="w-40 sm:w-48 rounded-lg border border-slate-700 bg-[#080B14] pl-8 pr-2.5 py-1.5 text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
            />
          </div>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as SeverityLevel | 'ALL')}
            className="rounded-lg border border-slate-700 bg-[#080B14] px-2.5 py-1.5 text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>

          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value as TeamCategory | 'ALL')}
            className="rounded-lg border border-slate-700 bg-[#080B14] px-2.5 py-1.5 text-xs text-[#F4F7FC] focus:border-[#00E5FF] focus:outline-none"
          >
            <option value="ALL">All Units</option>
            <option value="Ambulance">Ambulance</option>
            <option value="Fire and Rescue">Fire & Rescue</option>
            <option value="Police">Police</option>
            <option value="Disaster Response">Disaster Response</option>
          </select>

          {!compact && (
            <label className="flex items-center gap-1.5 text-xs text-[#9AA8BD] cursor-pointer">
              <input
                type="checkbox"
                checked={showResolved}
                onChange={(e) => setShowResolved(e.target.checked)}
                className="accent-[#00E5FF]"
              />
              <span>Show Resolved</span>
            </label>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setTileErrorCount(0);
              setUseFallbackGrid((v) => !v);
            }}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#080B14] px-2.5 py-1.5 text-[11px] font-medium text-[#00E5FF] hover:border-[#00E5FF]/50 cursor-pointer"
            title="Switch between OpenStreetMap Leaflet and Tactical Grid"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>{useFallbackGrid ? 'Tactical Grid' : 'OSM Live Map'}</span>
          </button>
        </div>
      </div>

      {/* Map Viewport + Side Inspector */}
      <div className={`relative w-full ${heightClass} overflow-hidden bg-[#080B14]`}>
        {useFallbackGrid ? (
          /* Tactical Neon City Fallback Vector Grid Map */
          <div className="relative h-full w-full overflow-hidden ops-grid-bg">
            <div
              className="relative h-full w-full transition-transform duration-300 ease-out"
              style={{ transform: `scale(${gridZoom})`, transformOrigin: 'center center' }}
            >
              {/* Synthetic Neon City Arteries & Coastline SVG */}
              <svg
                className="absolute inset-0 h-full w-full pointer-events-none"
                viewBox="0 0 1000 600"
                preserveAspectRatio="none"
              >
                {/* Neon Harbor Coastline */}
                <path
                  d="M0,115 Q260,80 510,92 T1000,72 L1000,0 L0,0 Z"
                  fill="rgba(0, 229, 255, 0.06)"
                  stroke="rgba(0, 229, 255, 0.25)"
                  strokeWidth="1.5"
                />
                {/* Major Arterial Highways */}
                <line x1="80" y1="300" x2="940" y2="270" stroke="rgba(124,92,255,0.22)" strokeWidth="4" />
                <line x1="420" y1="40" x2="460" y2="560" stroke="rgba(0,229,255,0.18)" strokeWidth="3.5" />
                <line x1="160" y1="120" x2="820" y2="500" stroke="rgba(154,168,189,0.14)" strokeWidth="2" />
                <circle cx="520" cy="285" r="145" fill="none" stroke="rgba(0,229,255,0.1)" strokeDasharray="6 6" />

                {/* Active Route Line */}
                {selectedIncident && routeTargetTeam && (() => {
                  const incPt = projectToPercent(selectedIncident.latitude, selectedIncident.longitude);
                  const teamPt = projectToPercent(routeTargetTeam.latitude, routeTargetTeam.longitude);
                  return (
                    <g>
                      <line
                        x1={teamPt.x * 10}
                        y1={teamPt.y * 6}
                        x2={incPt.x * 10}
                        y2={incPt.y * 6}
                        stroke="#00E5FF"
                        strokeWidth="2.5"
                        strokeDasharray="8 6"
                      />
                      <circle cx={teamPt.x * 10} cy={teamPt.y * 6} r="6" fill="#20D6A0" />
                    </g>
                  );
                })()}
              </svg>

              {/* District Labels */}
              {DISTRICT_LABELS.map((d) => {
                const pos = projectToPercent(d.lat, d.lon);
                return (
                  <div
                    key={d.name}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none font-mono-tech text-[9px] tracking-[0.2em] text-slate-500/70"
                  >
                    {d.name}
                  </div>
                );
              })}

              {/* Incident Markers */}
              {filteredIncidents.map((inc) => {
                const pos = projectToPercent(inc.latitude, inc.longitude);
                const isDone = inc.status === 'RESOLVED' || inc.status === 'CLOSED';
                const color = isDone ? '#64748B' : getSeverityHex(inc.severity);
                const isSelected = inc.id === selectedIncidentId;

                return (
                  <button
                    key={inc.id}
                    onClick={() => {
                      setSelectedTeamId(null);
                      setSelectedIncidentId(inc.id);
                    }}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    className="group absolute -translate-x-1/2 -translate-y-1/2 z-10 cursor-pointer"
                    title={`${inc.id} — ${inc.title} (${inc.severity})`}
                  >
                    <span className="relative flex h-6 w-6 items-center justify-center">
                      {!isDone && inc.severity === 'CRITICAL' && (
                        <span
                          style={{ backgroundColor: color }}
                          className="absolute inset-0 rounded-full opacity-40 animate-pulse-ring"
                        />
                      )}
                      <span
                        style={{
                          backgroundColor: color,
                          boxShadow: `0 0 14px ${color}`,
                        }}
                        className={`rounded-full border-2 border-[#080B14] transition-transform ${
                          isSelected ? 'h-4 w-4 scale-125 ring-2 ring-white' : 'h-3 w-3 group-hover:scale-125'
                        }`}
                      />
                    </span>
                    <span className="pointer-events-none absolute left-1/2 -top-6 -translate-x-1/2 whitespace-nowrap rounded bg-[#080B14]/95 border border-slate-700 px-1.5 py-0.5 font-mono-tech text-[9px] text-[#F4F7FC] opacity-0 group-hover:opacity-100 transition">
                      {inc.id} · {inc.severity}
                    </span>
                  </button>
                );
              })}

              {/* Team Markers */}
              {filteredTeams.map((team) => {
                const pos = projectToPercent(team.latitude, team.longitude);
                const color = getTeamCategoryColor(team.category);
                const isSelected = team.id === selectedTeamId;
                const isAvailable = team.status === 'AVAILABLE';

                return (
                  <button
                    key={team.id}
                    onClick={() => {
                      setSelectedIncidentId(null);
                      setSelectedTeamId(team.id);
                    }}
                    style={{
                      left: `${pos.x}%`,
                      top: `${pos.y}%`,
                      borderColor: isAvailable ? '#20D6A0' : color,
                      color,
                    }}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 z-10 flex h-6 w-6 items-center justify-center rounded-md border-2 bg-[#101827] font-mono-tech text-[9px] font-bold shadow-lg transition-transform cursor-pointer ${
                      isSelected ? 'scale-125 ring-2 ring-[#00E5FF]' : 'hover:scale-110'
                    }`}
                    title={`${team.id} — ${team.name} (${team.status})`}
                  >
                    {team.id.slice(0, 1)}
                    <span className="pointer-events-none absolute left-1/2 top-7 -translate-x-1/2 whitespace-nowrap rounded bg-[#080B14]/95 border border-slate-700 px-1.5 py-0.5 font-mono-tech text-[9px] text-[#F4F7FC] opacity-0 group-hover:opacity-100 transition">
                      {team.id} · {team.status}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div ref={leafletContainerRef} className="h-full w-full" />
        )}

        {/* Zoom Controls */}
        <div className="absolute right-3 top-3 z-[400] flex flex-col gap-1">
          <button
            onClick={handleZoomIn}
            className="rounded-lg border border-slate-700 bg-[#151E2F]/90 p-1.5 text-[#F4F7FC] hover:border-[#00E5FF] cursor-pointer"
            title="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            onClick={handleZoomOut}
            className="rounded-lg border border-slate-700 bg-[#151E2F]/90 p-1.5 text-[#F4F7FC] hover:border-[#00E5FF] cursor-pointer"
            title="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            onClick={handleRecenter}
            className="rounded-lg border border-slate-700 bg-[#151E2F]/90 p-1.5 text-[#F4F7FC] hover:border-[#00E5FF] cursor-pointer"
            title="Recenter Neon City"
          >
            <Compass className="h-4 w-4" />
          </button>
        </div>

        {/* Map Legend & Telemetry Disclaimer */}
        <div className="absolute left-3 bottom-3 z-[400] max-w-xs rounded-xl border border-slate-800 bg-[#080B14]/90 backdrop-blur px-3 py-2 text-[10px] text-[#9AA8BD]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#FF3B5C]" /> Critical
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#FFB020]" /> High
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#00E5FF]" /> Medium
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#20D6A0]" /> Low
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded border border-[#20D6A0] bg-[#101827]" />{' '}
              Unit
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1 text-[9px] text-slate-400">
            <Radio className="h-2.5 w-2.5 text-[#00E5FF]" />
            <span>Simulated telemetry coordinates · Route vectors approximate</span>
          </div>
        </div>

        {/* Selected Incident / Team Floating Inspector Panel */}
        {(selectedIncident || selectedTeam) && (
          <div className="absolute left-3 top-3 z-[401] w-72 sm:w-80 rounded-xl border border-[#00E5FF]/35 bg-[#101827]/95 backdrop-blur-md p-3.5 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              {selectedIncident && selectedAssessment ? (
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 text-[#FF3B5C]" />
                    <span className="font-mono-tech text-xs font-bold text-[#00E5FF]">
                      {selectedIncident.id}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono-tech text-[10px] font-bold ${getSeverityBadgeClass(
                        selectedAssessment.classification
                      )}`}
                    >
                      {selectedAssessment.effectiveScore}/100
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-[#F4F7FC] leading-snug">
                    {selectedIncident.title}
                  </div>
                  <div className="text-[11px] text-[#9AA8BD]">
                    {selectedIncident.location} · {selectedIncident.peopleAffected} affected
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono-tech text-[10px] ${getIncidentStatusClass(
                        selectedIncident.status
                      )}`}
                    >
                      {selectedIncident.status}
                    </span>
                    {selectedIncident.assignedTeamId && (
                      <span className="font-mono-tech text-[10px] text-[#20D6A0]">
                        Unit: {selectedIncident.assignedTeamId}
                      </span>
                    )}
                  </div>

                  {activeRecommendation?.recommended && (
                    <div className="mt-2 rounded-lg border border-[#00E5FF]/25 bg-[#080B14]/70 p-2.5 text-[11px]">
                      <div className="flex items-center justify-between text-[#00E5FF] font-semibold">
                        <span className="flex items-center gap-1">
                          <Navigation className="h-3 w-3" /> Route to {activeRecommendation.recommended.team.id}
                        </span>
                        <span className="font-mono-tech">
                          {activeRecommendation.recommended.distanceKm} km · ~
                          {activeRecommendation.recommended.etaMinutes}m
                        </span>
                      </div>
                      <button
                        onClick={() =>
                          dispatchTeamToIncident(
                            selectedIncident.id,
                            activeRecommendation.recommended!.team.id
                          )
                        }
                        className="mt-2 w-full rounded bg-[#00E5FF] py-1.5 text-[11px] font-bold text-[#080B14] hover:bg-[#33ECFF] cursor-pointer"
                      >
                        DISPATCH {activeRecommendation.recommended.team.id}
                      </button>
                    </div>
                  )}

                  <button
                    onClick={() => navigate(`/tracking/${selectedIncident.id}`)}
                    className="mt-1 flex items-center gap-1 text-[11px] text-[#00E5FF] hover:underline cursor-pointer"
                  >
                    Open Full Tracking Detail <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              ) : selectedTeam ? (
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <Truck className="h-3.5 w-3.5 text-[#00E5FF]" />
                    <span className="font-mono-tech text-xs font-bold text-[#00E5FF]">
                      {selectedTeam.id}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono-tech text-[10px] ${getTeamStatusClass(
                        selectedTeam.status
                      )}`}
                    >
                      {selectedTeam.status}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-[#F4F7FC]">{selectedTeam.name}</div>
                  <div className="text-[11px] text-[#9AA8BD]">
                    {selectedTeam.category} · {selectedTeam.memberCount} personnel ·{' '}
                    {selectedTeam.vehicleId}
                  </div>
                  <div className="text-[11px] text-[#9AA8BD]">{selectedTeam.currentLocation}</div>
                  {selectedTeam.assignedIncidentId && (
                    <button
                      onClick={() => navigate(`/tracking/${selectedTeam.assignedIncidentId}`)}
                      className="text-[11px] text-[#00E5FF] hover:underline cursor-pointer"
                    >
                      Assigned to {selectedTeam.assignedIncidentId} →
                    </button>
                  )}
                </div>
              ) : null}

              <button
                onClick={() => {
                  setSelectedIncidentId(null);
                  setSelectedTeamId(null);
                }}
                className="rounded p-1 text-[#9AA8BD] hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
