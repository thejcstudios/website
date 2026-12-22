import { useCallback, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import '../assets/styles/Herov2.css';

/* ---------- config ---------- */
const SLIDE_DURATION = 6000; // ms each photo stays on screen

const IMAGES = [
  'https://i.imgur.com/8p7lUB1.jpeg',
  'https://i.imgur.com/YMrlsJu.jpeg',
  'https://i.imgur.com/rE87oI4.jpeg',
  'https://i.imgur.com/Ti87HTA.jpeg',
];

// Social links. Entries with an empty href are hidden, so Twitter and YouTube
// appear automatically as soon as you paste a real URL into them.
const SOCIALS = [
  { name: 'Facebook', icon: 'fab fa-facebook-f', href: 'https://www.facebook.com/thejcstudios' },
  { name: 'Twitter', icon: 'fab fa-twitter', href: '' },
  { name: 'Instagram', icon: 'fab fa-instagram', href: 'https://www.instagram.com/thejcstudios/?hl=en' },
  { name: 'LinkedIn', icon: 'fab fa-linkedin-in', href: 'https://ph.linkedin.com/in/the-jcstudios' },
  { name: 'YouTube', icon: 'fab fa-youtube', href: '' },
].filter((s) => s.href);

// Imgur serves a small version if you add "m" to the file name (…/ID.jpeg -> …/IDm.jpeg).
// Other hosts are returned unchanged.
const smallVersion = (src: string) =>
  src.replace(/^(https:\/\/i\.imgur\.com\/\w+)\.(jpe?g|png)$/i, '$1m.$2');

/* ---------- component ---------- */
function HeroSection() {
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const total = IMAGES.length;
  const paused = userPaused || hovered;

  const next = useCallback(() => setIndex((i) => (i + 1) % total), [total]);
  const prev = useCallback(() => setIndex((i) => (i - 1 + total) % total), [total]);

  return (
    <section
      className={`hx2-hero${paused ? ' is-paused' : ''}`}
      style={{ '--hx2-dur': `${SLIDE_DURATION}ms` } as CSSProperties}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured stories"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') next();
        if (e.key === 'ArrowLeft') prev();
      }}
      onTouchStart={(e) => (touchStartX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchStartX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
      }}
    >
      {/* Background photos: crossfade, with a slow push-in on the active one */}
      <div className="hx2-slides" aria-live={userPaused ? 'polite' : 'off'}>
        {IMAGES.map((src, i) => (
          <div
            key={src}
            className={`hx2-slide${i === index ? ' is-active' : ''}`}
            aria-hidden={i !== index}
          >
            <img
              src={src}
              alt=""
              loading={i === 0 ? 'eager' : 'lazy'}
              decoding="async"
              onError={(e) => {
                e.currentTarget.style.visibility = 'hidden'; // fall back to the dark slide background
              }}
            />
          </div>
        ))}
      </div>

      <div className="hx2-overlay" aria-hidden="true" />

      {/* Text */}
      <div className="hx2-content">
        <h1 className="hx2-heading">
          We create the <span className="hx2-outline">magical</span> world of{' '}
          <span className="hx2-gold">memories</span>
          <span className="hx2-sub">Where your narratives live on.</span>
        </h1>

        {SOCIALS.length > 0 && (
          <div className="hx2-find">
            <span className="hx2-find-label">Find us on</span>
            <ul className="hx2-socials">
              {SOCIALS.map((s) => (
                <li key={s.name}>
                  <a
                    href={s.href}
                    className="hx2-social"
                    aria-label={s.name}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <i className={s.icon} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Controls: thumbnails double as the progress indicator */}
      {total > 1 && (
        <div className="hx2-controls">
          <div className="hx2-buttons">
            <button type="button" className="hx2-round hx2-arrow" onClick={prev} aria-label="Previous slide">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 6l-6 6 6 6" />
              </svg>
            </button>

            <button
              type="button"
              className="hx2-round"
              onClick={() => setUserPaused((p) => !p)}
              aria-label={userPaused ? 'Play slideshow' : 'Pause slideshow'}
              aria-pressed={userPaused}
            >
              {userPaused ? (
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path d="M8 5v14l11-7z" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
                </svg>
              )}
            </button>

            <button type="button" className="hx2-round hx2-arrow" onClick={next} aria-label="Next slide">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
          </div>

          <div className="hx2-thumbs">
            {IMAGES.map((src, i) => (
              <button
                key={src}
                type="button"
                className={`hx2-thumb${i === index ? ' is-active' : ''}`}
                onClick={() => setIndex(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index}
              >
                <img
                  src={smallVersion(src)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    if (e.currentTarget.src !== src) e.currentTarget.src = src; // one retry with the full image
                  }}
                />
                {/* The CSS progress animation drives auto-advance: when it ends, go to the next slide.
                    Pausing (hover / button) pauses this animation, so progress and timing never drift. */}
                {i === index && <i key={index} className="hx2-fill" onAnimationEnd={next} />}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default HeroSection;
