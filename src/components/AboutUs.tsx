import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useInView } from './hooks/useInView';
import '../assets/styles/About.css';

/* ---------- config ---------- */
const VIMEO_ID = '1134309338';

const IMAGES = {
  main: '/AboutImg1.webp', // leading "/" so it works on any route (it lives in /public)
  second: 'https://i.imgur.com/0ihVA2M.jpeg',
  founder: 'https://i.imgur.com/mD8MiYy.jpeg',
};

const SERVICES = ['Weddings', 'Corporate events', 'Private celebrations', 'Commercial shoots'];

/* ---------- small helpers ---------- */

/* Fade-and-rise on scroll. One hook per block instead of seven in the page component. */
function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const { ref, isVisible } = useInView(0.1, '0px', true);
  return (
    <div
      ref={ref}
      className={`ab-reveal ${isVisible ? 'visible' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* Vimeo "facade": shows a poster and only loads the (heavy) Vimeo player after a click. */
function VimeoPlayer({ vimeoId, fallbackPoster }: { vimeoId: string; fallbackPoster: string }) {
  const [play, setPlay] = useState(false);
  const [poster, setPoster] = useState(fallbackPoster);

  useEffect(() => {
    const controller = new AbortController();
    const url = `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(`https://vimeo.com/${vimeoId}`)}&width=1280`;

    fetch(url, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => d?.thumbnail_url && setPoster(d.thumbnail_url))
      .catch(() => {
        /* keep the fallback poster */
      });

    return () => controller.abort();
  }, [vimeoId]);

  return (
    <div className="ab-video">
      {play ? (
        <iframe
          src={`https://player.vimeo.com/video/${vimeoId}?autoplay=1&dnt=1&title=0&byline=0&portrait=0`}
          title="JC Studios showreel"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button type="button" className="ab-video-poster" onClick={() => setPlay(true)} aria-label="Play video">
          <img src={poster} alt="" loading="lazy" decoding="async" />
          <span className="ab-video-play" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
          <span className="ab-video-label">Watch our story</span>
        </button>
      )}
    </div>
  );
}

/* ---------- section ---------- */
function AboutUs() {
  return (
    <section id="about" className="ab-section">
      <div className="ab-container">
        {/* Opening statement */}
        <Reveal>
          <p className="ab-values">
            <span className="ab-outline">Innovate.</span> <span>Collaborate.</span>{' '}
            <span className="ab-gold">Elevate.</span>
          </p>
        </Reveal>

        <div className="ab-grid">
          {/* Photo collage */}
          <Reveal className="ab-collage">
            <figure className="ab-photo ab-photo-main">
              <img src={IMAGES.main} alt="JC Studios at work" loading="lazy" decoding="async" />
              <figcaption className="ab-founder">
                <img src={IMAGES.founder} alt="JC Cordero" loading="lazy" decoding="async" />
                <span>
                  <strong>JC Cordero</strong>
                  <small>Creative mind behind JC Studios</small>
                </span>
              </figcaption>
            </figure>

            <div className="ab-photo ab-photo-second">
              <img src={IMAGES.second} alt="JC Studios event coverage" loading="lazy" decoding="async" />
            </div>
          </Reveal>

          {/* Copy */}
          <div className="ab-copy">
            <Reveal>
              <p className="ab-eyebrow">About JC Studios</p>
              <h2 className="ab-heading">
                Turning fleeting moments into <em>timeless memories.</em>
              </h2>
            </Reveal>

            <Reveal delay={100}>
              <p className="ab-text">
                One of the Philippines’ most trusted photo and video studios. Our directors,
                cinematographers and editors bring calm, precise coverage to every event, from
                intimate weddings to multi-camera live productions.
              </p>
            </Reveal>

            <Reveal delay={200}>
              <ul className="ab-list">
                {SERVICES.map((s, i) => (
                  <li key={s}>
                    <span className="ab-list-num">{String(i + 1).padStart(2, '0')}</span>
                    {s}
                  </li>
                ))}
              </ul>

              <a href="/videos" className="ab-cta">
                <span>See our work</span>
                <span className="ab-cta-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
              </a>
            </Reveal>
          </div>
        </div>

        {/* Video */}
        <Reveal className="ab-video-wrap">
          <VimeoPlayer vimeoId={VIMEO_ID} fallbackPoster={IMAGES.second} />
        </Reveal>
      </div>
    </section>
  );
}

export default AboutUs;
