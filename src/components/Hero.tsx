import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import '../assets/styles/Hero1.css';

/* Swap these for your own photos (e.g. Drive thumbnails or local files in /public).
   With a single image, the film strip just shows different crops of it. */
const HERO_IMAGE = 'https://i.imgur.com/7PUDFYj.jpeg';

const STRIP_FRAMES: { src: string; pos: string }[] = [
  { src: HERO_IMAGE, pos: '15% 25%' },
  { src: HERO_IMAGE, pos: '85% 20%' },
  { src: HERO_IMAGE, pos: '50% 85%' },
  { src: HERO_IMAGE, pos: '10% 75%' },
  { src: HERO_IMAGE, pos: '90% 65%' },
  { src: HERO_IMAGE, pos: '45% 10%' },
];

const SERVICES = ['Weddings', 'Prenups', 'Events', 'Corporate'];

/* Live "recording" timecode. Updates the DOM directly so React never re-renders. */
function Timecode() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const start = performance.now();
    const pad = (n: number) => String(n).padStart(2, '0');
    const id = window.setInterval(() => {
      const t = performance.now() - start;
      const s = Math.floor(t / 1000);
      const f = Math.floor(((t % 1000) / 1000) * 24);
      if (ref.current) {
        ref.current.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(f)}`;
      }
    }, 42);
    return () => window.clearInterval(id);
  }, []);

  return (
    <span ref={ref} className="hx-timecode">
      00:00:00:00
    </span>
  );
}

const delay = (s: number) => ({ '--d': `${s}s` } as CSSProperties);

const Hero: React.FC = () => {
  const heroRef = useRef<HTMLElement>(null);

  /* Cursor spotlight: the dimmed photo is "lit" around the pointer (desktop only). */
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let tx = 0, ty = 0, cx = 0, cy = 0;
    let raf = 0;
    let started = false;

    const tick = () => {
      cx += (tx - cx) * 0.12; // ease toward the pointer for a smooth trail
      cy += (ty - cy) * 0.12;
      el.style.setProperty('--mx', `${cx}px`);
      el.style.setProperty('--my', `${cy}px`);
      raf = Math.abs(tx - cx) > 0.5 || Math.abs(ty - cy) > 0.5 ? requestAnimationFrame(tick) : 0;
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      if (!started) {
        cx = tx;
        cy = ty;
        started = true;
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };

    el.addEventListener('pointermove', onMove);
    return () => {
      el.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <main>
      <section
        ref={heroRef}
        id="hero"
        className="hx-hero"
        style={{ '--hx-img': `url(${HERO_IMAGE})` } as CSSProperties}
      >
        {/* Background: dimmed photo + a bright copy revealed by the spotlight */}
        <div className="hx-media" aria-hidden="true">
          <div className="hx-kb hx-bg" />
          <div className="hx-litwrap">
            <div className="hx-kb hx-lit" />
          </div>
        </div>

        <div className="hx-leak hx-leak-a" aria-hidden="true" />
        <div className="hx-leak hx-leak-b" aria-hidden="true" />
        <div className="hx-shade" aria-hidden="true" />
        <div className="hx-grain" aria-hidden="true" />

        {/* Film strip */}
        <div className="hx-strip" aria-hidden="true">
          <div className="hx-strip-inner">
            <div className="hx-strip-track">
              {[...STRIP_FRAMES, ...STRIP_FRAMES].map((f, i) => (
                <div
                  key={i}
                  className="hx-frame"
                  style={{ '--src': `url(${f.src})`, '--pos': f.pos } as CSSProperties}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Viewfinder UI */}
        <div className="hx-viewfinder" aria-hidden="true">
          <span className="hx-corner hx-tl" />
          <span className="hx-corner hx-tr" />
          <span className="hx-corner hx-bl" />
          <span className="hx-corner hx-br" />

          <div className="hx-hud hx-hud-top">
            <span className="hx-rec">
              <i className="hx-rec-dot" />
              REC <Timecode />
            </span>
            <span className="hx-hud-right">4K · 24 FPS · ƒ/1.8</span>
          </div>

          <div className="hx-hud hx-hud-bottom">
            <ul className="hx-chips">
              {SERVICES.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <span className="hx-scroll">
              Scroll <i />
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="hx-content">
          <p className="hx-eyebrow" style={delay(0)}>
            Cinematic photo &amp; video
          </p>

          <h1
            className="hx-heading"
            aria-label="We create the magical world of memories. Where your narratives live on."
          >
            <span className="hx-line" aria-hidden="true">
              <span style={delay(0.1)}>We create the</span>
            </span>
            <span className="hx-line" aria-hidden="true">
              <span className="hx-gold" style={delay(0.22)}>
                magical world
              </span>
            </span>
            <span className="hx-line" aria-hidden="true">
              <span style={delay(0.34)}>of memories.</span>
            </span>
          </h1>

          <p className="hx-tagline" style={delay(0.6)}>
            Where your narratives live on.
          </p>

          <div className="hx-actions" style={delay(0.8)}>
            <a href="/videos" className="hx-btn hx-btn-primary">
              Portfolio
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </a>
            <a href="#video" className="hx-btn hx-btn-ghost">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
              Watch the reel
            </a>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Hero;
