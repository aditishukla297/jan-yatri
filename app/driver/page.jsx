'use client';

import { useState, useEffect, useRef } from 'react';
import { db } from '@/lib/firebase';
import { ref, set } from 'firebase/database';
import { Play, Square, Car, MapPin, Wifi } from 'lucide-react';
import Link from 'next/link';

const BUS_CONFIG = [
  { id: "JanYatri-001", angleOffset: 0 },
  { id: "JanYatri-002", angleOffset: 120 },
  { id: "JanYatri-003", angleOffset: 240 },
];

const SPAWN_RADIUS_DEG = 0.015;

export default function GhostBusWorker() {
  const [isRunning, setIsRunning] = useState(false);
  const [homePos, setHomePos] = useState(null);
  const [status, setStatus] = useState('Waiting for GPS...');
  const [packetCount, setPacketCount] = useState(0);
  const timersRef = useRef({});

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setHomePos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setStatus('GPS Locked. Ready to launch.');
      },
      () => {
        setHomePos({ lat: 28.6139, lng: 77.2090 });
        setStatus('GPS failed — using Delhi fallback.');
      },
      { enableHighAccuracy: true }
    );
  }, []);

  const fetchRoadPath = async (startLat, startLng, endLat, endLng) => {
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      const data = await res.json();
      return data.routes[0].geometry.coordinates.map(([lng, lat]) => ({ lat, lng }));
    } catch (e) {
      console.warn('OSRM failed, using fallback', e);
      return [{ lat: startLat, lng: startLng }, { lat: endLat, lng: endLng }];
    }
  };

  const startFleet = async () => {
    if (!homePos) return;
    setStatus('Resolving road paths via OSRM...');
    setIsRunning(true);

    for (const bus of BUS_CONFIG) {
      const angle = (bus.angleOffset * Math.PI) / 180;
      const spawnLat = homePos.lat + Math.cos(angle) * SPAWN_RADIUS_DEG;
      const spawnLng = homePos.lng + Math.sin(angle) * SPAWN_RADIUS_DEG;

      const roadPath = await fetchRoadPath(spawnLat, spawnLng, homePos.lat, homePos.lng);
      setStatus(`${bus.id} route resolved (${roadPath.length} waypoints)`);

      let step = 0;
      broadcastBus(bus.id, roadPath, step);

      timersRef.current[bus.id] = setInterval(() => {
        step = Math.min(step + 1, roadPath.length - 1);
        broadcastBus(bus.id, roadPath, step);
        setPacketCount(p => p + 1);
        if (step === roadPath.length - 1) {
          clearInterval(timersRef.current[bus.id]);
        }
      }, 2500);
    }
    setStatus('All units broadcasting on road network.');
  };

  const broadcastBus = (id, path, step) => {
    const pos = path[step];
    set(ref(db, `live_tracking/${id}`), {
      lat: pos.lat,
      lng: pos.lng,
      speed_kmh: 25 + Math.floor(Math.random() * 5),
      timestamp: Date.now(),
      path: path.map(p => [p.lat, p.lng]),
    }).catch(err => console.error(`[${id}] write error:`, err));
  };

  const stopFleet = () => {
    Object.values(timersRef.current).forEach(clearInterval);
    timersRef.current = {};
    setIsRunning(false);
    setStatus('All transmissions halted.');
  };

  useEffect(() => () => stopFleet(), []);

  return (
    <main style={{ minHeight: '100vh', background: '#09090b', color: '#f4f4f5', display: 'flex', flexDirection: 'column' }}>

      {/* ═══ Navbar (consistent with main page) ════════════════════════════ */}
      <nav style={{
        height: 56, minHeight: 56,
        background: 'rgba(9,9,11,0.85)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 10,
            background: 'linear-gradient(135deg, #10b981, #059669)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(16,185,129,0.3)',
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-1.1 0-2 .9-2 2v7c0 1.1.9 2 2 2h10M14 17H9"/>
              <circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 900, color: 'white', letterSpacing: '-0.03em', lineHeight: 1.1, fontFamily: 'system-ui' }}>JanYatri</div>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#52525b', textTransform: 'uppercase', letterSpacing: '0.15em', fontFamily: 'system-ui' }}>Fleet Simulator</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 4, position: 'absolute', left: '50%', transform: 'translateX(-50%)' }}>
          <Link href="/" style={{
            background: 'rgba(39,39,42,0.5)', border: '1px solid rgba(255,255,255,0.05)',
            borderRadius: 99, padding: '5px 14px',
            fontSize: 10, fontWeight: 800, color: '#71717a',
            textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'system-ui', textDecoration: 'none',
          }}>
            Live Map
          </Link>
          <div style={{
            background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)',
            borderRadius: 99, padding: '5px 14px',
            fontSize: 10, fontWeight: 800, color: '#10b981',
            textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'system-ui',
          }}>
            Fleet Sim
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(39,39,42,0.5)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 99, padding: '4px 10px' }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }} />
          <span style={{ fontSize: 9, fontWeight: 800, color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'system-ui' }}>Connected</span>
        </div>
      </nav>

      {/* ═══ Simulator Card ═══════════════════════════════════════════════ */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{
          width: '100%', maxWidth: 380,
          background: '#18181b', border: '1px solid rgba(255,255,255,0.07)',
          borderRadius: 24, padding: 24, fontFamily: 'system-ui',
          boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
        }}>
          {/* Title */}
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{ width: 48, height: 48, borderRadius: 16, background: '#27272a', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
              <Car size={28} color="white" />
            </div>
            <h1 style={{ fontSize: 14, fontWeight: 900, color: 'white', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>Fleet Control Center</h1>
            <p style={{ fontSize: 10, fontWeight: 700, color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.2em', margin: '4px 0 0' }}>Road-Following Mode</p>
          </div>

          {/* Status panel */}
          <div style={{ background: '#09090b', border: '1px solid #27272a', borderRadius: 16, padding: 14, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: 9, fontWeight: 800, color: '#52525b', textTransform: 'uppercase', letterSpacing: '0.15em' }}>Status</span>
              <span style={{
                fontSize: 9, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.08em',
                padding: '2px 8px', borderRadius: 99,
                background: isRunning ? 'rgba(16,185,129,0.1)' : '#27272a',
                color: isRunning ? '#10b981' : '#52525b',
                border: isRunning ? '1px solid rgba(16,185,129,0.2)' : '1px solid #3f3f46',
              }}>
                {isRunning ? 'Broadcasting' : 'Standby'}
              </span>
            </div>

            <div style={{
              fontSize: 10, color: '#a1a1aa', background: '#18181b', borderRadius: 10,
              padding: '8px 10px', border: '1px solid #27272a',
              display: 'flex', alignItems: 'center', gap: 6, minHeight: 36,
            }}>
              {isRunning && <Wifi size={12} color="#10b981" style={{ flexShrink: 0, animation: 'pulse 1.5s infinite' }} />}
              <span>{status}</span>
            </div>

            {/* Unit grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 10 }}>
              {BUS_CONFIG.map(b => (
                <div key={b.id} style={{
                  background: '#18181b', borderRadius: 10, padding: '8px 4px',
                  border: '1px solid #27272a', textAlign: 'center',
                }}>
                  <MapPin size={12} color="#10b981" style={{ margin: '0 auto 4px' }} />
                  <span style={{ fontSize: 9, fontWeight: 700, color: '#71717a', display: 'block' }}>
                    {b.id.replace('JanYatri-', 'Unit ')}
                  </span>
                </div>
              ))}
            </div>

            {isRunning && (
              <div style={{ textAlign: 'center', fontSize: 9, color: '#52525b', marginTop: 8 }}>
                Packets: <span style={{ color: '#10b981', fontWeight: 900 }}>{packetCount}</span>
              </div>
            )}
          </div>

          {/* Action button */}
          {!isRunning ? (
            <button
              disabled={!homePos}
              onClick={startFleet}
              style={{
                width: '100%', padding: '14px 0', borderRadius: 16, border: 'none',
                background: homePos ? 'white' : '#27272a', color: '#09090b',
                fontSize: 12, fontWeight: 900, cursor: homePos ? 'pointer' : 'default',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                opacity: homePos ? 1 : 0.2, transition: 'all 0.2s',
              }}
            >
              <Play size={18} fill="currentColor" /> LAUNCH ROAD FLEET
            </button>
          ) : (
            <button
              onClick={stopFleet}
              style={{
                width: '100%', padding: '14px 0', borderRadius: 16,
                background: '#27272a', color: 'white', border: '1px solid #3f3f46',
                fontSize: 12, fontWeight: 900, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                transition: 'all 0.2s',
              }}
            >
              <Square size={18} fill="currentColor" /> HALT ALL UNITS
            </button>
          )}

          {/* Footer */}
          <p style={{ textAlign: 'center', fontSize: 9, color: '#3f3f46', marginTop: 16, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            {homePos ? `Pivot: ${homePos.lat.toFixed(5)}, ${homePos.lng.toFixed(5)}` : 'Acquiring GPS...'}
          </p>
        </div>
      </div>

      <style>{`@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>
    </main>
  );
}
