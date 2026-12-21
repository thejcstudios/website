import { useState } from 'react';
import type { CSSProperties } from 'react';
import { useInView } from './hooks/useInView'; // adjust path
import '../assets/styles/PhotoGallery.css';

/* Edit the taglines freely: they're short placeholders. */
const OFFERS = [
  { title: 'Weddings', tagline: 'Vows, laughter and every quiet moment in between.', src: 'https://i.imgur.com/d7FRN53.jpeg' },
  { title: 'Prenup', tagline: 'A love story, shot before the big day.', src: 'https://i.imgur.com/AVLvvZq.jpeg' },
  { title: 'Events', tagline: 'Every toast and every cheer, captured as it happens.', src: 'https://i.imgur.com/7AtQC6L.jpeg' },
  { title: 'Corporate', tagline: 'Conferences and launches, polished and on brand.', src: 'https://i.imgur.com/GCXCohl.jpeg' },
  { title: 'Ads', tagline: 'Sharp visuals that make brands memorable.', src: 'https://i.imgur.com/vNLn6Wb.jpeg' },
];

// Imgur serves a resized copy if you add a size letter to the file name
// (…/ID.jpeg -> …/IDh.jpeg = 1024px wide). Other hosts are returned unchanged.
const resized = (src: string, size = 'h') =>
  src.replace(/^(https:\/\/i\.imgur\.com\/\w+)\.(jpe?g|png)$/i, `$1${size}.$2`);

const pad = (n: number) => String(n).padStart(2, '0');

function PhotoGallery() {
  // One observer for the whole section (before, the same ref was attached to three elements)
  const { ref, isVisible } = useInView(0.15, '0px', true);
  const [active, setActive] = useState(0);

  return (
    <section id="services" className={`of-section ${isVisible ? 'visible' : ''}`} ref={ref}>
      <div className="of-container">
        <header className="of-header">
          <div>
            <p className="of-eyebrow">Services</p>
            <h2 className="of-heading">What we offer</h2>
          </div>
          <span className="of-counter" aria-hidden="true">
            <b>{pad(active + 1)}</b> / {pad(OFFERS.length)}
          </span>
        </header>

        <ul className="of-panels">
          {OFFERS.map((offer, i) => {
            const isActive = i === active;
            return (
              <li
                key={offer.title}
                className={`of-panel${isActive ? ' is-active' : ''}`}
                style={{ '--i': i } as CSSProperties}
              >
                <button
                  type="button"
                  className="of-btn"
                  aria-expanded={isActive}
                  onClick={() => setActive(i)}
                >
                  <img
                    src={resized(offer.src)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      if (e.currentTarget.src !== offer.src) e.currentTarget.src = offer.src; // retry once with the original
                    }}
                  />
                  <span className="of-shade" aria-hidden="true" />

                  <span className="of-num" aria-hidden="true">
                    {pad(i + 1)}
                  </span>
                  <span className="of-vtitle" aria-hidden="true">
                    {offer.title}
                  </span>
                  <span className="of-plus" aria-hidden="true">
                    +
                  </span>

                  <span className="of-info">
                    <span className="of-title">{offer.title}</span>
                    <span className="of-tag">{offer.tagline}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <a href="/videos" className="of-cta">
          <span>Explore the portfolio</span>
          <span className="of-cta-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </a>
      </div>
    </section>
  );
}

export default PhotoGallery;
