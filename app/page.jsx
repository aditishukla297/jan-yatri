'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';

const JanYatriMap = dynamic(() => import('@/components/JanYatriMap'), {
  ssr: false,
  loading: () => (
    <div style={{ width: '100%', height: '100vh', background: '#09090b', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <div style={{ width: 40, height: 40, border: '3px solid #27272a', borderTop: '3px solid #10b981', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <span style={{ fontSize: 11, fontWeight: 800, color: '#52525b', textTransform: 'uppercase', letterSpacing: '0.2em', fontFamily: 'system-ui' }}>Loading Map...</span>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  ),
});

export default function Home() {
  return (
    <main style={{ width: '100vw', height: '100vh', overflow: 'hidden', background: '#09090b', display: 'flex', flexDirection: 'column' }}>

      {/* ═══ Navbar ═══════════════════════════════════════════════════════════ */}
      <nav style={{
        height: 56,
        minHeight: 56,
        background: 'rgba(9,9,11,0.85)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 20px',
        zIndex: 2000,
        position: 'relative',
      }}>
        {/* Logo */}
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
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 15, fontWeight: 900, color: 'white', letterSpacing: '-0.03em', lineHeight: 1.1, fontFamily: 'system-ui' }}>
              JanYatri
            </span>
            <span style={{ fontSize: 9, fontWeight: 700, color: '#52525b', textTransform: 'uppercase', letterSpacing: '0.15em', fontFamily: 'system-ui' }}>
              Smart Transit Tracker
            </span>
          </div>
        </div>

        {/* Centre nav links */}
        <div style={{ display: 'flex', gap: 4, position: 'absolute', left: '50%', transform: 'translateX(-50%)' }}>
          <div style={{
            background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)',
            borderRadius: 99, padding: '5px 14px',
            fontSize: 10, fontWeight: 800, color: '#10b981',
            textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'system-ui',
          }}>
            Live Map
          </div>
          <Link href="/driver" style={{
            background: 'rgba(39,39,42,0.5)', border: '1px solid rgba(255,255,255,0.05)',
            borderRadius: 99, padding: '5px 14px',
            fontSize: 10, fontWeight: 800, color: '#71717a',
            textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'system-ui',
            textDecoration: 'none',
          }}>
            Fleet Sim
          </Link>
        </div>

        {/* Right side status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(39,39,42,0.5)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 99, padding: '4px 10px' }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }} />
            <span style={{ fontSize: 9, fontWeight: 800, color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'system-ui' }}>Connected</span>
          </div>
        </div>
      </nav>

      {/* ═══ Map fills remaining space ════════════════════════════════════════ */}
      <div style={{ flex: 1, position: 'relative' }}>
        <JanYatriMap />
      </div>
    </main>
  );
}
