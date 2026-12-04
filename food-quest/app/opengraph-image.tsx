import { ImageResponse } from 'next/og';

export const alt = 'The Food Quest: decode Bengaluru’s food habits';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#f6f0e4', padding: 72, color: '#16332a' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 30, fontWeight: 700 }}>
          <div style={{ width: 44, height: 44, borderRadius: 999, background: '#e85d3f' }} />
          The Food Quest
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 96, fontWeight: 700, lineHeight: 1, letterSpacing: -3 }}>How does Bengaluru</div>
          <div style={{ fontSize: 96, fontWeight: 700, lineHeight: 1.05, letterSpacing: -3, color: '#e85d3f' }}>really eat?</div>
        </div>
        <div style={{ display: 'flex', gap: 16, fontSize: 30 }}>
          {['11 questions', '3 minutes', '3 levels', 'Anonymous'].map((t) => (
            <div key={t} style={{ display: 'flex', border: '3px solid #16332a', borderRadius: 999, padding: '10px 24px', background: '#fffbf3' }}>
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
