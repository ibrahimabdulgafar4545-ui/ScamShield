import { useState, useEffect, useRef, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Loader, AlertTriangle, Globe, Search, X, MapPin, Layers, Map, Phone } from 'lucide-react';
import axios from 'axios';
import { generalAPI } from '../../utils/api';

const CATEGORY_LABELS = {
  phishing: 'Phishing',
  scam: 'Scam',
  fraud: 'Fraud',
  malware: 'Malware',
  other: 'Other',
};

const riskColor = (score) => {
  if (score == null) return '#6b7280';
  if (score >= 70) return '#ef4444';
  if (score >= 40) return '#f97316';
  return '#22c55e';
};

const api = axios.create({ baseURL: '/api' });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Tile definitions ─────────────────────────────────────────────────────────
const STREET_TILE = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const STREET_OPTS = {
  attribution: '&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
  subdomains: 'abcd',
  maxZoom: 20,
  maxNativeZoom: 20,
  minZoom: 2,
};

const SAT_BASE_TILE = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const SAT_BASE_OPTS = {
  attribution: '&copy; <a href="https://www.esri.com/">Esri</a>',
  maxZoom: 20,
  maxNativeZoom: 18,
  minZoom: 2,
};

const SAT_LABEL_TILE = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png';
const SAT_LABEL_OPTS = {
  attribution: '',
  subdomains: 'abcd',
  maxZoom: 20,
  maxNativeZoom: 20,
  minZoom: 2,
};

export default function CommunityMap() {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const baseTileRef = useRef(null);
  const labelTileRef = useRef(null);

  const [mapMode, setMapMode] = useState('street');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [geoSuggestions, setGeoSuggestions] = useState([]);
  const [geoLoading, setGeoLoading] = useState(false);
  const searchRef = useRef(null);
  const markersRef = useRef([]);
  const debounceRef = useRef(null);

  // ── Fetch map reports ────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/reports/map');
        setReports(res.data.data.reports || []);
      } catch { /* map still works without markers */ }
      setLoading(false);
    })();
  }, []);

  // ── Initialise Leaflet ───────────────────────────────────────────────────
  useEffect(() => {
    if (loading || !mapContainer.current || map.current) return;
    map.current = L.map(mapContainer.current, {
      zoomControl: true,
      zoomSnap: 0.5,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 80,
    }).setView([20, 0], 3);
    baseTileRef.current = L.tileLayer(STREET_TILE, STREET_OPTS).addTo(map.current);
  }, [loading]);

  // ── Swap tile layers ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!map.current) return;
    if (baseTileRef.current) map.current.removeLayer(baseTileRef.current);
    if (labelTileRef.current) { map.current.removeLayer(labelTileRef.current); labelTileRef.current = null; }
    if (mapMode === 'street') {
      baseTileRef.current = L.tileLayer(STREET_TILE, STREET_OPTS).addTo(map.current);
    } else {
      baseTileRef.current = L.tileLayer(SAT_BASE_TILE, SAT_BASE_OPTS).addTo(map.current);
      labelTileRef.current = L.tileLayer(SAT_LABEL_TILE, SAT_LABEL_OPTS).addTo(map.current);
    }
  }, [mapMode]);

  // ── Close suggestions on outside click ──────────────────────────────────
  useEffect(() => {
    const handleClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSuggestions(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // ── Nominatim search geocoding ───────────────────────────────────────────
  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (!search || search.length < 2) { setGeoSuggestions([]); return; }
    debounceRef.current = setTimeout(async () => {
      setGeoLoading(true);
      try {
        const res = await axios.get('https://nominatim.openstreetmap.org/search', {
          params: { q: search, format: 'json', limit: 5, addressdetails: 1 },
          headers: { 'Accept-Language': 'en' },
        });
        setGeoSuggestions(res.data || []);
      } catch { setGeoSuggestions([]); }
      finally { setGeoLoading(false); }
    }, 350);
    return () => clearTimeout(debounceRef.current);
  }, [search]);

  // ── Redraw markers ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!map.current) return;
    markersRef.current.forEach((m) => map.current.removeLayer(m));
    markersRef.current = [];
    if (reports.length === 0) return;

    const filtered = reports.filter((r) => {
      if (filter !== 'all' && r.category !== filter) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!r.location?.country?.toLowerCase().includes(q) && !r.title?.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const latlngs = [];
    filtered.forEach((r) => {
      const coords = r.location?.coordinates;
      if (!coords || coords.length < 2) return;
      const lat = coords[1], lng = coords[0];
      
      // Phone reports get a purple/indigo marker, others get risk-based color
      const isPhoneReport = r.type === 'phone' || r.investigationType === 'phone';
      const color = isPhoneReport ? '#8b5cf6' : riskColor(r.aiAnalysis?.score);
      const radius = isPhoneReport ? 10 : 8;
      
      const marker = L.circleMarker([lat, lng], {
        radius: radius,
        fillColor: color,
        color: '#fff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.85,
      }).addTo(map.current);
      
      const label = isPhoneReport ? '📞 Phone Report' : (CATEGORY_LABELS[r.category] || r.category);
      
      marker.bindPopup(`
        <div style="font-size:13px;max-width:220px;">
          <strong style="color:${color};">${label}</strong>
          <p style="margin:4px 0;font-weight:600;">${r.title}</p>
          ${r.location?.country ? `<p style="margin:2px 0;color:#888;">${r.location.country}</p>` : ''}
          ${r.location?.city ? `<p style="margin:2px 0;color:#888;">${r.location.city}</p>` : ''}
          <p style="margin:2px 0;color:#888;">${new Date(r.createdAt).toLocaleDateString()}</p>
          ${isPhoneReport ? '<p style="margin:2px 0;color:#666;font-size:11px;">Community-reported scam number</p>' : ''}
        </div>
      `);
      marker.on('click', () => setSelected(r));
      markersRef.current.push(marker);
      latlngs.push([lat, lng]);
    });

    if (latlngs.length > 0) {
      map.current.fitBounds(
        latlngs.reduce((b, c) => b.extend(c), L.latLngBounds(latlngs[0], latlngs[0])),
        { padding: [50, 50], maxZoom: 14 }
      );
    }
  }, [reports, filter, search]);

  // ── Fly to location ──────────────────────────────────────────────────────
  const flyToLocation = useCallback((place) => {
    if (!map.current) return;
    map.current.flyTo([parseFloat(place.lat), parseFloat(place.lon)], 12, { duration: 1.2 });
    setSearch(place.display_name.split(',').slice(0, 2).join(', '));
    setShowSuggestions(false);
    setGeoSuggestions([]);
  }, []);

  const formatDate = (d) => d
    ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '—';

  const countryMatches = [...new Set(reports.map((r) => r.location?.country).filter(Boolean))]
    .filter((c) => c.toLowerCase().includes(search.toLowerCase()));
  const titleMatches = reports
    .filter((r) => r.title?.toLowerCase().includes(search.toLowerCase()))
    .slice(0, 4);
  const hasSuggestions = countryMatches.length > 0 || titleMatches.length > 0 || geoSuggestions.length > 0;

  return (
    <div className="space-y-6">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-[#F1F5F9] flex items-center">
            <Globe className="h-7 w-7 text-primary-600 mr-3" />
            Community Map
          </h1>
          <p className="text-gray-600 dark:text-[#64748B] mt-1">
            Explore scam reports and threat hotspots worldwide.
          </p>
        </div>
      </div>

      {/* ── Controls row ───────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Category filter */}
        <div className="flex items-center flex-wrap gap-1 bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-[#334155] rounded-lg p-1">
          {[
            { value: 'all',      label: 'All'      },
            { value: 'phishing', label: 'Phishing' },
            { value: 'scam',     label: 'Scam'     },
            { value: 'fraud',    label: 'Fraud'    },
            { value: 'malware',  label: 'Malware'  },
          ].map((t) => (
            <button
              key={t.value}
              onClick={() => setFilter(t.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                filter === t.value
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-600 dark:text-[#64748B] hover:bg-gray-100 dark:hover:bg-[#273449]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Search box */}
        <div className="relative flex-1 max-w-xs" ref={searchRef}>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setShowSuggestions(true); }}
            onFocus={() => setShowSuggestions(true)}
            placeholder="Search by location or title…"
            className="input-field pl-9 pr-8 text-sm"
          />
          {search && (
            <button
              onClick={() => { setSearch(''); setGeoSuggestions([]); setShowSuggestions(false); }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          {showSuggestions && search && (
            <div className="absolute top-full mt-1 left-0 right-0 bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-[#334155] rounded-xl shadow-xl max-h-64 overflow-y-auto z-[9999]">
              {geoLoading && (
                <div className="flex items-center px-3 py-2 text-sm text-gray-400">
                  <Loader className="h-3.5 w-3.5 mr-2 animate-spin" />Searching locations…
                </div>
              )}
              {geoSuggestions.length > 0 && (
                <>
                  <p className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Locations</p>
                  {geoSuggestions.map((place) => (
                    <button
                      key={place.place_id}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => flyToLocation(place)}
                      className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-[#94A3B8] hover:bg-primary-50 dark:hover:bg-[#273449] flex items-start gap-2"
                    >
                      <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary-500" />
                      <span className="truncate">{place.display_name}</span>
                    </button>
                  ))}
                </>
              )}
              {countryMatches.length > 0 && (
                <>
                  <p className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Countries in Reports</p>
                  {countryMatches.map((c) => (
                    <button
                      key={c}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => { setSearch(c); setShowSuggestions(false); }}
                      className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-[#94A3B8] hover:bg-primary-50 dark:hover:bg-[#273449] flex items-center gap-2"
                    >
                      <Globe className="h-3.5 w-3.5 shrink-0 text-gray-400" />{c}
                    </button>
                  ))}
                </>
              )}
              {titleMatches.length > 0 && (
                <>
                  <p className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Reports</p>
                  {titleMatches.map((r) => (
                    <button
                      key={r._id}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => { setSearch(r.title); setShowSuggestions(false); }}
                      className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-[#94A3B8] hover:bg-primary-50 dark:hover:bg-[#273449] truncate"
                    >
                      {r.title}
                    </button>
                  ))}
                </>
              )}
              {!geoLoading && !hasSuggestions && (
                <p className="px-3 py-3 text-sm text-gray-400 text-center">No suggestions found</p>
              )}
            </div>
          )}
        </div>

        {/* Map mode toggle */}
        <div className="flex items-center space-x-1 bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-[#334155] rounded-lg p-1 ml-auto">
          <button
            onClick={() => setMapMode('street')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              mapMode === 'street' ? 'bg-primary-600 text-white' : 'text-gray-600 dark:text-[#64748B] hover:bg-gray-100 dark:hover:bg-[#273449]'
            }`}
          >
            <Map className="h-3.5 w-3.5" />Street
          </button>
          <button
            onClick={() => setMapMode('satellite')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              mapMode === 'satellite' ? 'bg-primary-600 text-white' : 'text-gray-600 dark:text-[#64748B] hover:bg-gray-100 dark:hover:bg-[#273449]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />Satellite
          </button>
        </div>
      </div>

      {/* ── Map container ──────────────────────────────────────────────── */}
      <div
        className="relative rounded-xl overflow-hidden border border-gray-200 dark:border-[#334155] h-[50vh] min-h-[350px] max-h-[600px]"
      >
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-50 dark:bg-[#0B1220] z-[9999]">
            <Loader className="h-8 w-8 animate-spin text-primary-600" />
          </div>
        )}
        <div ref={mapContainer} className="absolute inset-0" />
      </div>

      {/* ── Legend ─────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
        <span className="flex items-center"><span className="w-3 h-3 rounded-full bg-red-500 mr-1" />High Risk</span>
        <span className="flex items-center"><span className="w-3 h-3 rounded-full bg-orange-500 mr-1" />Medium Risk</span>
        <span className="flex items-center"><span className="w-3 h-3 rounded-full bg-green-500 mr-1" />Low Risk</span>
        <span className="flex items-center"><span className="w-3 h-3 rounded-full bg-gray-500 mr-1" />Unknown</span>
        <span className="flex items-center"><span className="w-3 h-3 rounded-full bg-purple-500 mr-1" />📞 Phone Report</span>
      </div>

      {/* ── Selected report card ────────────────────────────────────────── */}
      {selected && (
        <div className="card p-5 relative">
          <button onClick={() => setSelected(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <X className="h-5 w-5" />
          </button>
          <div className="flex items-start space-x-3">
            <AlertTriangle className={`h-5 w-5 mt-0.5 ${
              selected.aiAnalysis?.score >= 70 ? 'text-red-500'
              : selected.aiAnalysis?.score >= 40 ? 'text-orange-500'
              : 'text-gray-400'
            }`} />
            <div className="space-y-1">
              <h3 className="font-semibold text-gray-900 dark:text-[#F1F5F9]">{selected.title}</h3>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className={`px-2 py-0.5 rounded text-xs font-medium uppercase ${
                  (selected.type === 'phone' || selected.investigationType === 'phone')
                    ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                    : 'bg-gray-100 dark:bg-[#1E293B] text-gray-700 dark:text-[#94A3B8]'
                }`}>
                  {(selected.type === 'phone' || selected.investigationType === 'phone') ? '📞 Phone Report' : (CATEGORY_LABELS[selected.category] || selected.category)}
                </span>
                {selected.location?.country && <span className="text-gray-500">{selected.location.country}</span>}
                {selected.location?.city && <span className="text-gray-400">{selected.location.city}</span>}
                <span className="text-gray-400">{formatDate(selected.createdAt)}</span>
              </div>
              <p className="text-sm text-gray-600 dark:text-[#64748B]">{selected.description}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
