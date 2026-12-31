import { ImageResponse } from 'next/og';

export const alt = 'Compass — Honest AI Career Readiness Companion';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#FAF8F5',
          padding: '64px',
          border: '16px solid #1C1917',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              backgroundColor: '#1C1917',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#F59E0B',
              fontSize: '30px',
              fontWeight: 800,
            }}
          >
            C
          </div>
          <div style={{ fontSize: '30px', fontWeight: 800, color: '#1C1917' }}>
            Compass
          </div>
          <div
            style={{
              marginLeft: '12px',
              fontSize: '18px',
              fontWeight: 700,
              color: '#92400E',
              backgroundColor: '#FEF3C7',
              padding: '6px 16px',
              borderRadius: '999px',
            }}
          >
            v0.4.0 · 13 Career Tracks
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ fontSize: '64px', fontWeight: 800, color: '#1C1917', lineHeight: 1.08 }}>
            Stop guessing what to learn. Prove you&apos;re job-ready.
          </div>
          <div style={{ fontSize: '26px', color: '#57534E' }}>
            Interactive test drives · Honest skill checks · Adaptive AI roadmaps · Verified GitHub proof
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '16px', fontSize: '20px', fontWeight: 700 }}>
            <span style={{ color: '#92400E' }}>Claimed 20%</span>
            <span style={{ color: '#1D4ED8' }}>Quiz 60%</span>
            <span style={{ color: '#047857' }}>GitHub Project 100%</span>
          </div>
          <div style={{ fontSize: '20px', color: '#78716C' }}>
            career-compass-puce-eta.vercel.app
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
