import React, { useState, useEffect, useMemo } from 'react';
import { CivicIssue } from '../types';
import { MapPin, Navigation, Info, Plus, Compass, Layers, Filter } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

interface MapWidgetProps {
  issues: CivicIssue[];
  selectedIssueId: string | null;
  onSelectIssue: (issue: CivicIssue) => void;
  onSetLocation?: (lat: number, lng: number) => void;
  isReportingMode?: boolean;
  reportedLat?: number;
  reportedLng?: number;
}

// Map Boundaries for San Francisco / Civicville Area
const MIN_LAT = 37.75;
const MAX_LAT = 37.79;
const MIN_LNG = -122.44;
const MAX_LNG = -122.40;

const latSpan = MAX_LAT - MIN_LAT;
const lngSpan = MAX_LNG - MIN_LNG;

// Percentage Coordinates Helper for the Simulated Vector Map
const getPercentageCoords = (lat: number, lng: number) => {
  const yPct = 100 - ((lat - MIN_LAT) / latSpan) * 100;
  const xPct = ((lng - MIN_LNG) / lngSpan) * 100;
  return {
    x: Math.max(2, Math.min(98, xPct)),
    y: Math.max(2, Math.min(98, yPct)),
  };
};

// Helper for Severity Color Coordination
const getSeverityColor = (severity: string) => {
  switch (severity) {
    case 'Critical': return '#ef4444'; // Red
    case 'High': return '#f59e0b'; // Amber
    case 'Medium': return '#eab308'; // Yellow
    default: return '#10b981'; // Emerald/Green
  }
};

// Find the highest severity among grouped issues in a cluster
const getHighestSeverity = (issues: CivicIssue[]): string => {
  const severityOrder = { 'Critical': 4, 'High': 3, 'Medium': 2, 'Low': 1 };
  let highest = 'Low';
  let maxVal = 0;
  for (const issue of issues) {
    const val = severityOrder[issue.severity] || 1;
    if (val > maxVal) {
      maxVal = val;
      highest = issue.severity;
    }
  }
  return highest;
};

// Helper to calculate custom distance-based clusters client-side
function getClusters(issues: CivicIssue[], zoom: number): Array<{
  id: string;
  isCluster: boolean;
  latitude: number;
  longitude: number;
  issues: CivicIssue[];
}> {
  if (zoom >= 16) {
    return issues.map(issue => ({
      id: `issue-${issue.id}`,
      isCluster: false,
      latitude: issue.latitude,
      longitude: issue.longitude,
      issues: [issue]
    }));
  }

  // Base clustering distance at zoom 13, scales exponentially as we zoom out
  const baseRadius = 0.005;
  const radius = baseRadius * Math.pow(2, 13 - zoom);

  const clusters: Array<{
    id: string;
    isCluster: boolean;
    latitude: number;
    longitude: number;
    issues: CivicIssue[];
  }> = [];

  const processed = new Set<string>();

  for (const issue of issues) {
    if (processed.has(issue.id)) continue;

    const clusterIssues = issues.filter(other => {
      if (processed.has(other.id)) return false;
      const latDiff = other.latitude - issue.latitude;
      const lngDiff = other.longitude - issue.longitude;
      const dist = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff);
      return dist <= radius;
    });

    if (clusterIssues.length > 1) {
      let totalLat = 0;
      let totalLng = 0;
      for (const ci of clusterIssues) {
        totalLat += ci.latitude;
        totalLng += ci.longitude;
        processed.add(ci.id);
      }
      clusters.push({
        id: `cluster-${issue.id}`,
        isCluster: true,
        latitude: totalLat / clusterIssues.length,
        longitude: totalLng / clusterIssues.length,
        issues: clusterIssues
      });
    } else {
      processed.add(issue.id);
      clusters.push({
        id: `issue-${issue.id}`,
        isCluster: false,
        latitude: issue.latitude,
        longitude: issue.longitude,
        issues: [issue]
      });
    }
  }

  return clusters;
}

// Leaflet center control helper (updates view when props center change)
function MapCenterController({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap();
  useEffect(() => {
    if (map && center) {
      map.setView([center.lat, center.lng], map.getZoom());
    }
  }, [map, center]);
  return null;
}

// Leaflet event handler component for map zoom and clicks
function LeafletMapEvents({
  onMapClick,
  isReportingMode,
  onZoomChange,
}: {
  onMapClick: (lat: number, lng: number) => void;
  isReportingMode: boolean;
  onZoomChange: (zoom: number) => void;
}) {
  const map = useMapEvents({
    zoomend() {
      onZoomChange(map.getZoom());
    },
    click(e) {
      if (isReportingMode) {
        onMapClick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

export default function MapWidget({
  issues,
  selectedIssueId,
  onSelectIssue,
  onSetLocation,
  isReportingMode = false,
  reportedLat,
  reportedLng,
}: MapWidgetProps) {
  // Navigation Defaults (Civicville / San Francisco central area)
  const defaultCenter = { lat: 37.7749, lng: -122.4194 };
  const [mapCenter, setMapCenter] = useState(defaultCenter);
  const [activeTab, setActiveTab] = useState<'real' | 'simulated'>('real');
  const [zoom, setZoom] = useState(13);
  const [isMapActive, setIsMapActive] = useState(true);

  // Local state for Category, Severity, and Status filtering
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Automatically fetch browser geolocation to center map on initial load *only* if actively reporting
  useEffect(() => {
    if (isReportingMode && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const userLocation = { lat: latitude, lng: longitude };
          setMapCenter(userLocation);
          if (onSetLocation && !reportedLat && !reportedLng) {
            onSetLocation(latitude, longitude);
          }
        },
        (error) => {
          console.log("Browser Geolocation was denied or failed. Defaulting to Central Civicville.");
        }
      );
    }
  }, [isReportingMode]);

  // Center map on selected issue when it changes
  const selectedIssue = issues.find(i => i.id === selectedIssueId);
  useEffect(() => {
    if (selectedIssue) {
      setMapCenter({ lat: selectedIssue.latitude, lng: selectedIssue.longitude });
    }
  }, [selectedIssueId, selectedIssue]);

  // Manually center to current browser location
  const handleGeolocate = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const userLocation = { lat: latitude, lng: longitude };
          setMapCenter(userLocation);
          if (isReportingMode && onSetLocation) {
            onSetLocation(latitude, longitude);
          }
        },
        (error) => {
          alert("Could not access your location. Please check your browser permissions.");
        }
      );
    } else {
      alert("Geolocation is not supported by your browser.");
    }
  };

  // Click handler for the simulated grid SVG
  const handleSimulatedMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!isReportingMode || !onSetLocation) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const xPct = clickX / rect.width;
    const yPct = 1 - clickY / rect.height;

    const clickLng = MIN_LNG + xPct * lngSpan;
    const clickLat = MIN_LAT + yPct * latSpan;

    onSetLocation(clickLat, clickLng);
  };

  // Filter issues according to selected options
  const displayIssues = useMemo(() => {
    return issues.filter(issue => {
      const matchCategory = categoryFilter === 'all' || issue.category === categoryFilter;
      const matchSeverity = severityFilter === 'all' || issue.severity === severityFilter;
      const matchStatus = statusFilter === 'all' || issue.status === statusFilter;
      return matchCategory && matchSeverity && matchStatus;
    });
  }, [issues, categoryFilter, severityFilter, statusFilter]);

  // Compute map clusters dynamically based on current Leaflet zoom state
  const mapClusters = useMemo(() => {
    return getClusters(displayIssues, zoom);
  }, [displayIssues, zoom]);

  // Leaflet Custom Marker Icon Generator
  const createCustomMarkerIcon = (severity: string, status: string, isSelected: boolean) => {
    const color = getSeverityColor(severity);
    const statusColor = 
      status === 'Resolved' ? '#10b981' :
      status === 'In Progress' ? '#3b82f6' :
      status === 'Dispatched' ? '#6366f1' : '#f97316';

    const html = `
      <div class="relative flex items-center justify-center w-7 h-7 rounded-full border border-slate-200 bg-white p-1 shadow-md transition-all duration-300 ${
        isSelected ? 'scale-125 ring-2 ring-indigo-500 ring-offset-2 ring-offset-white shadow-lg' : 'hover:scale-110'
      }">
        <span class="absolute -inset-1.5 rounded-full opacity-40 animate-ping" style="background-color: ${color}"></span>
        <svg class="w-4.5 h-4.5" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path>
          <circle cx="12" cy="10" r="3"></circle>
        </svg>
        <span class="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-white" style="background-color: ${statusColor}"></span>
      </div>
    `;

    return L.divIcon({
      html,
      className: 'custom-div-icon',
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14],
    });
  };

  // Leaflet Custom Cluster Icon Generator
  const createClusterIcon = (count: number, highestSeverity: string) => {
    const color = getSeverityColor(highestSeverity);
    
    const html = `
      <div class="relative flex items-center justify-center w-8 h-8 rounded-full border-2 border-white bg-white shadow-lg text-xs font-bold text-slate-800 transition-all hover:scale-110">
        <span class="absolute -inset-2 rounded-full opacity-30 animate-pulse" style="background-color: ${color}"></span>
        <span class="z-10">${count}</span>
        <span class="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-white" style="background-color: ${color}"></span>
      </div>
    `;

    return L.divIcon({
      html,
      className: 'custom-cluster-icon',
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      popupAnchor: [0, -16],
    });
  };

  return (
    <div className="w-full space-y-3">
      {/* Tab Switcher & Status Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-100 p-1.5 border border-slate-200 rounded-xl">
        <div className="flex gap-1.5">
          <button
            onClick={() => setActiveTab('simulated')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'simulated'
                ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/50'
                : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-indigo-500" />
            Simulated Grid
          </button>
          
          <button
            onClick={() => setActiveTab('real')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer relative ${
              activeTab === 'real'
                ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/50'
                : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-indigo-500" />
            Live Leaflet Map
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          </button>
        </div>

        <div className="text-[10px] font-mono text-slate-500 pr-2">
          {activeTab === 'real' ? (
            <span className="text-emerald-600 flex items-center gap-1 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Active OpenStreetMap Feed
            </span>
          ) : (
            <span className="text-indigo-600 font-semibold">Offline Simulated Vector Layer</span>
          )}
        </div>
      </div>

      {/* Local Category, Severity, and Status Filters */}
      <div className="flex flex-wrap items-center gap-2 bg-slate-100/60 p-2 border border-slate-200 rounded-xl">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 font-mono uppercase pl-1.5">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <span>Filters:</span>
        </div>
        
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
        >
          <option value="all">All Categories</option>
          <option value="Infrastructure">Infrastructure</option>
          <option value="Roads & Pavement">Roads & Pavement</option>
          <option value="Water & Sanitation">Water & Sanitation</option>
          <option value="Power & Light">Power & Light</option>
          <option value="Environment">Environment</option>
          <option value="Other">Other</option>
        </select>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
        >
          <option value="all">All Severities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
          <option value="Critical">Critical</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
        >
          <option value="all">All Statuses</option>
          <option value="Reported">Reported</option>
          <option value="Validating">Validating</option>
          <option value="Dispatched">Dispatched</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
        </select>

        <button
          onClick={handleGeolocate}
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          title="Zoom to browser coordinates using GPS"
        >
          <Navigation className="w-3 h-3 text-indigo-500" />
          <span>My Location</span>
        </button>

        {(categoryFilter !== 'all' || severityFilter !== 'all' || statusFilter !== 'all') && (
          <button
            onClick={() => {
              setCategoryFilter('all');
              setSeverityFilter('all');
              setStatusFilter('all');
            }}
            className="sm:ml-auto text-[10px] text-indigo-600 hover:text-indigo-800 font-bold uppercase tracking-wider px-2 py-1 bg-indigo-50 border border-indigo-200 rounded-lg cursor-pointer transition"
          >
            Clear
          </button>
        )}
      </div>

      {/* Map Stage */}
      <div id="civic-map-stage-wrapper" className="relative z-10 w-full h-[450px] bg-[#f1f5f9] rounded-2xl overflow-hidden border border-slate-200/80 shadow-md">
        
        {/* TAB 1: Simulated SVG Vector Map */}
        {activeTab === 'simulated' && (
          <div id="civic-map-simulated-viewport" className="relative w-full h-full">
            <svg
              id="civic-vector-grid-svg"
              className="w-full h-full cursor-crosshair select-none bg-[#f8fafc]"
              onClick={handleSimulatedMapClick}
            >
              <defs>
                <pattern id="grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#e2e8f0" strokeWidth="1" />
                </pattern>
                <radialGradient id="sim-map-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#e0e7ff" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#f8fafc" stopOpacity="1" />
                </radialGradient>
              </defs>

              <rect width="100%" height="100%" fill="url(#sim-map-glow)" />
              <rect width="100%" height="100%" fill="url(#grid-pattern)" />

              {/* Simulated Districts & Waterways */}
              <path
                d="M -50 400 C 150 420, 200 150, 600 180 C 800 200, 1000 60 C 1200 -50, 1200 -50"
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="28"
                strokeOpacity="0.4"
              />
              <path
                d="M -50 400 C 150 420, 200 150, 600 180 C 800 200, 1000 60 C 1200 -50, 1200 -50"
                fill="none"
                stroke="#93c5fd"
                strokeWidth="10"
                strokeOpacity="0.5"
              />

              {/* District boundaries */}
              <rect x="5%" y="15%" width="25%" height="30%" rx="12" fill="#10b981" fillOpacity="0.01" stroke="#10b981" strokeOpacity="0.2" strokeDasharray="6 4" />
              <text x="6%" y="19%" className="font-mono text-[8px] fill-emerald-600 font-black tracking-widest uppercase">Central Green District</text>

              <rect x="65%" y="45%" width="28%" height="45%" rx="12" fill="#f59e0b" fillOpacity="0.01" stroke="#f59e0b" strokeOpacity="0.2" strokeDasharray="6 4" />
              <text x="66%" y="49%" className="font-mono text-[8px] fill-amber-600 font-black tracking-widest uppercase">Operational Sector B</text>

              <circle cx="50%" cy="50%" r="140" fill="none" stroke="#6366f1" strokeOpacity="0.03" />

              {/* Grid Lat/Lng labels */}
              <text x="12" y="24" className="font-mono text-[9px] fill-slate-400 font-medium">LAT RANGE: 37.75 - 37.79</text>
              <text x="12" y="38" className="font-mono text-[9px] fill-slate-400 font-medium">LNG RANGE: -122.40 - -122.44</text>

              {/* Simulated placement crosshair */}
              {isReportingMode && reportedLat && reportedLng && (
                (() => {
                  const pos = getPercentageCoords(reportedLat, reportedLng);
                  return (
                    <g className="animate-pulse">
                      <line x1={`${pos.x}%`} y1="0%" x2={`${pos.x}%`} y2="100%" stroke="#ef4444" strokeWidth="1" strokeDasharray="3 3" strokeOpacity="0.5" />
                      <line x1="0%" y1={`${pos.y}%`} x2="100%" y2={`${pos.y}%`} stroke="#ef4444" strokeWidth="1" strokeDasharray="3 3" strokeOpacity="0.5" />
                      <circle cx={`${pos.x}%`} cy={`${pos.y}%`} r="14" fill="none" stroke="#ef4444" strokeWidth="1.5" />
                      <circle cx={`${pos.x}%`} cy={`${pos.y}%`} r="3.5" fill="#ef4444" />
                    </g>
                  );
                })()
              )}
            </svg>

            {/* Custom Interactive Markers overlay */}
            <div className="absolute inset-0 pointer-events-none">
              {displayIssues.map((issue) => {
                const coords = getPercentageCoords(issue.latitude, issue.longitude);
                const isSelected = selectedIssueId === issue.id;

                return (
                  <button
                    key={issue.id}
                    onClick={() => onSelectIssue(issue)}
                    style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
                    className={`absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-300 pointer-events-auto ${
                      isSelected ? 'scale-125 z-30 ring-2 ring-indigo-500 ring-offset-2 ring-offset-white shadow-lg' : 'hover:scale-110 z-10'
                    }`}
                    title={issue.title}
                  >
                    <div className="relative group/pin">
                      <span className={`absolute -inset-1.5 rounded-full opacity-40 animate-ping ${
                        issue.severity === 'Critical' ? 'bg-red-400' :
                        issue.severity === 'High' ? 'bg-amber-400' : 'bg-indigo-400'
                      }`} />
                      
                      <div className="relative flex items-center justify-center w-7 h-7 rounded-full border border-slate-200 bg-white p-1 shadow-md">
                        <MapPin 
                          style={{ color: getSeverityColor(issue.severity) }}
                          className="w-4.5 h-4.5" 
                        />
                      </div>

                      <span className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-white ${
                        issue.status === 'Resolved' ? 'bg-emerald-500' :
                        issue.status === 'In Progress' ? 'bg-blue-500' :
                        issue.status === 'Dispatched' ? 'bg-indigo-500' : 'bg-orange-500'
                      }`} />

                      {/* Tooltip */}
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-44 p-2 rounded-lg bg-white border border-slate-200 text-left opacity-0 group-hover/pin:opacity-100 transition-opacity duration-200 pointer-events-none shadow-md z-50">
                        <span className="text-[8px] font-bold font-mono text-indigo-600 px-1 py-0.2 bg-indigo-50 border border-indigo-100 rounded">
                          {issue.category}
                        </span>
                        <p className="text-[11px] font-bold text-slate-800 truncate mt-1 leading-normal">{issue.title}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: Live Leaflet Map Interface */}
        {activeTab === 'real' && (
          <div 
            id="civic-map-leaflet-viewport" 
            className="w-full h-full relative z-0"
          >
            <MapContainer
              center={[mapCenter.lat, mapCenter.lng]}
              zoom={zoom}
              scrollWheelZoom={true}
              style={{ width: '100%', height: '100%' }}
              zoomControl={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapCenterController center={mapCenter} />
              
              <LeafletMapEvents 
                onMapClick={(lat, lng) => {
                  if (onSetLocation) onSetLocation(lat, lng);
                }} 
                isReportingMode={isReportingMode}
                onZoomChange={(newZoom) => setZoom(newZoom)}
              />

              {/* Pre-existing and Clustered Incident Markers */}
              {mapClusters.map((cluster) => {
                if (cluster.isCluster) {
                  const highestSeverity = getHighestSeverity(cluster.issues);
                  return (
                    <Marker
                      key={cluster.id}
                      position={[cluster.latitude, cluster.longitude]}
                      icon={createClusterIcon(cluster.issues.length, highestSeverity)}
                      eventHandlers={{
                        click: () => {
                          // Smoothly zoom closer on click
                          setZoom(prev => Math.min(prev + 2, 18));
                          setMapCenter({ lat: cluster.latitude, lng: cluster.longitude });
                        }
                      }}
                    />
                  );
                } else {
                  const issue = cluster.issues[0];
                  const isSelected = selectedIssueId === issue.id;
                  return (
                    <Marker
                      key={cluster.id}
                      position={[issue.latitude, issue.longitude]}
                      icon={createCustomMarkerIcon(issue.severity, issue.status, isSelected)}
                      eventHandlers={{
                        click: () => onSelectIssue(issue)
                      }}
                    >
                      <Popup>
                        <div className="p-1.5 space-y-2 text-slate-800 max-w-xs text-left">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px] font-bold font-mono text-indigo-600 px-1.5 py-0.5 bg-indigo-50 border border-indigo-100 rounded">
                              {issue.category}
                            </span>
                            <span 
                              className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded" 
                              style={{ 
                                backgroundColor: getSeverityColor(issue.severity) + '15',
                                color: getSeverityColor(issue.severity)
                              }}
                            >
                              {issue.severity}
                            </span>
                          </div>
                          
                          <div>
                            <h3 className="text-xs font-extrabold text-slate-900 leading-tight font-display">{issue.title}</h3>
                            <p className="text-[10px] text-slate-500 line-clamp-2 leading-relaxed mt-1">{issue.description}</p>
                          </div>
                          
                          <div className="pt-2 flex items-center justify-between border-t border-slate-100 mt-2">
                            <span className="text-[10px] font-bold text-slate-500">
                              Status: <span className="text-indigo-600 font-extrabold">{issue.status}</span>
                            </span>
                            <button
                              onClick={() => onSelectIssue(issue)}
                              className="text-[10px] bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-2 py-1 rounded transition cursor-pointer"
                            >
                              Inspect Details
                            </button>
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  );
                }
              })}

              {/* Reporting mode interactive spot picker pin */}
              {isReportingMode && reportedLat && reportedLng && (
                <Marker
                  position={[reportedLat, reportedLng]}
                  icon={L.divIcon({
                    html: `
                      <div class="relative flex items-center justify-center w-8 h-8 rounded-full border-2 border-white bg-red-500 text-white shadow-lg scale-125">
                        <span class="absolute -inset-2 rounded-full bg-red-400 opacity-40 animate-ping"></span>
                        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path>
                          <circle cx="12" cy="10" r="3"></circle>
                        </svg>
                      </div>
                    `,
                    className: 'custom-reporting-icon',
                    iconSize: [32, 32],
                    iconAnchor: [16, 16],
                  })}
                />
              )}
            </MapContainer>
          </div>
        )}

        {/* Diagnostic Map Legend Floating Control (Unified overlay) */}
        <div id="civic-map-legend" className="absolute bottom-4 right-4 bg-white/95 border border-slate-200/80 p-3.5 rounded-xl shadow-md max-w-[210px] text-[10px] space-y-2.5 pointer-events-auto z-[1000] text-left">
          <h4 className="font-bold text-slate-800 uppercase tracking-widest border-b border-slate-100 pb-1.5 flex items-center gap-1.5 font-display">
            <Info className="w-3 h-3 text-indigo-500" />
            Incident Legend
          </h4>
          
          <div className="space-y-1">
            <p className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">Severity</p>
            <div className="grid grid-cols-2 gap-x-1.5 gap-y-0.5 text-slate-700">
              <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> Critical</span>
              <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> High</span>
              <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-yellow-400" /> Medium</span>
              <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Low</span>
            </div>
          </div>

          <div className="space-y-1 border-t border-slate-100 pt-1.5">
            <p className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">Work Status</p>
            <div className="grid grid-cols-2 gap-x-1.5 gap-y-0.5 text-slate-700">
              <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-orange-500 rounded" /> Reported</span>
              <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-blue-500 rounded" /> Dispatch</span>
              <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-indigo-500 rounded" /> Active</span>
              <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-emerald-500 rounded" /> Resolved</span>
            </div>
          </div>

          {isReportingMode && (
            <div className="bg-red-50 border border-red-100 p-1.5 rounded text-[8px] text-red-700 mt-1 flex items-start gap-1 font-medium">
              <Navigation className="w-3 h-3 text-red-500 shrink-0 mt-0.5 animate-bounce" />
              <span>Tap anywhere on the map grid to lock your coordinates!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
