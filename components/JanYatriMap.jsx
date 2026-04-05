'use client';

import React, { useEffect, useState, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import { db } from '@/lib/firebase';
import { ref, onValue } from 'firebase/database';
import { getHaversineDistance, calculateETA } from '@/lib/utils';

const MAX_DISTANCE_KM = 10;
const ROUTE_COLORS = ['#10b981', '#f59e0b', '#a78bfa'];

// ─── Real PNG icons for markers ──────────────────────────────────────────────
const BUS_ICONS = [
  L.icon({ iconUrl: '/bus-icon.png', iconSize: [36, 36], iconAnchor: [18, 18] }),
  L.icon({ iconUrl: '/auto-icon.png', iconSize: [36, 36], iconAnchor: [18, 18] }),
  L.icon({ iconUrl: '/bus-icon.png', iconSize: [36, 36], iconAnchor: [18, 18] }),
];

const USER_ICON = L.divIcon({
  html: `
    <div style="position:relative;width:28px;height:28px;">
      <div style="position:absolute;inset:0;border-radius:50%;background:rgba(16,185,129,0.2);animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></div>
      <div style="position:absolute;inset:4px;border-radius:50%;background:#10b981;border:3px solid #09090b;box-shadow:0 0 14px rgba(16,185,129,0.7);"></div>
    </div>`,
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

// ─── Smooth Animated Marker ──────────────────────────────────────────────────
function AnimatedBusMarker({ bus, icon }) {
  const markerRef = useRef(null);
  const animRef = useRef(null);
  const prevRef = useRef({ lat: bus.lat, lng: bus.lng });

  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;
    const from = { ...prevRef.current };
    const to = { lat: bus.lat, lng: bus.lng };
    prevRef.current = to;
    const DURATION = 2300;
    const start = performance.now();
    const animate = (now) => {
      const t = Math.min((now - start) / DURATION, 1);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      marker.setLatLng([
        from.lat + (to.lat - from.lat) * ease,
        from.lng + (to.lng - from.lng) * ease,
      ]);
      if (t < 1) animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [bus.lat, bus.lng]);

  return (
    <Marker ref={markerRef} position={[bus.lat, bus.lng]} icon={icon}>
      <Popup>
        <div style={{ background: '#09090b', color: 'white', borderRadius: 12, padding: '8px 12px', fontFamily: 'system-ui', fontSize: 12 }}>
          <div style={{ fontWeight: 800, letterSpacing: '0.02em' }}>{bus.id}</div>
          <div style={{ color: '#a1a1aa', fontSize: 10, marginTop: 3 }}>
            {bus.distance.toFixed(2)} km · {Math.round(bus.eta)} min · {bus.speed_kmh} km/h
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

// ─── Map auto-fit ────────────────────────────────────────────────────────────
function MapController({ userPos, nearbyBuses }) {
  const map = useMap();
  const fittedRef = useRef(false);

  useEffect(() => {
    if (!userPos) return;
    if (nearbyBuses.length === 0 && !fittedRef.current) {
      map.setView([userPos.lat, userPos.lng], 15);
      fittedRef.current = true;
      return;
    }
    if (nearbyBuses.length > 0 && !fittedRef.current) {
      const pts = [[userPos.lat, userPos.lng], ...nearbyBuses.map(b => [b.lat, b.lng])];
      const bounds = L.latLngBounds(pts);
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [80, 100], maxZoom: 16, animate: true });
        fittedRef.current = true;
      }
    }
  }, [userPos, nearbyBuses, map]);

  return null;
}

// ─── Main Export ─────────────────────────────────────────────────────────────
export default function JanYatriMap() {
  const [userPos, setUserPos] = useState(null);
  const [allBuses, setAllBuses] = useState({});
  const [mapKey] = useState(() => Date.now());

  useEffect(() => {
    const wid = navigator.geolocation.watchPosition(
      (p) => setUserPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (e) => console.error('Geo:', e),
      { enableHighAccuracy: true }
    );
    const unsub = onValue(ref(db, 'live_tracking'), (snap) => {
      const d = snap.val();
      if (d) setAllBuses(d);
    });
    return () => { navigator.geolocation.clearWatch(wid); unsub(); };
  }, []);

  const nearbyBuses = useMemo(() => {
    if (!userPos) return [];
    return Object.entries(allBuses)
      .map(([id, data]) => {
        const dist = getHaversineDistance(userPos.lat, userPos.lng, data.lat, data.lng);
        return {
          id, lat: data.lat, lng: data.lng,
          speed_kmh: data.speed_kmh || 25,
          roadPath: Array.isArray(data.path) ? data.path : null,
          distance: dist,
          eta: calculateETA(dist, data.speed_kmh || 25),
        };
      })
      .filter(b => b.distance <= MAX_DISTANCE_KM)
      .sort((a, b) => a.distance - b.distance);
  }, [allBuses, userPos]);

  const nearest = nearbyBuses[0];

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: '#09090b' }}>

      {/* ── Side Panel ─────────────────────────────────────────── */}
      <div style={{ position: 'absolute', top: 72, left: 16, zIndex: 1000, display: 'flex', flexDirection: 'column', gap: 8, pointerEvents: 'none', width: 280 }}>

        {/* Main info card */}
        <div style={{ background: 'rgba(24,24,27,0.92)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 20, padding: 16, pointerEvents: 'auto' }}>

          {/* Nearest vehicle hero */}
          {nearest ? (
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontSize: 10, fontWeight: 800, color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.12em', fontFamily: 'system-ui' }}>Nearest Vehicle</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', padding: '2px 8px', borderRadius: 99 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', animation: 'ping 1.5s infinite' }} />
                  <span style={{ fontSize: 8, fontWeight: 900, color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'system-ui' }}>Live</span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 4 }}>
                <span style={{ fontSize: 28, fontWeight: 900, color: 'white', fontFamily: 'system-ui', letterSpacing: '-0.03em' }}>{Math.round(nearest.eta)}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#71717a', fontFamily: 'system-ui' }}>min away</span>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#a1a1aa', fontFamily: 'system-ui' }}>{nearest.id} · {nearest.distance.toFixed(1)} km · {nearest.speed_kmh} km/h</span>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '24px 0', color: '#52525b', fontSize: 11, fontWeight: 700, fontFamily: 'system-ui', letterSpacing: '0.05em' }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>📡</div>
              Scanning for nearby transits...
            </div>
          )}

          {/* All nearby list */}
          {nearbyBuses.length > 1 && (
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 9, fontWeight: 800, color: '#52525b', textTransform: 'uppercase', letterSpacing: '0.15em', fontFamily: 'system-ui' }}>Other Nearby</span>
              {nearbyBuses.slice(1).map((bus, i) => (
                <div key={bus.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(39,39,42,0.4)', borderRadius: 10, padding: '6px 10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: ROUTE_COLORS[(i + 1) % ROUTE_COLORS.length], flexShrink: 0 }} />
                    <span style={{ fontSize: 10, fontWeight: 700, color: '#a1a1aa', fontFamily: 'system-ui' }}>{bus.id}</span>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#71717a', fontFamily: 'system-ui' }}>{bus.distance.toFixed(1)} km · {Math.round(bus.eta)} min</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Status pill */}
        <div style={{ background: 'rgba(24,24,27,0.85)', border: '1px solid rgba(16,185,129,0.15)', borderRadius: 12, padding: '5px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', pointerEvents: 'auto' }}>
          <span style={{ fontSize: 8, fontWeight: 800, color: '#3f3f46', textTransform: 'uppercase', letterSpacing: '0.15em', fontFamily: 'system-ui' }}>Real-time Telemetry</span>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }} />
        </div>
      </div>

      {/* ── Map ────────────────────────────────────────────────── */}
      <MapContainer
        key={mapKey}
        center={[28.6139, 77.2090]}
        zoom={15}
        zoomControl={false}
        style={{ width: '100%', height: '100%' }}
      >
        <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />

        {userPos && <Marker position={[userPos.lat, userPos.lng]} icon={USER_ICON} />}

        {nearbyBuses.map((bus, i) => {
          const color = ROUTE_COLORS[i % ROUTE_COLORS.length];
          const routePositions = bus.roadPath
            ? bus.roadPath
            : userPos ? [[bus.lat, bus.lng], [userPos.lat, userPos.lng]] : [];

          return (
            <React.Fragment key={bus.id}>
              {/* Glow underlay */}
              <Polyline
                positions={routePositions}
                pathOptions={{ color, weight: 14, opacity: 0.1, lineCap: 'round', lineJoin: 'round' }}
              />
              {/* Main thick road line */}
              <Polyline
                positions={routePositions}
                pathOptions={{ color, weight: 5, opacity: 0.85, lineCap: 'round', lineJoin: 'round' }}
              >
                <Tooltip permanent direction="center" className="route-label">
                  <span style={{
                    fontFamily: 'system-ui', fontSize: 10, fontWeight: 800,
                    color: 'white', background: 'rgba(9,9,11,0.9)', padding: '3px 10px',
                    borderRadius: 99, border: `1.5px solid ${color}`, whiteSpace: 'nowrap',
                    backdropFilter: 'blur(8px)',
                  }}>
                    {bus.distance.toFixed(1)} km · {Math.round(bus.eta)} min
                  </span>
                </Tooltip>
              </Polyline>
              {/* Animated vehicle marker with real PNG icon */}
              <AnimatedBusMarker bus={bus} icon={BUS_ICONS[i % BUS_ICONS.length]} />
            </React.Fragment>
          );
        })}

        <MapController userPos={userPos} nearbyBuses={nearbyBuses} />
      </MapContainer>

      {/* ── Global Styles ──────────────────────────────────────── */}
      <style jsx global>{`
        @keyframes ping {
          75%, 100% { transform: scale(2.5); opacity: 0; }
        }
        .leaflet-container { background: #09090b !important; }
        .route-label {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          padding: 0 !important;
        }
        .route-label::before { display: none !important; }
        .leaflet-popup-content-wrapper {
          background: #09090b !important;
          border: 1px solid rgba(255,255,255,0.1) !important;
          border-radius: 14px !important;
          padding: 0 !important;
          box-shadow: 0 16px 48px rgba(0,0,0,0.7) !important;
        }
        .leaflet-popup-tip { background: #09090b !important; }
        .leaflet-popup-content { margin: 0 !important; }
        .leaflet-bar a {
          background: #18181b !important;
          color: #f4f4f5 !important;
          border-bottom: 1px solid #3f3f46 !important;
        }
      `}</style>
    </div>
  );
}
