import { useEffect, useState } from 'react';

const BASE = import.meta.env.BASE_URL;
const frames = (folder: string, count: number) =>
  Array.from({ length: count }, (_, i) => `${BASE}${folder}/${String(i + 1).padStart(4, '0')}.webp`);

const ASSETS = [
  `${BASE}drone-web.glb`,
  `${BASE}camera2-web.glb`,
  ...frames('frames', 166),
  ...frames('frames3', 279),
];

const SKIP_AFTER = 6000; // ms before the "Enter site" button appears
const GIVE_UP_AFTER = 25000; // ms before the site opens anyway

export default function Preloader() {
  const [loaded, setLoaded] = useState(0);
  const [canSkip, setCanSkip] = useState(false);
  const [open, setOpen] = useState(false);
  const percent = Math.round((loaded / ASSETS.length) * 100);

  useEffect(() => {
    let next = 0;
    let alive = true;
    // downloading puts each file in the browser cache; the sections read it from there
    const worker = async () => {
      while (alive && next < ASSETS.length) {
        const url = ASSETS[next++];
        try {
          await (await fetch(url)).blob();
        } catch {
          // a failed file must never block the site
        }
        if (alive) setLoaded((n) => n + 1);
      }
    };
    for (let i = 0; i < 8; i++) worker();

    const skip = window.setTimeout(() => setCanSkip(true), SKIP_AFTER);
    const limit = window.setTimeout(() => setOpen(true), GIVE_UP_AFTER);
    return () => {
      alive = false;
      window.clearTimeout(skip);
      window.clearTimeout(limit);
    };
  }, []);

  const done = open || loaded >= ASSETS.length;

  // no scrolling behind the loading screen
  useEffect(() => {
    if (done) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = before; };
  }, [done]);

  if (done) return null;

  return (
    <div
      role="status"
      style={{
        position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: '1rem', background: '#0d0d0d',
        color: '#f0f0f0', fontFamily: 'Inter, sans-serif',
      }}
    >
      <p style={{ margin: 0 }}>Preparing your experience… {percent}%</p>
      <div style={{ width: 'min(18rem, 70vw)', height: 3, background: '#2a2a2a' }}>
        <div style={{ width: `${percent}%`, height: '100%', background: '#e6b800' }} />
      </div>
      {canSkip && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          style={{
            padding: '0.6rem 1.6rem', border: '1px solid #e6b800', borderRadius: 999,
            background: 'transparent', color: '#ffd700', cursor: 'pointer', font: 'inherit',
          }}
        >
          Enter site
        </button>
      )}
    </div>
  );
}
